const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { classify } = require('./classifier');
const { classifyWithJev } = require('./jev');
const jevKey = process.env.TYPESAFE_API_KEY || '';
const classifyLimits = new Map();
const root = __dirname;
if (fs.existsSync(path.join(root, '.env'))) process.loadEnvFile(path.join(root, '.env'));
const dataFile = path.join(root, 'data', 'content.json');
const password = process.env.ADMIN_PASSWORD || crypto.randomBytes(18).toString('base64url');
const sessions = new Map();
const attempts = new Map();
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.svg':'image/svg+xml', '.jpg':'image/jpeg' };
function send(res, status, value, headers = {}) {
  res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store', ...headers });
  res.end(JSON.stringify(value));
}
function readContent() { return JSON.parse(fs.readFileSync(dataFile, 'utf8')); }
function body(req) {
  return new Promise((resolve, reject) => {
    let size = 0, chunks = [];
    req.on('data', chunk => { size += chunk.length; if (size > 2_000_000) { reject(Error('İstek çok büyük')); } else chunks.push(chunk); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString())); } catch { reject(Error('JSON okunamadı')); } });
    req.on('error', reject);
  });
}
function authenticated(req) {
  const token = (req.headers.cookie || '').split('; ').find(x => x.startsWith('hp_session='))?.slice(11);
  const expires = sessions.get(token);
  if (expires && expires > Date.now()) return true;
  if (token) sessions.delete(token);
  return false;
}
function samePassword(input) {
  const a = crypto.createHash('sha256').update(String(input || '')).digest();
  const b = crypto.createHash('sha256').update(password).digest();
  return crypto.timingSafeEqual(a, b);
}
function validContent(c) {
  if (!c || !Array.isArray(c.categories) || !Array.isArray(c.scenarios)) return false;
  const ids = new Set();
  for (const x of c.categories) {
    if (!x || typeof x.id !== 'string' || !x.id || ids.has(x.id) || typeof x.title !== 'string' || !Array.isArray(x.keywords) || !x.keywords.every(k => typeof k === 'string') || typeof x.description !== 'string' || !Array.isArray(x.sources) || !x.sources.every(s => s && typeof s.label === 'string' && /^https:\/\//.test(s.url))) return false;
    ids.add(x.id);
  }
  return c.scenarios.every(s => s && typeof s.id === 'string' && typeof s.title === 'string' && typeof s.text === 'string' && ids.has(s.categoryId) && Array.isArray(s.options) && s.options.length === 3 && s.options.every(o => o && typeof o.label === 'string' && typeof o.feedback === 'string'));
}
const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Frame-Options','DENY');
  try {
    const url = new URL(req.url, 'http://localhost');
    const p = url.pathname;
    if (req.method === 'POST' && req.headers.origin) {
      let origin; try { origin = new URL(req.headers.origin); } catch { return send(res, 403, {error:'Geçersiz kaynak'}); }
      if (origin.host !== req.headers.host) return send(res, 403, {error:'Geçersiz kaynak'});
    }
    if (p === '/api/config' && req.method === 'GET') return send(res, 200, {jevEnabled:!!jevKey});
    if (p === '/api/content' && req.method === 'GET') return send(res, 200, readContent());
    if (p === '/api/classify' && req.method === 'POST') {
      const input = await body(req);
      if (typeof input.text !== 'string' || !input.text.trim() || input.text.length > 2000) return send(res, 400, {error:'1–2000 karakterlik bir açıklama yazın.'});
      const categories = readContent().categories;
      if (jevKey && categories.length) {
        const ip = req.socket.remoteAddress, now = Date.now();
        const limit = classifyLimits.get(ip) || { count:0, until:now+60000 };
        if (limit.until <= now) { limit.count=0; limit.until=now+60000; }
        if (limit.count >= 20) return send(res, 429, {error:'Bir dakika sonra tekrar deneyin.'});
        limit.count++; classifyLimits.set(ip, limit);
        try { return send(res, 200, await classifyWithJev(input.text, categories, jevKey)); }
        catch { return send(res, 503, {error:'Jev şu anda kullanılamıyor. Aşağıdan bir başlık seçebilirsin.'}); }
      }
      return send(res, 200, {...classify(input.text, categories), method:'local'});
    }
    if (p === '/api/session' && req.method === 'GET') return send(res, 200, { authenticated: authenticated(req) });
    if (p === '/api/login' && req.method === 'POST') {
      const ip = req.socket.remoteAddress, now = Date.now();
      const entry = attempts.get(ip) || { count:0, until:now+60000 };
      if (entry.until <= now) { entry.count=0; entry.until=now+60000; }
      if (entry.count >= 10) return send(res, 429, {error:'Bir dakika sonra tekrar deneyin.'});
      const input = await body(req);
      if (!samePassword(input.password)) { entry.count++; attempts.set(ip, entry); return send(res, 401, {error:'Parola yanlış.'}); }
      attempts.delete(ip);
      const token = crypto.randomBytes(32).toString('hex');
      sessions.set(token, now + 8*3600000);
      return send(res, 200, {ok:true}, {'Set-Cookie':`hp_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${process.env.COOKIE_SECURE === '1' ? '; Secure' : ''}`});
    }
    if (p === '/api/logout' && req.method === 'POST') {
      const token = (req.headers.cookie || '').split('; ').find(x => x.startsWith('hp_session='))?.slice(11);
      sessions.delete(token);
      return send(res, 200, {ok:true}, {'Set-Cookie':'hp_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'});
    }
    if (p === '/api/content' && req.method === 'POST') {
      if (!authenticated(req)) return send(res, 401, {error:'Yönetici girişi gerekli.'});
      const content = await body(req);
      if (!validContent(content)) return send(res, 400, {error:'İçerik biçimi hatalı. Kategori ve senaryoları kontrol edin.'});
      const tmp = dataFile + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(content, null, 2) + '\n');
      fs.renameSync(tmp, dataFile);
      return send(res, 200, {ok:true});
    }
    if (req.method !== 'GET') return send(res, 404, {error:'Bulunamadı'});
    const name = p === '/' || p === '/admin' ? 'index.html' : p.slice(1);
    if (!/^[a-zA-Z0-9_-]+\.(html|css|js|svg|jpg)$/.test(name)) return send(res, 404, {error:'Bulunamadı'});
    const file = path.join(root, 'public', name);
    if (!fs.existsSync(file)) return send(res, 404, {error:'Bulunamadı'});
    res.writeHead(200, { 'Content-Type':types[path.extname(file)], 'Content-Security-Policy':"default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'" });
    fs.createReadStream(file).pipe(res);
  } catch (err) { if (!res.headersSent) send(res, 400, {error:err.message || 'İşlem başarısız.'}); }
});
if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  server.listen(port, process.env.HOST || '0.0.0.0', () => {
    console.log(`Hak Pusulası http://127.0.0.1:${port}\nYönetim http://127.0.0.1:${port}/admin`);
    if (!process.env.ADMIN_PASSWORD) console.log('Bu oturumun yönetici parolası: ' + password);
  });
}
module.exports = { server, validContent };

const main = document.querySelector('#main');
const icons = {
 book:'<path d="M3 5c4-1 7 0 9 3v12c-2-3-5-4-9-3zM21 5c-4-1-7 0-9 3v12c2-3 5-4 9-3z"/>',
 sign:'<path d="M12 2v20M4 5h13l4 4-4 3H4zM20 14H7l-4 3 4 3h13z"/>',
 shield:'<path d="M12 2 3 6v6c0 5 5 8 9 10 4-2 9-5 9-10V6z"/><rect x="9" y="11" width="6" height="5" rx="1"/><path d="M10 11V9a2 2 0 0 1 4 0v2"/>',
 people:'<circle cx="12" cy="7" r="3"/><path d="M6 21v-3a6 6 0 0 1 12 0v3M4 8a3 3 0 0 0 0 6M20 8a3 3 0 0 1 0 6M2 21v-3a4 4 0 0 1 3-4M22 21v-3a4 4 0 0 0-3-4"/>',
 compass:'<circle cx="12" cy="12" r="10"/><path d="m16 7-3 7-5 3 3-7z"/>',
 home:'<path d="m2 11 10-9 10 9M5 10v11h5v-7h4v7h5V10"/>',
 bookmark:'<path d="M6 3h12v18l-6-4-6 4z"/>',
 user:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2z"/>',
 info:'<circle cx="12" cy="12" r="10"/><path d="M12 11v6m0-10v1"/>',
 scale:'<path d="M12 3v17M6 21h12M3 8c4 1 6-3 9-3s5 4 9 3M5 9l-3 7h6zM19 9l-3 7h6z"/>',
 chat:'<path d="M3 4h18v13H9l-6 4zM7 9h10M7 13h7"/>',
 search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>'
};
function icon(name) { return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+(icons[name]||icons.info)+'</svg>'; }
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let config = {jevEnabled:false};
let content = {categories:[],scenarios:[]}, authenticated = false, adminTab='scenarios', editing=null;
let saved;
try { saved = JSON.parse(localStorage.getItem('hp-saved')||'[]'); if (!Array.isArray(saved)) saved=[]; } catch { saved=[]; }
async function api(url, data) {
  const r=await fetch(url, data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result=await r.json(); if(!r.ok) throw Error(result.error||'İşlem başarısız.'); return result;
}
let timer;
function notice(message) { const n=document.querySelector('#notice'); n.textContent=message; clearTimeout(timer); timer=setTimeout(()=>n.textContent='',3500); }
function head(title,desc) { return '<div class="page-head"><h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p></div>'; }
function disclaimer() { return '<div class="callout section">'+icon('info')+'<p>Hak Pusulası genel eğitim amaçlıdır. Hukuki danışmanlık veya kişiye özel hukuki değerlendirme sunmaz.</p></div>'; }
function link(route,label,cls='btn') { return '<a class="'+cls+'" href="#'+esc(route)+'">'+esc(label)+'</a>'; }
function tile(route,name,description,ico) { return '<a class="tile" href="#'+route+'"><span class="tile-icon">'+icon(ico)+'</span><span><strong>'+name+'</strong><small>'+description+'</small></span></a>'; }
function home() {
  const day=Math.floor(Date.now()/86400000);
  const s=content.scenarios[day % content.scenarios.length];
  return '<section class="hero"><div class="hero-copy"><h1>Bilinçlen · Değerlendir · Haklarını Tanı</h1><p>Güçlü Gençlik, Haklı Bilinçle Başlar!</p><span class="gold-line"></span></div><img class="hero-art" src="/compass.svg" alt="" /></section>'+
  '<div class="tiles">'+tile('rights','Dijital Haklar','Bilgi bankasını keşfet','book')+tile('scenarios','Senaryo Deneyimi','Kararlarını değerlendir','sign')+tile('evidence','Dijital Kanıtlar','Güvenli adımları öğren','shield')+tile('help','Hak Arama Yolları','Destek kaynaklarını gör','people')+'</div>'+
  (s?'<section class="section"><div class="section-head"><h2>Bugünün Senaryosu</h2>'+link('scenarios','Tüm senaryolar','text-link')+'</div><div class="featured"><div class="feature-art"><img src="/scenario-art.jpg" alt="Telefonuna bakan öğrenci çizimi"></div><div><span class="pill">Senaryo deneyimi</span><h3>'+esc(s.title)+'</h3><p>'+esc(s.text)+'</p>'+link('scenario/'+s.id,'Senaryoyu İncele')+'</div></div></section>':'')+
  '<section class="section"><div class="section-head"><h2>Durumunu Anlat</h2></div><div class="callout">'+icon('chat')+'<div><p>Yaşadığın durumu kişisel bilgi vermeden yaz. İlgili olabilecek hak başlıklarını keşfet.</p><div class="actions section">'+link('guide','Hak rehberini aç')+'</div></div></div></section>'+
  '<section class="section"><div class="section-head"><h2>Haklarını Keşfet</h2></div><div class="callout">'+icon('info')+'<div><p>Dijital ortamda da temel hakların vardır. Özel hayatın gizliliği ve kişisel verilerin korunması hakkında bilgi edinebilirsin.</p>'+link('rights','Daha fazla oku','text-link')+'</div></div></section>'+
  '<section class="section purpose">'+icon('scale')+'<div><h2>Projemizin Amacı</h2><p>Lise öğrencilerinin dijital hak ihlallerine karşı farkındalığını artırmak ve bilinçli kararlar almalarını desteklemek.</p></div></section>'+disclaimer();
}
function categoryCard(c) {
  return '<article class="panel-link"><h3>'+esc(c.title)+'</h3><p>'+esc(c.description)+'</p><div class="actions">'+link('right/'+c.id,'Kaynakları gör','text-link')+saveButton('c:'+c.id)+'</div></article>';
}
function saveButton(id) { return '<button class="btn secondary" data-save="'+esc(id)+'">'+(saved.includes(id)?'Kaydı kaldır':'Kaydet')+'</button>'; }
function scenarioCard(s) { return '<article class="panel-link"><h3>'+esc(s.title)+'</h3><p>'+esc(s.text)+'</p><div class="actions">'+link('scenario/'+s.id,'İncele','text-link')+saveButton('s:'+s.id)+'</div></article>'; }
function rights() { return head('Dijital Haklar','Proje kapsamındaki hak başlıklarını ve resmi kaynakları incele.')+'<label class="field">Hak veya madde ara<input class="search" id="rights-search" placeholder="Örn. hakaret, TCK 125"></label><div class="grid" id="rights-list">'+content.categories.map(categoryCard).join('')+'</div>'+disclaimer(); }
function sources(c) { return '<ul class="source-list">'+c.sources.map(s=>'<li><a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.label)+'</a></li>').join('')+'</ul>'; }
function rightDetail(id) {
  const c=content.categories.find(x=>x.id===id); if(!c) return missing();
  return head(c.title,'Genel bilgi')+'<article class="surface"><p>'+esc(c.description)+'</p><h2>Resmi kaynaklar</h2>'+sources(c)+'<div class="actions">'+saveButton('c:'+id)+link('help','Başvuru yolları','btn secondary')+'</div></article>'+disclaimer();
}
function scenarios() { return head('Senaryo Deneyimi','Bir olay seç, kararını ver ve olası sonuçları değerlendir.')+'<div class="grid">'+content.scenarios.map(scenarioCard).join('')+'</div>'+disclaimer(); }
function scenario(id) {
  const s=content.scenarios.find(x=>x.id===id); if(!s) return missing();
  return head(s.title,'Kararını seç ve eğitici geri bildirimi oku.')+'<section class="surface"><p>'+esc(s.text)+'</p><h2>Ne yapardın?</h2>'+s.options.map((o,i)=>'<button class="option" data-option="'+i+'">'+esc(o.label)+'</button>').join('')+'<div id="feedback" role="status"></div><div class="actions section">'+saveButton('s:'+id)+link('scenarios','Tüm senaryolar','btn secondary')+'</div></section>'+disclaimer();
}
function guide() {
  return head('Dijital Hak Rehberi','Yaşadığın durumu kendi cümlelerinle anlat. İlgili olabilecek başlıkları birlikte bulalım.')+
  '<form id="guide-form" class="surface"><label class="field">Durumun<textarea name="text" maxlength="2000" required placeholder="Örn. Sınıf grubunda fotoğrafımı izinsiz paylaştılar."></textarea></label><p class="muted">İsim, okul, telefon, hesap adı veya özel görüntü ekleme. Metnin uygulama tarafından kaydedilmez. '+(config.jevEnabled?'Gönderdiğin metin sınıflandırma için TypeSafe Jev servisine iletilir.':'Eşleştirme bu uygulamada yapılır.')+'</p><button class="btn">İlgili başlıkları bul</button></form><div id="guide-result" role="status"></div><section class="section"><h2>Kendin seç</h2><div class="grid">'+content.categories.map(categoryCard).join('')+'</div></section>'+disclaimer();
}
function evidence() {
  return head('Dijital Kanıtlar','Yaşadığın bir sorunu güvenli biçimde kayıt altına almak için genel bilgiler.')+
  '<section class="surface"><h2>Güvenli adımlar</h2><ol><li>Güvendiğin bir yetişkinden destek iste.</li><li>Güvenliyse paylaşımın bağlantısını, tarihini ve ilgili ekran görüntüsünü sakla.</li><li>Özel içerikleri başkalarına yayma. Özellikle çocuklara ait cinsel görüntüleri indirme veya paylaşma.</li><li>Platformun bildirim ve engelleme seçeneklerini incele.</li></ol></section>'+link('help','Destek yollarını gör')+disclaimer();
}
function help() {
  return head('Hak Arama Yolları','Duruma göre başvurulabilecek genel destek kaynakları.')+
  '<div class="grid">'+[
  ['Okul rehberlik servisi','Bir öğretmen veya okul rehberlik servisiyle konuşabilirsin.'],
  ['Acil durumlar','Yakın ve acil tehlikede 112 Acil Çağrı Merkezi ile iletişime geç.','https://www.112.gov.tr/'],
  ['Kolluk ve savcılık','Suç şüphesi için bir yetişkinin desteğiyle polis, jandarma veya savcılığa başvurulabilir.'],
  ['KVKK','Kişisel veri başvurularında ilgili usul ve koşulları resmi sayfadan incele.','https://www.kvkk.gov.tr/Icerik/2062/Basvuru-Hakki'],
  ['CİMER','Kamu kurumlarına yönelik başvuru kanalı.','https://www.cimer.gov.tr/'],
  ['ALO 183','Sosyal destek ve yönlendirme hakkında bilgi alınabilir.','https://www.aile.gov.tr/alo-183/']
  ].map(([t,d,u])=>'<article class="panel-link"><h3>'+esc(t)+'</h3><p>'+esc(d)+'</p>'+(u?'<a class="text-link" href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">Resmi siteyi aç</a>':'')+'</article>').join('')+'</div>'+disclaimer();
}
function savedPage() {
  const cards=saved.map(id=>id.startsWith('c:')?content.categories.find(c=>c.id===id.slice(2))&&categoryCard(content.categories.find(c=>c.id===id.slice(2))):content.scenarios.find(s=>s.id===id.slice(2))&&scenarioCard(content.scenarios.find(s=>s.id===id.slice(2)))).filter(Boolean);
  return head('Kaydedilenler','Bu tarayıcıda kaydettiğin içerikler.')+(cards.length?'<div class="grid">'+cards.join('')+'</div>':'<div class="surface"><p>Henüz bir içerik kaydetmedin.</p>'+link('rights','Hakları keşfet')+'</div>');
}
function explore() { return head('Keşfet','Öğrenmek istediğin bölümü seç.')+'<div class="tiles">'+tile('rights','Dijital Haklar','Bilgi bankası','book')+tile('scenarios','Senaryo Deneyimi','Kararlarını değerlendir','sign')+tile('guide','Durumunu Anlat','İlgili başlıkları bul','chat')+tile('help','Hak Arama Yolları','Destek kaynakları','people')+'</div>'; }
function missing() { return '<div class="surface"><h1>İçerik bulunamadı</h1>'+link('home','Ana sayfaya dön')+'</div>'; }
function render() {
  const [rawRoute,id]=location.hash.slice(1).split('/');
  const route=rawRoute||(location.pathname==='/admin'?'admin':'home');
  const pages={home,rights,scenarios,guide,evidence,help,saved:savedPage,explore,admin:adminPage};
  main.innerHTML=route==='scenario'?scenario(id):route==='right'?rightDetail(id):(pages[route]||missing)();
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+(route||'home')));
  window.scrollTo(0,0);
}
function searchNorm(s) { return s.toLocaleLowerCase('tr-TR').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
document.addEventListener('input',e=>{
  if(e.target.id==='rights-search') {
    const q=searchNorm(e.target.value.trim());
    const list=content.categories.filter(c=>searchNorm([c.title,c.description,...c.keywords,...c.sources.map(s=>s.label)].join(' ')).includes(q));
    document.querySelector('#rights-list').innerHTML=list.map(categoryCard).join('')||'<p>Sonuç bulunamadı.</p>';
  }
});
document.addEventListener('click',async e=>{
  const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.save) {
    const id=b.dataset.save; saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];
    try {localStorage.setItem('hp-saved',JSON.stringify(saved));} catch {}
    const y=window.scrollY; render(); window.scrollTo(0,y); notice(saved.includes(id)?'Kaydedildi.':'Kayıt kaldırıldı.'); return;
  }
  if(b.dataset.option!==undefined) {
    const id=location.hash.split('/')[1], s=content.scenarios.find(x=>x.id===id);
    document.querySelectorAll('[data-option]').forEach(x=>x.classList.toggle('selected',x===b));
    document.querySelector('#feedback').innerHTML='<div class="callout section">'+icon('info')+'<p>'+esc(s.options[Number(b.dataset.option)].feedback)+'</p></div>'; return;
  }
  await adminClick(b);
});
document.addEventListener('submit',async e=>{
  e.preventDefault(); const form=e.target;
  if(form.id==='guide-form') {
    const result=document.querySelector('#guide-result');
    try {
      const data=await api('/api/classify',{text:new FormData(form).get('text')});
      const matches=data.ids.map(id=>content.categories.find(c=>c.id===id)).filter(Boolean);
      result.innerHTML='<section class="surface"><h2>'+(matches.length?'İlgili olabilecek başlıklar':'Eşleşme bulunamadı')+'</h2><p class="muted">Bu eşleşme hukuki bir tespit değildir. '+(matches.length?'Başlıkları inceleyip uygun olanı seçebilirsin.':'Aşağıdan bir başlık seçebilir veya farklı ifadelerle tekrar yazabilirsin.')+'</p><div class="grid">'+matches.map(categoryCard).join('')+'</div></section>';
    } catch(err) {result.innerHTML='<p class="error">'+esc(err.message)+'</p>';}
  } else await adminSubmit(form);
});
function field(label,name,value='',type='text') {
  return '<label class="field">'+esc(label)+(type==='textarea'?'<textarea name="'+name+'" required>'+esc(value)+'</textarea>':'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" required>')+'</label>';
}
function adminPage() {
  if(!authenticated) return head('İçerik Yönetimi','Senaryoları ve hak başlıklarını düzenlemek için giriş yap.')+
    '<form class="surface" id="login-form">'+field('Yönetici parolası','password','','password')+'<button class="btn">Giriş yap</button><p id="admin-error" class="error" role="alert"></p></form>';
  let html=head('İçerik Yönetimi','Değişiklikler kaydedildiğinde sunucudaki data/content.json dosyasına yazılır.')+
    '<div class="admin-tabs"><button data-tab="scenarios" class="'+(adminTab==='scenarios'?'active':'')+'">Senaryolar</button><button data-tab="categories" class="'+(adminTab==='categories'?'active':'')+'">Hak başlıkları</button><button data-tab="backup" class="'+(adminTab==='backup'?'active':'')+'">JSON dosyası</button><button data-logout>Çıkış yap</button></div>';
  if(adminTab==='backup') return html+'<div class="surface"><h2>İçe ve dışa aktar</h2><p>İçe aktarma mevcut içeriğin tamamını değiştirir.</p><button class="btn" data-export>JSON indir</button><label class="field section">JSON içe aktar<input type="file" id="import-file" accept=".json,application/json"></label><p id="admin-error" class="error" role="alert"></p></div>';
  const list=content[adminTab];
  html+='<div class="surface"><div class="section-head"><h2>'+(adminTab==='scenarios'?'Senaryolar':'Hak başlıkları')+'</h2><button class="btn" data-new>Yeni ekle</button></div>'+
    list.map(x=>'<div class="admin-row"><span>'+esc(x.title)+'</span><div class="actions"><button class="btn secondary" data-edit="'+esc(x.id)+'">Düzenle</button><button class="btn danger" data-delete="'+esc(x.id)+'">Sil</button></div></div>').join('')+'</div>';
  if(editing) html+=editor(editing);
  return html;
}
function editor(item) {
  const category=adminTab==='categories';
  let html='<form class="surface edit-box" id="edit-form"><h2>'+(item.id?'İçeriği düzenle':'Yeni içerik')+'</h2>'+field('Başlık','title',item.title||'');
  if(category) {
    html+=field('Genel bilgi','description',item.description||'','textarea')+
      field('Anahtar kelimeler (virgülle ayır)','keywords',(item.keywords||[]).join(', '),'textarea')+
      field('Kaynaklar (her satırda başlık | https://adres)','sources',(item.sources||[]).map(s=>s.label+' | '+s.url).join('\n'),'textarea');
  } else {
    html+=field('Olay açıklaması','text',item.text||'','textarea')+
      '<label class="field">Hak başlığı<select name="categoryId" required>'+content.categories.map(c=>'<option value="'+esc(c.id)+'" '+(c.id===item.categoryId?'selected':'')+'>'+esc(c.title)+'</option>').join('')+'</select></label>';
    for(let i=0;i<3;i++) html+='<div class="option-edit"><strong>Seçenek '+(i+1)+'</strong>'+field('Seçenek metni','label'+i,item.options?.[i]?.label||'')+field('Geri bildirim','feedback'+i,item.options?.[i]?.feedback||'','textarea')+'</div>';
  }
  return html+'<p class="error" id="admin-error" role="alert"></p><div class="actions"><button class="btn">Kaydet</button><button type="button" class="btn secondary" data-cancel>Vazgeç</button></div></form>';
}
async function persist(next) { await api('/api/content',next); content=next; }
async function adminClick(b) {
  if(b.dataset.tab) {adminTab=b.dataset.tab; editing=null; render(); return;}
  if(b.hasAttribute('data-logout')) {await api('/api/logout',{}); authenticated=false; editing=null; render(); return;}
  if(b.hasAttribute('data-new')) {editing={}; render(); document.querySelector('#edit-form').scrollIntoView({block:'start'}); return;}
  if(b.dataset.edit) {editing=structuredClone(content[adminTab].find(x=>x.id===b.dataset.edit)); render(); document.querySelector('#edit-form').scrollIntoView({block:'start'}); return;}
  if(b.hasAttribute('data-cancel')) {editing=null; render(); return;}
  if(b.dataset.delete) {
    if(!confirm('Bu içeriği silmek istediğine emin misin?')) return;
    if(adminTab==='categories' && content.scenarios.some(s=>s.categoryId===b.dataset.delete)) {notice('Bu başlığa bağlı senaryoları önce düzenle.'); return;}
    const next=structuredClone(content); next[adminTab]=next[adminTab].filter(x=>x.id!==b.dataset.delete);
    try {await persist(next); editing=null; render(); notice('İçerik silindi.');} catch(err) {notice(err.message);} return;
  }
  if(b.hasAttribute('data-export')) {
    const url=URL.createObjectURL(new Blob([JSON.stringify(content,null,2)],{type:'application/json'}));
    const a=document.createElement('a'); a.href=url; a.download='hak-pusulasi-icerik.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
}
async function adminSubmit(form) {
  const f=new FormData(form), error=document.querySelector('#admin-error');
  try {
    if(form.id==='login-form') {await api('/api/login',{password:f.get('password')}); authenticated=true; render(); notice('Giriş yapıldı.'); return;}
    if(form.id!=='edit-form') return;
    const item={id:editing.id||'id-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),title:f.get('title').trim()};
    if(adminTab==='categories') {
      item.description=f.get('description').trim();
      item.keywords=f.get('keywords').split(',').map(x=>x.trim()).filter(Boolean);
      item.sources=f.get('sources').split('\n').filter(x=>x.trim()).map(line=>{
        const [label,url]=line.split('|').map(x=>x.trim());
        if(!label||!url||!url.startsWith('https://')) throw Error('Kaynakları başlık | https://adres biçiminde yaz.');
        return {label,url};
      });
    } else {
      item.text=f.get('text').trim(); item.categoryId=f.get('categoryId');
      item.options=Array.from({length:3},(_,i)=>({label:f.get('label'+i).trim(),feedback:f.get('feedback'+i).trim()}));
    }
    const next=structuredClone(content), index=next[adminTab].findIndex(x=>x.id===item.id);
    if(index<0) next[adminTab].push(item); else next[adminTab][index]=item;
    await persist(next); editing=null; render(); notice('Değişiklikler kaydedildi.');
  } catch(err) {if(error) error.textContent=err.message; else notice(err.message);}
}
document.addEventListener('change',async e=>{
  if(e.target.id!=='import-file'||!e.target.files[0]) return;
  const error=document.querySelector('#admin-error');
  try {
    const next=JSON.parse(await e.target.files[0].text());
    if(!confirm('Mevcut içeriğin tamamı değiştirilsin mi?')) return;
    await persist(next); render(); notice('JSON içe aktarıldı.');
  } catch(err) {error.textContent=err.message;}
});
window.addEventListener('hashchange',render);
(async()=>{
  try {
    [content,{authenticated},config]=await Promise.all([api('/api/content'),api('/api/session'),api('/api/config')]);
    render();
  } catch {main.innerHTML='<div class="surface"><h1>İçerik yüklenemedi</h1><p>Sunucunun çalıştığını kontrol edip sayfayı yenile.</p></div>';}
})();

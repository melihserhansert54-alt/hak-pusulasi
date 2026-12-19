function normalize(text) {
  return text.toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}
function classify(text, categories) {
  const normalized = ' ' + normalize(text) + ' ';
  const words = normalized.trim().split(' ');
  const ranked = categories.map(category => {
    let score = 0;
    for (const keyword of category.keywords) {
      const key = normalize(keyword);
      if (!key) continue;
      // Prefix matching accommodates common Turkish suffixes.
      const parts = key.split(' ');
      const matched = parts.length === 1
        ? words.some(w => w === key || (key.length >= 4 && w.startsWith(key)))
        : normalized.includes(' ' + key);
      if (matched) score += parts.length * 2 + Math.min(key.length, 12) / 12;
    }
    return { id:category.id, score };
  }).filter(x => x.score > 0).sort((a,b) => b.score - a.score);
  if (!ranked.length) return { ids:[], uncertain:true };
  const top = ranked[0].score;
  const ids = ranked.filter(x => x.score >= top * 0.65).slice(0, 3).map(x => x.id);
  return { ids, uncertain: ids.length !== 1 };
}
module.exports = { normalize, classify };

// Jev only selects a catalog entry. All legal text stays in content.json.
async function classifyWithJev(text, categories, apiKey, fetcher = fetch) {
  const criteria = Object.fromEntries(categories.map((c, i) => [
    'c' + i, c.title + '. Örnek ifadeler: ' + c.keywords.join(', ')
  ]));
  criteria.manual_review = 'Konu belirsiz, birden fazla başlık eşit derecede uygun veya katalog dışında.';
  const response = await fetcher('https://api.typesafe.ai/v1/systemone', {
    method:'POST',
    headers:{Authorization:'Bearer ' + apiKey, 'Content-Type':'application/json'},
    body:JSON.stringify({
      state:text, model:'jev-latest',
      questions:{category:{type:'choice', instructions:'Bu Türkçe öğrenci anlatımına en uygun eğitim başlığını seç. Hukuki suç tespiti yapma. Belirsiz veya kapsam dışıysa manual_review seç.',criteria}}
    }),
    signal:AbortSignal.timeout(10000)
  });
  if (!response.ok) throw Error('Jev isteği başarısız.');
  const result = (await response.json()).answers?.category;
  if (!result || !result.probabilities || !Object.hasOwn(criteria, result.choice)) throw Error('Jev yanıtı geçersiz.');
  const values = Object.values(result.probabilities).filter(v => typeof v === 'number' && v >= 0 && v <= 1).sort((a,b) => b-a);
  const confidence = Number(result.confidence);
  const margin = (values[0] || 0) - (values[1] || 0);
  if (result.choice === 'manual_review' || !Number.isFinite(confidence) || confidence < 0.85 || margin < 0.50)
    return { ids:[], uncertain:true, method:'jev' };
  const index = Number(result.choice.slice(1));
  return { ids:categories[index] ? [categories[index].id] : [], uncertain:false, method:'jev' };
}
module.exports = { classifyWithJev };

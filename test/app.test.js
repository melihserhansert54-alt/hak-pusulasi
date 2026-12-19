const test = require('node:test');
const assert = require('node:assert/strict');
const { classify, normalize } = require('../classifier');
const { classifyWithJev } = require('../jev');
const { validContent } = require('../server');
const content = require('../data/content.json');

test('Türkçe ekler ve harfler normalize edilir', () => {
  assert.equal(normalize('İZİNSİZ Fotoğrafımı'), 'izinsiz fotografimi');
  assert.deepEqual(classify('Fotoğrafımı izinsiz paylaştılar',content.categories).ids,['ozel']);
});
test('Eşleşme yoksa kategori uydurulmaz', () => {
  assert.deepEqual(classify('Bugün hava güneşli',content.categories).ids,[]);
});
test('Başlangıç içeriği geçerlidir', () => {
  assert.equal(validContent(content),true);
  assert.equal(content.scenarios.length,18);
  assert.equal(validContent({...content,scenarios:[{categoryId:'missing'}]}),false);
});
test('Jev yalnızca katalogdaki güvenli seçimi döndürür', async () => {
  const mock = async () => ({ok:true,json:async()=>({answers:{category:{choice:'c2',confidence:0.96,probabilities:{c2:0.96,c1:0.04}}}})});
  assert.deepEqual((await classifyWithJev('Fotoğrafım paylaşıldı',content.categories,'test',mock)).ids,['ozel']);
  const uncertain = async () => ({ok:true,json:async()=>({answers:{category:{choice:'c2',confidence:0.6,probabilities:{c2:0.6,c1:0.4}}}})});
  assert.deepEqual((await classifyWithJev('Belirsiz',content.categories,'test',uncertain)).ids,[]);
});

# Hak Pusulası

Lise öğrencileri için dijital haklar eğitim uygulaması. Arayüz, mobil görünüm, senaryolar, bilgi bankası, serbest metin rehberi ve içerik yönetimi içerir.

## Çalıştırma

Node.js 22 veya üzeri gerekir. Harici paket kurulumu gerekmez.

```sh
npm start
```

Tarayıcıda http://127.0.0.1:3000 adresini açın. Yönetim ekranı http://127.0.0.1:3000/admin adresindedir. Yönetici parolası terminalde gösterilir ve her başlangıçta yenilenir.

Kalıcı parola veya Jev kullanmak için `.env.example` dosyasını `.env` adıyla kopyalayın. Dosyadaki `ADMIN_PASSWORD` ve isteğe bağlı `TYPESAFE_API_KEY` alanlarını doldurup uygulamayı yeniden başlatın. Anahtar yalnızca sunucuda kalır. `.env` dosyasını paylaşmayın.

## İçerik yönetimi

Yönetim panelinden senaryoları, üç seçeneği ve geri bildirimlerini düzenleyebilir, hak başlıkları için anahtar kelimeler ve resmi kaynak bağlantıları ekleyebilirsiniz. Senaryonun hak başlığını da panelden seçebilirsiniz.

İçerik `data/content.json` dosyasında saklanır. Panelden yapılan değişikliklerin kalması için uygulamanın bu dosyaya yazma izni olmalıdır. JSON dosyası sekmesinden yedek indirebilir veya mevcut içeriğin yerine başka bir JSON yükleyebilirsiniz. Aynı anda birden fazla yöneticinin düzenlemesi son kaydın önceki değişiklikleri ezmesine yol açabilir.

## Rehber nasıl çalışır?

Anahtar yoksa Türkçe kelime ve ifade eşleşmesi kullanılır. Dolaylı anlatımları kaçırabilir. `TYPESAFE_API_KEY` tanımlandığında sunucu, metni TypeSafe Jev API'sine göndererek katalogdan bir başlık seçmesini ister. Belirsiz sonuçlarda kullanıcı başlığı kendisi seçebilir. Hukuki açıklamalar JSON içeriğinden gelir.

Jev etkinse öğrencilerin yazdığı metin dış servise iletilir. Uygulama metni kendi veritabanına veya dosyasına kaydetmez. Gerçek kullanımdan önce servis sağlayıcının veri işleme koşullarını ve kurumun gizlilik gerekliliklerini değerlendirin. Kullanıcılardan kişisel bilgi yazmamaları istenir.

Jev API bilgisi için https://docs.typesafe.ai/introduction/quickstart adresine bakın. Canlı API bağlantısı geçerli bir anahtarla test edilmedi.

## İçerik ve güvenlik

Başlangıçta 18 örnek senaryo bulunur. Hukuki özetler eğitim taslağıdır. Yayından önce güncel mevzuatı ve başvuru yollarını yetkin bir kişiyle kontrol edin. Resmi kaynaklar arasında Türk Ceza Kanunu ve KVKK sayfaları bulunur.

Uygulama varsayılan olarak yalnızca yerel bilgisayarda dinler. İnternete açılacaksa HTTPS, güçlü yönetici parolası, uygun erişim ve istek sınırları ile düzenli yedekleme yapılandırılmalıdır. HTTPS kullanırken `COOKIE_SECURE=1` ayarlayın. `HOST` ve `PORT` ortam değişkenleri dinleme adresini belirler.

## Testler

```sh
npm test
```

Testler yerel eşleşmeyi, içerik biçimini ve Jev yanıt işleme mantığını kontrol eder. Jev testinde ağ yerine örnek yanıt kullanılır.

## Dosyalar

- `public/` arayüz, çizim ve simgeler
- `data/content.json` düzenlenebilir içerik
- `server.js` yerel sunucu ve yönetim API'si
- `classifier.js` yerel eşleştirme
- `jev.js` isteğe bağlı Jev bağlantısı
- `test/` otomatik testler

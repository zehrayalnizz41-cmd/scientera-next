# 3.1 güncellemesi
Yeni paket için **GECIS-3.1.md** dosyasını okuyun. Eski açıklama aşağıda tarihsel kayıt olarak korunmuştur.

# SCIENTERA Discover — scientera-next
## Aşama 1: bağımsız arama pilotu
Mevcut Render/Supabase sürümüne dokunulmaz. Bu pilot yalnızca herkese açık canlı Crossref/OpenAlex aramasını taşır. Üyelik, sosyal özellikler, doğrudan DergiPark/ORCID/RePEc, kitap/bildiri ve AI işlevleri henüz taşınmamıştır. DergiPark yayınları Crossref/OpenAlex indekslerinde bulunduğu ölçüde görülebilir. Var olan hesap ve veriler mevcut platformda kalır.
## Cloudflare Pages'e kurulum
1. GitHub'da yeni **scientera-next** deposu oluştur ve ZIP içeriğini köke yükle.
2. Cloudflare Dashboard > Workers & Pages içinde Pages projesi oluştur ve GitHub deponu bağla.
3. Production branch = main; Framework preset = None; Build command = boş; Build output directory = public. Repo kökündeki functions/ API kodunu içerir.
4. Deploy. Oluşan pages.dev adresini aç.
5. OpenAlex anahtarın varsa Cloudflare proje Settings > Variables and Secrets altında sunucu sırrı olarak OPENALEX_API_KEY ekle ve tekrar deploy et. Anahtarı GitHub'a koyma. API anahtarı olmadan sağlayıcı kotası daha dar veya erişim sınırlı olabilir.

## Test
Konsol: npm test (harici bağımlılık gerektirmez; API yanıtları simüle edilir).
Tarayıcıda konu araması, Türkçe karakterli yazar araması, Enter ile arama, ikinci kez aynı arama ve farklı kaynaklardan kademeli sonuçları kontrol et. İlk sonuç süresini ekran üzerindeki ölçümle izle.
Otomatik mod kısa ve isim olabilecek sorgularda yazar eşleşmesini paralel kontrol eder; kesin yazar araması için Yazar, genel arama için Konu / makale seç. Aynı ad-soyadlı kişiler için ayrı ORCID doğrulaması sonraki aşamadadır.

## Kalan geçiş
Aşama 2: Supabase verilerini güvenli yedekle; Firebase Spark/Auth/Firestore üzerinde ayrı test projesi oluştur; eski üyelerin kimlik ve kullanıcı verilerini güvenli aktar (gerekirse parola sıfırlama). Kullanıcıya özel veriler için Firestore kuralları ve doğrulama testleri gerekir.
Aşama 3: Kaydetme, takipleşme, gönderiler, mesajlar, bildirimler, kurumlar ve diğer kaynakları eşdeğer güvenlik kurallarıyla taşı. AI ayrı, isteğe bağlı maliyet.
Aşama 4: Gerçek yük testi, yedekten geri yükleme testi ve iki sistemin işlevsel karşılaştırması; ancak bundan sonra DEFLAB linkini değiştir.
Ücretsiz kotalar ve dış kaynakların erişim koşulları değişebilir. Pilot canlıya kurulmadan gerçek hız/erişim garanti edilmez.

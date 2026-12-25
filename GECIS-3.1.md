# SCIENTERA Discover — 3.1 geçiş paketi
Bu paket mevcut scientera-next GitHub/Cloudflare Pages projesine eklenir. Eski Render/Supabase sistemi ve kullanıcı verileri silinmez.

## Kullanıma hazır kod (gerçek servis henüz bağlanmadı)
- Crossref/OpenAlex makale araması, Enter, mobil menü, tam ad filtresi ve ilk sonuç ölçümü korunur.
- Kitap, kitap bölümü ve bildiri/kongre araması Crossref ile yapılır; OpenAlex bu türlerde sorgulanmaz. Yayın türü sonuçları Crossref kapsamıyla sınırlıdır.
- Hesap ekranı, e-posta doğrulama, şifre yenileme, şifre tekrar alanı, kişisel profil, kaydedilen yayınlar, kendi yayınları ve yazar/alan takibi.
- ORCID kontrolü (biçim ve kontrol basamağı; ORCID sahibinin kimliği doğrulanmış sayılmaz).
- KVKK ve gizlilik metinleri eski sürümden taşındı; yeni hizmet sağlayıcıları ve kullanılacak veri yerleşimi açısından inceleme şarttır.
- Firebase SDK yalnızca hesap sayfasında yüklenir. Arama sırasında Firebase kimlik doğrulaması, Firestore sorgusu veya sosyal veri yüklemesi yapılmaz.
- Firestore kuralları doğrulanmış hesapların yalnızca kendi verilerine erişmesine izin verecek şekilde tasarlandı. Üretime geçmeden önce Rules Playground/emulator ile farklı kullanıcı erişimini test edin. Kurallar canlı ortamda henüz test edilmedi.

## Güncelleme
ZIP içindeki dosyaları mevcut scientera-next klasörüne çıkar. Git Bash:
```bash
cd "/c/Users/DELL/OneDrive/Masaüstü/scientera-next" &&
git config user.name "Dr. Zehra Yalniz" &&
git config user.email "zehrayalnizz41@gmail.com" &&
git add README.md GECIS-3.1.md firebase.json firestore.rules public functions tests &&
git commit -m "Add Scientera account migration foundation and publication types" &&
git push origin main
```
Cloudflare Pages mevcut main dalından otomatik yayınlar. OPENALEX_API_KEY sırrını değiştirmeyin. Hesap ekranı, konfigürasyon boşken açıkça etkin olmadığını belirtir. Bu paket eski kullanıcı şifresi veya kişisel veri içermez.

## Sonraki adım: Firebase test projesi (Spark, kart eklemeyin)
1. Firebase Console: ayrı bir test projesi oluştur. Analytics gerekli değil. Cloud Firestore'da ücretsiz tek veritabanını oluştur; konum kararı kalıcı olabilir, veri aktarımı şartları değerlendirilmelidir.
2. Firestore Rules ekranına firestore.rules içeriğini yayınla. Test mode / herkese açık kurallar kullanma.
3. Authentication > Sign-in method > Email/Password. Authorized domains bölümüne test adresi ve daha sonra scientera-discover.deflab.com.tr ekle.
4. Web app oluştur, yalnızca herkese açık Web SDK yapılandırmasını public/firebase-config.js dosyasına koy. Service account, admin anahtarı, Supabase secret ve gerçek şifreyi GitHub'a koyma. Test projesi gerçek verileri içermesin. Bu aşamada herkese açık siteye konfigürasyonu eklemeden önce güvenlik ve politika incelemesini yap. allowSignup kullanıcı arayüzünde düğmeyi kontrol eder; bir sunucu tarafı kayıt engeli değildir. Gerçek hesaplar için bu anahtara tek başına güvenilmez.
5. Bir test hesabını Firebase Console'dan oluşturup doğrulama e-postası ve şifre sıfırlamayı dene. İlk kullanıcı kendi profilini, ikinci kullanıcı farklı profilini kaydetsin. İki hesabın birbirinin kişisel kayıtlarını okuyamadığını doğrudan Rules Playground/emulator ile doğrula. Oturum kapat/aç ve farklı telefon/PC'den kalıcı kayıt kontrolü yap.
6. KVKK/gizlilik güncellemesi, yedek ve veri aktarımı yapılmadan mevcut kullanıcılara kayıt açma.
7. Spark limitlerini Usage bölümünden izle. Ücretsiz kotaların değişmeyeceği garanti edilemez.

## Eski veri aktarımı (henüz yapılmadı)
Supabase Auth kullanıcı kimlikleri, doğrulama durumu ve her tablo için güvenli yönetici yedeği çıkarılacak. Kullanıcı eşlemesi eski UUID ile korunacak. Parola aktarımı yalnızca desteklenen hash yöntemi yönetici ortamında doğrulanabilirse yapılacak; aksi halde doğrulanmış eski e-posta adresine parola yenileme uygulanacak. Dışa aktarımlar, erişim anahtarları veya kullanıcı verileri GitHub'a konmayacak. Eski tablo → yeni kayıt:
- profiles → users/{uid} (kişisel profil; kamuya açık profiller sonraki iş)
- saved_papers → users/{uid}/saved
- my_papers → users/{uid}/myPapers
- author_follows ve field_follows → users/{uid}/follows
- researcher_follows, academic_posts, academic_post_likes, academic_post_comments, paper_likes, paper_comments, messages, discussions, discussion_replies, user_blocks, content_reports, notifications → sonraki aşama; doğru kimlikler, gönderi sahipliği, engelleme, raporlama, mesaj gizliliği, bildirim kaynağı ve moderasyon ile beraber taşınacak.
Yedekten satır sayısı ve örnek kayıt karşılaştırması yapılmadan geçiş tamamlanmış sayılmaz. Eski sistem ve hesaplar kullanılabilir kalacak.

## Tam eşdeğerlik için ayrıca gerekli
DergiPark doğrudan tarama, ORCID/RePEc entegrasyonları, kurumlar ve araştırma alanları, akademik akış, herkese açık araştırmacı profilleri, tartışmalar, mesajlar, bildirimler, TR/EN tam dil seçimi, AI Explain ve eski özel kaynak/filtreler. Bunlar bu pakette tamamlanmış değildir. DergiPark yayınları hâlihazırda Crossref/OpenAlex indekslerindeki kayıtlarla sınırlı görülebilir. DergiPark OAI-PMH tam metin arama API'si değildir; hız ve kapsam için ayrı indeks tasarlanmalı.
## Test
npm test: 6 otomatik birim/API yönlendirme testi. Canlı sağlayıcı yanıt süreleri, Firebase oturum ve kurallar testleri, gerçek mobil/PC erişim testleri ve yük testleri ayrıca yapılacak. Üretim adresini DEFLAB'a henüz eklemeyin.

# Pollangu — proje rehberi (Claude için)

Pollangu (pollangu.com), "Flower Method" ile çalışan, ücretsiz, Duolingo tarzı dil öğrenme sitesidir. Merkezde bir kelime/kalıp, etrafında 8 yaprak kelime; öğrenci cümle kurar. Kullanıcı Türkçe konuşur: **kullanıcıyla Türkçe yaz.**

## Yayın
- 2026-12-11'den beri pollangu.com (ve www → pollangu.com, 308) Vercel'deki yeni siteyi (`platform/`) gösterir. GoDaddy DNS: A @ 216.198.79.1, CNAME www → Vercel'in verdiği vercel-dns adresi. GitHub Pages kapatıldı, `CNAME` dosyası kaldırıldı. Kökteki eski statik dosyalar artık yayında değil (yol haritası 6. adımda silinecek).
- Derleme adımı yok; `index.html` + `css/` + `js/` + `img/`. Yerelde test: `python3 -m http.server`.
- DNS (GoDaddy): MX/TXT (Yandex mail) kayıtlarına DOKUNMA.

## Dosyalar
- `index.html` — iskelet; `css/style.css`; `js/data.js` (yalnızca `const LV=[...]` ders verisi); `js/app.js` (tüm mantık/UI); `img/` (WebP görseller).
- `js/data.js` biçimi: `LV=[{n:"Tohum",cef:"A1",rows:[[Grup,Kalıp,Kelime,TürkçeCümle],…]}]`. Tam cümle = Kalıp + " " + Kelime. İlerleme anahtarı `k = li|Grup|tam cümle`.
- Seviyeler: Tohum A1, Filiz A2, Çiçek B1, Ağaç B2, Orman C1. Her seviye 90 çiçek × 8 = 720 cümle (2026-12 içerik yenilemesi). Yeni platformda içerik kaynağı `platform/icerik/kaynak/<seviye>.xlsx`; `npm run icerik:aktar` ile `platform/icerik/tr-en.json` üretilir. Eski `js/data.js` artık güncel değil.
- Adres rotaları (eski site): `#/bahce`, `#/profil`, `#/seviye/N`, `#/cicek/N/K`; geri tuşu ve yenileme bunlarla çalışır. Firebase açılışı beklemez, arka planda yüklenir.
- Kilit kuralı: bir seviye önceki seviyenin %70'i bitince açılır (`lvOpen`). Yeni platformda sonraki çiçek toplam puanla açılır (`platform/src/lib/ogrenme/cicekPuani.ts`): çiçek başına beceri puanı = her cümlenin o becerideki en iyi sonucu (ilk deneme tam, sonra yarım XP; en fazla D40/O80/Y120/K160 = 400). Toplam ≥ 280 (%70) → çiçek açar (puanın hangi beceriden geldiği fark etmez; 2026-12'de beceri başına yarı şartı kaldırıldı); ≥ 360 (%90) → tam açar, bir kez +20 XP. Konuşmasız en fazla 240 olduğundan konuşma yine gerekir; yalnız konuşma tanıma çalışmıyorsa (tarayıcıda yok ya da bu oturumda izin/mikrofon hatası veya 3 sessiz deneme, `ses.ts` `konusmaKullanilamaz`) Konuşma yaprağı Yazma puanı ×4/3 ile dolar. Puanlar kayıtta `puan` alanında (çiçek `seviye|Grup|Kalıp` → "LLLLLLLL.RRRRRRRR.WWWWWWWW.SSSSSSSS" + bonus için "!"), dil başına (`KURS_ALANLARI`), Firestore kuralında `puan` map ≤2000. Seviye testinden sonra seviyeye kadar (dahil) yalnız her bölümün (grup başlığı) ilk çiçeği açılır. Çalışılmış (done'ı olan) çiçek hiç kilitlenmez.
- Yeni platformda Türkçe→İngilizce, İspanyolca, Almanca, Fransızca, İtalyanca, Arapça ve Rusça hazır (`Uygulama.tsx` `HAZIR`, `lib/icerik/paketler.ts`); öbür diller "yakında". İngilizce dışı kaynaklar `platform/icerik/kaynak/<dil>/` (5 seviye + kelimeler.xlsx); `npm run icerik:dil -- es` → `icerik/tr-es.json` + `icerik/kelimeler-tr-es.json` (kelime kimlikleri `es:` önekli; Almanca `de:` büyük/küçük harf ayırır, "Sie"≠"sie"). Seviye testi yalnız İngilizce.
- Almanca boşluklu kalıp: Kalıp "Ich … gern" + Kelime "lese … Bücher" → "Ich lese gern Bücher" (`birlestir`). Kalıp+kelimeden kurulamayan cümleler yaprakta `tam` alanında saklanır (yalnız `de` ve `ar`); tam cümle her yerde `tamCumle()` ile alınır, `${kalip} ${kelime}` yazma.
- Arapça: metin `dir="rtl"`, harekeler ekranda korunur, cevap kontrolünde yok sayılır (`normalize`). Kaynaktaki "Okunuş" sütunu yaprakta `okunus` olarak saklanır ve cümlenin altında gösterilir (Rusça için de aynı sütun okunur). Arapça harfler Noto Naskh Arabic ile (unicode-range), kelime kimlikleri `ar:` harekeli.
- Rusça: kelimelerde vurgu işareti (´, U+0301) ekranda korunur, cevap kontrolünde ve sesli okumada atılır (ё=е kabul, й korunur). "Okunuş" sütunu (Türk harfleriyle, vurgulu ünlü büyük: rabOta) cümlenin altında ve Kelime Bahçem'de. Kelime kimlikleri `ru:` vurgusuz. Virgülle başlayan yaprak kalıba bitişir (`birlestir`). Kiril harfler: başlıkta Oswald, gövdede Inter (Fjalla One / Plus Jakarta Sans'ta temel Kiril yok; unicode-range).
- Ekran klavyesi (`lib/uygulama/ekranKlavyesi.ts`, `_uyg/EkranKlavyesi.tsx`): yalnız Latin dışı alfabelerde (ar, ru) yazma kutusunun altında, varsayılan açık ("⌨ Klavye" ile kapanır, tercih `pl-ekran-klavyesi`). Arapça alfabe sırası + hemzeli harfler + isteğe bağlı harekeler; Rusça ЙЦУКЕН. Açıkken telefon klavyesi açılmaz (`inputMode="none"`), bilgisayar klavyesi standart Arapça / ЙЦУКЕН düzenine göre yazar. Kurstaki her Arapça harfin klavyede olduğunu test kontrol eder.

## Yeni platform (yapım aşamasında) — `platform/`
Karar: Next.js 16 + TypeScript, Vercel'de yayın, Firebase (Auth + Firestore) arka uç. pollangu.com Vercel'e geçti (GoDaddy'de yalnız A/CNAME değişti; MX/TXT'ye dokunma). Eski `#/…` adresleri `/` sayfasında `/app`'e yönlenir.
Rotalar: `/` tanıtım, `/giris`, `/app` öğrenme, `/admin` yönetim. Ayrıntı: `platform/README.md`, `platform/CLAUDE.md`. CI: `.github/workflows/platform.yml`.
Yol haritası:
1. Temel: iskelet, içerik şeması, cevap/ilerleme çekirdeği, testler, CI ✅
2. Veri ve kimlik: Firebase Auth (sunucu oturumu), roller (admin/editör), içerik Firestore'da, güvenlik kuralları + testleri (Auth + sunucu oturumu + roller + kural testleri yapıldı; içerik Firestore'a taşınmadı)
3. Öğrenme uygulaması: mevcut deneyimi (çiçek, 4 beceri, HUD, bahçe) taşıma; misafir modu localStorage
4. Tanıtım + giriş sayfaları tasarımı
5. Admin: kullanıcılar + istatistikler + beceri analitiği + segment/kampanya (PR'da) → içerik → oyunlaştırma ayarları
6. Yayın: Vercel ✅, alan adı geçişi ✅, eski dosyaların kaldırılması

## Kesin kurallar
- **İ/I hatası:** İngilizce "I" asla "İ" görünmemeli. Sebep: sayfa `lang="tr"` iken büyük harf dönüşümü. Çözüm: hedef dil kodunu `.core,.petal,.o2,.en,#in,#answer,.gpt` öğelerine `lang` olarak ver (`set()`), CSS'te `font-feature-settings:"locl" 0`. Bunu bozma. Gerçek tarayıcıda Fjalla One ile görsel doğrulama hâlâ yapılmadı.
- **Gizli anahtar yok:** Firebase web config herkese açıktır (güvenlik Firestore kurallarındadır). Başka hiçbir sır/servis anahtarı repoya girmez.
- Misafir modu Firebase olmadan tam çalışmalı (localStorage). Giriş: Google, e-posta; Apple sonra (ücretli Apple Developer gerekir).
- Dil başına ilerleme: üst düzey `done/last/placement*` etkin dilin (`lang`) kursudur; öbür dillerinki `kurslar.<dil>` içinde saklanır, dil değişince `kursDegistir` yer değiştirir (XP, seri, profil ortak).
- Firestore: `users/{uid}` (+ `users/{uid}/istat/gunluk` beceri sayaçları, + `users/{uid}/kelime/bahce` Kelime Bahçem, + `users/{uid}/lig/ayar` avatar ve sıralama görünürlüğü, + `users/{uid}/bildirim/ayar` web push cihazları; hepsi yalnız sahibi; `users/{uid}/bildirim/durum` son gönderim günleri, yalnız sunucu yazar); kural (`platform/firestore.rules`): yalnızca `request.auth.uid == uid` okur/yazar ve belge alanları doğrulanır (bilinen alanlar, xp tam sayı 0–1.000.000, done ≤5000). Eski site buluta yalnızca `CLOUD` listesindeki alanları yazar; yeni alan eklersen ikisini birlikte güncelle, kuralı konsola da yapıştır. Yazma 4 sn debounce + `visibilitychange`/`pagehide`'te `flush()`. Girişte bulut+yerel birleşir (done birleşir, xp = max).
- Firebase projesi `pollangu-397ec`. `apiKey` konsoldaki değerle doğrulanmalı (O/0 karışmış olabilir). Authorized domains: pollangu.com, www.pollangu.com, pehlivan.github.io.
- Form doğrulama: kayıt (e-posta biçimi + yazım önerisi, şifre ≥8 harf+rakam, tekrar), e-posta/şifre hesabı doğrulanmadan giriş yok (sunucu da reddeder), profil (ad 2–24, yaş 5–120 rakam, meslek harf). Kurallar `platform/src/lib/dogrulama/dogrulama.ts` ve `js/app.js` (Doğrulama bölümü) içinde aynı tutulmalı. Eski sitede dışarıdan gelen kayıt `clean()` ile süzülür, sayfaya yazılan kullanıcı metni `escH()` ile kaçırılır.
- Cevap kontrolü toleranslı: `norm()`, `lev()`, `same()`. Beceri sırası Dinleme, Okuma, Yazma, Konuşma; doğru cevap sırasıyla 5, 10, 15, 20 XP (`platform/src/lib/uygulama/beceri.ts`). Menü: Bahçe · Bugün · Lig · Profil.
- Lig (`platform/src/lib/lig/`): haftalık XP (pazartesi sıfırlanır, Türkiye saati), güncel seri, toplam çiçek. Sıralama sunucuda firebase-admin ile kurulur (5 dk önbellek); listede yalnız ad (ilk ad + soyad baş harfi) ve avatar, e-posta asla. 16 çiçek avatarı (yaş + meslek), hepsi markanın gülen çiçeği üzerine. Haftanın final sırası saklanmaz: günlük XP (`istat`, 120 gün) ile sunucu geçmiş 6 haftayı yeniden kurar (`gecmisLigGetir`); lig rozetleri (Zirve, Podyum ≥5 oyuncu; Yükselen Filiz) pazartesi denetiminde verilir, gizli kullanıcı kazanamaz. Özet kartı (`lib/rozet/ozet.ts`): pazartesi geçen hafta, ayın 1'i geçen ay; denemek için `/app?ozet=hafta|ay`. Pazartesi sabah bildirimi (`/api/bildirim/sabah`) geçen haftanın henüz alınmamış lig/Tam Hafta rozetlerini haber verir (özel günle aynı gün tek mesaj); rozetin kaydı yine uygulamada yapılır.
- Kelime Bahçem (`platform/src/lib/kelime/`): çiçeğin 8 yaprağı tamamlanınca o çiçeğin kelimeleri koleksiyona eklenir (anahtar = lemma, kopya yok). Sözlük `npm run kelime:aktar` ile cümlelerden üretilir (`icerik/kelimeler-tr-en.json`: tür, IPA, çiçek → kelimeler). Anlamlar YALNIZ `icerik/kaynak/kelimeler.xlsx` ("Türkçe anlam" vb. sütunlar, "Tür" düzeltmesi) dosyasından gelir; boşsa "Anlam henüz eklenmedi" yazar, asla tahmin edilmez. Tekrar XP/ilerlemeye dokunmaz.
- Bildirimler (`platform/src/lib/bildirim/`): web push, FCM (firebase-admin) ile; yeni sır yok (VAPID public key kodda). Profilde "Bildirimler" anahtarı yalnız girişliye; izin yalnız dokununca istenir. `public/sw.js` yalnız push gösterir, dokununca `/app`. Vercel Cron (`platform/vercel.json`, Hobby: günde bir, saat içinde herhangi bir dakika): `/api/bildirim/sabah` 07:00 UTC (10:00 TR, o gün başlayan özel gün rozeti varsa; bayramda yalnız ilk gün), `/api/bildirim/aksam` 16:00 UTC (19:00 TR, `streak.last` bugün değilse; günde en fazla bir). Uç noktalar `CRON_SECRET` ister (Vercel env). Geçersiz FCM belirteçleri gönderimde silinir. iPhone'da yalnız ana ekrana eklenince çalışır. Çıkışta bu cihazın aboneliği silinir.
- Yenilikler (`platform/src/lib/yenilik/yenilikler.ts`): güncelleme duyuruları, en yenisi başta (`id` = yayın günü). Son duyuru /app açılışında bir kez kart olarak çıkar (özet kartından sonra; görülen id `pl-yenilik-goruldu`, cihaz başına), hiç çalışmamış yeni kullanıcı görmüş sayılır; Profil → "Yenilikler" hepsini gösterir; deneme `/app?yenilik=1`. Admin `/admin/duyuru`: son duyuruyu web push ile gönderir (onay kutusu + düğme, aboneye duyuru başına bir kez, `bildirim/durum.d`), işlem kaydına yazılır; e-posta için doğrulanmış adresler (BCC) ve hazır metin. Yeni güncellemede listenin başına öğe ekle.
- Konuşma/dinleme Web Speech API (Chrome/Edge en iyi; Firefox yok).

## Tasarım
Renkler: teal #327585/#287677, krem #fff6be, pembe #F5829D/#fbb5c8, altın #FFCC4D. Fontlar: Fjalla One, Inter, Plus Jakarta Sans. Üstte HUD (seri 💧, XP ☀️), altta nav (Çiçek, Bahçe, Pollangu).

## Bilinen eksikler / yapılacaklar
- Seviye belirleme testi ("Ormana gir") hâlâ eski görünümde.
- Yazma/konuşmada 2 yanlıştan sonra cümle gösterilir, yaprak XP'siz açılır.
- Ağaç/Orman Türkçe çevirileri yer yer kalıp-vari; gözden geçirilmeli.
- Daha fazla dil çifti; oyunlaştırmada seviye ödülü. (Gizlilik sayfası, günlük hedef, lig, rozetler, özet kartı ve web push bildirimleri 2026-12'de yapıldı.)
- Bayram rozetleri: sonraki yılların Ramazan/Kurban Bayramı tarihleri (2028 ve sonrası) 2027 içinde `icerik/kaynak/pollangu-rozetler.js` → `rule.window.byYear`'a eklenmeli (`npm run rozet:aktar`).
- Gerçek Firebase girişi, Safari konuşma ve HTTPS zorunluluğu canlıda test edilmedi.

## Çalışma şekli
Değişiklikten sonra `node --check js/app.js js/data.js`, veri tutarlılığı (Tam cümle = Kalıp+Kelime, tekrar eden çiçek yok) ve mümkünse jsdom/Playwright ile smoke test. Küçük, anlaşılır commit'ler; branch'te çalış, main'e PR ile.

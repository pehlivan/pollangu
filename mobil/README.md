# Pollangu mobil (Android / iOS)

Capacitor kabuğu. Arayüz `https://pollangu.com/app` adresinden yüklenir; site ile uygulama aynı
koddan (`platform/`) gelir. `www/` yalnız internet yokken açılan yedek sayfadır.

- Paket adı: `com.pollangu.app` (mağazada kalıcı, değiştirilemez)
- Gerekenler: Node 24+, JDK 21, Android SDK (yerelde Android Studio)
- Deneme APK'sı: GitHub Actions → "Mobil" iş akışı → `pollangu-debug-apk` çıktısı.
  Yerelde: `npm ci && npm run android:apk` → `android/app/build/outputs/apk/debug/app-debug.apk`

## Simge ve açılış ekranı
**Hedef görünüm (kullanıcı kararı, 2026-12-22):** `kaynak/referans-magaza-simgesi.jpg`. Mağaza simgesi ve
logo bu tarzda olacak: parlak (hafif 3B, ışık yansımalı) sarı gülen yüz; ortasında ince damar çizgisi olan
iki tonlu pembe yapraklar kareyi dolduruyor; zemin üstte sarı-şeftali, altta turkuaz-yeşil geçişli; köşelerde
küçük parıltılar. `kaynak/simge.svg` bu tarzda çizildi (2026-12-22; önizleme `kaynak/onizleme.png`).
Çizimler `kaynak/uret.py` ile üretilir (`simge.svg` tam simge, `simge-onplan.svg` uyarlanabilir simgenin
çiçeği, `simge-zemin.svg` zemini); SVG'leri elle değil bu dosyadan değiştir:
`python3 kaynak/uret.py kaynak && node kaynak/ciz.js kaynak assets && npm run simgeler`
(`ciz.js` Playwright ister; `assets/` PNG'lerini ve `www/simge.png`'yi çizer, `npm run simgeler` Android
simge/açılış görsellerini üretir).

## Mağaza sürümü (Play)
Yükleme anahtarı repoya girmez. `android/keystore.properties` (gitignore'da):
```
storeFile=/tam/yol/pollangu-upload.jks
storePassword=...
keyAlias=pollangu
keyPassword=...
```
Sonra `npm run android:aab` → `android/app/build/outputs/bundle/release/app-release.aab`.
Her yüklemede sürüm kodu artmalı (`PL_SURUM_KODU` ortam değişkeni).

## Yerel özellikler
Site (`platform/`) uygulamanın içinde olduğunu `window.Capacitor` köprüsünden anlar ve eklentileri
`window.Capacitor.Plugins` üzerinden çağırır (`platform/src/lib/yerel/yerel.ts`); siteye Capacitor paketi
eklenmez, tarayıcıda hiçbir şey değişmez. Eklentiler burada (`package.json`) kurulu olmalı:
- **Dinleme / Konuşma:** `@capacitor-community/text-to-speech` ve `speech-recognition` (`ses.ts` bunlara geçer).
- **Google girişi:** `@capacitor-firebase/authentication` (`skipNativeAuth`): telefon hesabı seçtirir, site
  `GirisFormu.tsx` içinde dönen kimlik belgesiyle `signInWithCredential` yapar. Firebase'de Android uygulaması
  kayıtlı (`android/app/google-services.json`, herkese açık yapılandırma, sır değil). Çalışması için imza
  anahtarlarının SHA-1 ve SHA-256 parmak izleri Firebase → Proje ayarları → Pollangu Android'e eklenmeli
  (yükleme anahtarı + Play Console'daki uygulama imzalama anahtarı).

## Yapılacaklar
- Google girişi: yükleme ve Play imzalama anahtarlarının parmak izleri Firebase'de.
- iOS: Apple Developer hesabı + macOS derlemesi; "Sign in with Apple" zorunlu.

## İmza anahtarı
Yükleme anahtarı 2026-12-21'de oluşturuldu (alias `pollangu`, Mentorise Ltd, 2056'ya kadar). Dosya ve şifre
repoda yok; sahibinde yedekli. Parmak izleri Firebase'e eklendi:
- SHA-1 `23:2B:3D:B2:6A:23:60:B2:DF:79:D5:DA:56:51:86:91:04:7D:D5:AB`
- SHA-256 `66:89:EA:B8:67:37:57:50:7B:D7:DF:6F:FB:2D:E5:E1:0E:68:66:81:FF:33:61:DD:D4:21:E1:01:98:28:CE:5F`

CI imzalı derleme için GitHub gizli değerleri: `PL_KEYSTORE_B64` (jks'nin base64'ü), `PL_KEYSTORE_SIFRE`.
Yoksa CI yalnız deneme (debug) APK'sı üretir; onda Google girişi çalışmaz.
Play uygulama imzalama anahtarı (Google'ın; Play'den inen uygulama bununla imzalı, 2026-12-22'de Firebase'e eklendi):
- SHA-1 `C7:CB:EE:7B:4A:9C:12:3D:93:52:FE:65:8A:A5:79:6F:13:2E:A3:09`
- SHA-256 `85:61:48:42:64:65:50:40:06:19:71:1C:AB:BD:A1:21:0B:F5:91:72:82:27:06:3A:5A:FD:7A:EC:0A:03:28:25`

Play Console'da ilk sürüm 2026-12-22'de dahili teste yüklendi (Mentorise kurumsal hesabı); 2026-12-23'te 19 (1.0) üretime gönderildi, 2026-12-26 itibarıyla onaylanıp yayında (11 ülke): https://play.google.com/store/apps/details?id=com.pollangu.app
Play beyanları: reklam yok, reklam kimliği yok, hedef kitle 13+, içerik derecelendirmesi 3+/Herkes, veri güvenliği gizlilik sayfasıyla uyumlu (ad, e-posta, kullanıcı kimliği, yaş/meslek, uygulama işlemleri, bildirim belirteci; paylaşım yok). İnceleme için e-posta ile açılmış bir test hesabı "Oturum açma bilgileri"nde kayıtlı (şifre değişirse orayı da güncelle).
Yapılacak: İngilizce (en-US) mağaza girişi (İngilizce→Türkçe kursu için, "Pollangu: Learn Turkish").

## iOS
- `ios/` Capacitor 9 projesi, eklentiler Swift Package Manager ile (CocoaPods yok). Paket kimliği `com.pollangu.app`.
- Google girişi: `capacitor.config.ts` → `experimental.ios.spm.packageTraits` eklentinin `Google` özelliğini açar;
  `ios/App/App/GoogleService-Info.plist` Firebase'deki "Pollangu iOS" uygulamasının (herkese açık) yapılandırması,
  `Info.plist`'teki URL şeması onun `REVERSED_CLIENT_ID`'si.
- İzin metinleri (`Info.plist`): mikrofon ve konuşma tanıma, Türkçe. Yalnız dikey ekran (iPhone).
- CI (`.github/workflows/mobil.yml`, `ios` işi): imzasız simülatör derlemesi; macOS arm64 kuyruğu yoğun olduğundan Intel makinede.
- Mağaza için gerekenler: Apple Developer Program (Mentorise Ltd), imza sertifikası + provisioning profile
  (GitHub gizli değerleri), App Store Connect kaydı. Google ile giriş sunulduğu için App Store kuralı (4.8)
  "Apple ile giriş"i de ister: Firebase'de Apple sağlayıcısı + sitede düğme (yalnız iOS uygulamasında da olabilir).
- Değiştirince: `npx cap sync ios`; simgeler `npm run simgeler` (Android + iOS).

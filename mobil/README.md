# Pollangu mobil (Android / iOS)

Capacitor kabuğu. Arayüz `https://pollangu.com/app` adresinden yüklenir; site ile uygulama aynı
koddan (`platform/`) gelir. `www/` yalnız internet yokken açılan yedek sayfadır.

- Paket adı: `com.pollangu.app` (mağazada kalıcı, değiştirilemez)
- Gerekenler: Node 24+, JDK 21, Android SDK (yerelde Android Studio)
- Deneme APK'sı: GitHub Actions → "Mobil" iş akışı → `pollangu-debug-apk` çıktısı.
  Yerelde: `npm ci && npm run android:apk` → `android/app/build/outputs/apk/debug/app-debug.apk`

## Simge ve açılış ekranı
Kaynak çizimler `kaynak/*.svg`. PNG'ler `assets/` içinde; değiştirince `npm run simgeler`
Android simge/açılış görsellerini yeniden üretir.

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
Site (`platform/`) uygulamanın içinde olduğunu `window.Capacitor` köprüsünden anlar (`src/lib/uygulama/kopru.ts`);
siteye Capacitor paketi eklenmez, eklentiler köprüyle çağrılır. Tarayıcıda hiçbir şey değişmez.
- **Dinleme / Konuşma:** `@capacitor-community/text-to-speech` ve `speech-recognition`. `platform/src/app/app/_uyg/yerelSes.ts`
  Web Speech arayüzünü (`speechSynthesis`, `SpeechRecognition`) bunlara bağlar; `ses.ts` değişmeden çalışır.
- **Google girişi:** `@capacitor-firebase/authentication` (`skipNativeAuth`): telefon hesabı seçtirir, site
  `GirisFormu.tsx` içinde dönen kimlik belgesiyle `signInWithCredential` yapar. Firebase'de Android uygulaması
  kayıtlı (`android/app/google-services.json`, herkese açık yapılandırma, sır değil). Çalışması için imza
  anahtarlarının SHA-1 ve SHA-256 parmak izleri Firebase → Proje ayarları → Pollangu Android'e eklenmeli
  (yükleme anahtarı + Play Console'daki uygulama imzalama anahtarı).

## Yapılacaklar
- Google girişi: imza anahtarlarının parmak izleri Firebase'e eklenecek.
- iOS: Apple Developer hesabı + macOS derlemesi; "Sign in with Apple" zorunlu.

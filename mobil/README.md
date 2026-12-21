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
- **Google girişi:** site hazır (`GirisFormu.tsx` → `FirebaseAuthentication.signInWithGoogle`, sonra
  `signInWithCredential`). Uygulamaya eklenti henüz eklenmedi, çünkü `google-services.json` olmadan açılışta çöker.
  Eklemek için:
  1. Firebase konsolu (pollangu-397ec) → Proje ayarları → Android uygulaması ekle: paket `com.pollangu.app`.
  2. SHA-1 parmak izlerini ekle: yükleme anahtarı ve Play Console'daki "Uygulama imzalama" anahtarı.
  3. `google-services.json` dosyasını `android/app/` içine koy.
  4. `npm i @capacitor-firebase/authentication@^9`, `android/variables.gradle`'a `rgcfaIncludeGoogle = true`,
     `capacitor.config.ts` → `plugins.FirebaseAuthentication: { skipNativeAuth: true, providers: ["google.com"] }`.
  Eklenti yokken uygulamadaki giriş sayfası "Google girişi yakında" der; e-posta ve misafir çalışır.

## Yapılacaklar
- Google girişi (yukarıdaki adımlar).
- iOS: Apple Developer hesabı + macOS derlemesi; "Sign in with Apple" zorunlu.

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

## Yapılacaklar (uygulama içinde çalışması için site tarafında)
- Google girişi: Google, uygulama içi web görünümünde girişi engeller → yerel giriş eklentisi.
- Sesli okuma (Dinleme) ve konuşma tanıma: Android WebView'de Web Speech yok → yerel eklentiler.
- iOS: Apple Developer hesabı + macOS derlemesi; "Sign in with Apple" zorunlu.

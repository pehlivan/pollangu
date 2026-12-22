import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Pollangu uygulaması bir Capacitor kabuğudur: arayüz pollangu.com/app'ten yüklenir,
 * böylece site ile uygulama aynı koddan, aynı anda güncellenir.
 * `www/` yalnız bağlantı yokken gösterilen yedek sayfadır.
 *
 * appId mağazada kalıcıdır: ilk yüklemeden sonra DEĞİŞTİRİLEMEZ.
 */
const config: CapacitorConfig = {
  appId: "com.pollangu.app",
  appName: "Pollangu",
  webDir: "www",
  server: {
    url: "https://pollangu.com/app",
    // Sunucuya ulaşılamazsa www/index.html (çevrimdışı sayfası) açılır.
    errorPath: "index.html",
    allowNavigation: ["pollangu.com", "www.pollangu.com", "pollangu-397ec.firebaseapp.com", "accounts.google.com"],
  },
  android: {
    // Uygulama içi tarayıcı kendini tanıtsın: site gerekirse uygulamaya özel davranabilir.
    appendUserAgent: "PollanguApp/1.0",
  },
  ios: {
    appendUserAgent: "PollanguApp/1.0",
    // Telefonun çentiği/alt çubuğu altında kalmasın; renk açılış ve üst çubukla aynı.
    contentInset: "always",
    backgroundColor: "#287677",
  },
  experimental: {
    ios: {
      spm: {
        // Google ile giriş için eklentinin Google Sign-In SDK'sı (iOS'ta SPM "trait" ile açılır).
        swiftToolsVersion: "6.1",
        packageTraits: { "@capacitor-firebase/authentication": ["Google"] },
      },
    },
  },
  plugins: {
    // Google girişi yerelde yapılır, Firebase oturumunu site açar (signInWithCredential).
    FirebaseAuthentication: {
      skipNativeAuth: true,
      providers: ["google.com"],
    },
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: "#287677",
      showSpinner: false,
      androidScaleType: "CENTER_CROP",
    },
    StatusBar: {
      backgroundColor: "#287677",
      style: "DARK",
      overlaysWebView: false,
    },
  },
};

export default config;

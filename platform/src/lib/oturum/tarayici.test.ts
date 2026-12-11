import { describe, expect, it } from "vitest";
import { chromedaAc, uygulamaIciTarayici } from "./tarayici";

const UA = {
  iosSafari:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  iosChrome:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1",
  iosInstagram:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 357.0.0.0",
  iosWebView:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
  androidChrome:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
  androidFacebook:
    "Mozilla/5.0 (Linux; Android 14; SM-S911B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/490.0]",
  androidWebView:
    "Mozilla/5.0 (Linux; Android 14; SM-S911B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36",
  masaustu:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
};

describe("uygulamaIciTarayici", () => {
  it("gerçek tarayıcıları geçirir", () => {
    for (const ua of [UA.iosSafari, UA.iosChrome, UA.androidChrome, UA.masaustu])
      expect(uygulamaIciTarayici(ua)).toBeNull();
  });
  it("gömülü tarayıcıları tanır", () => {
    expect(uygulamaIciTarayici(UA.iosInstagram)).toEqual({ ad: "Instagram", android: false, ios: true });
    expect(uygulamaIciTarayici(UA.androidFacebook)?.ad).toBe("Facebook");
    expect(uygulamaIciTarayici(UA.androidWebView)?.ad).toBe("uygulama");
    expect(uygulamaIciTarayici(UA.iosWebView)?.ad).toBe("uygulama");
  });
  it("Chrome intent adresi", () => {
    expect(chromedaAc("https://pollangu.com/giris?devam=/app")).toBe(
      "intent://pollangu.com/giris?devam=/app#Intent;scheme=https;package=com.android.chrome;end",
    );
  });
});

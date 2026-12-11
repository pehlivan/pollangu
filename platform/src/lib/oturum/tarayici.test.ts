import { describe, expect, it } from "vitest";
import { chromeBaglantisi, uygulamaIciTarayici } from "./tarayici";

const UA = {
  iosSafari:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  iosChrome:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1",
  androidChrome:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  masaustu:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  iosInstagram:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 357.0.0.25.101 (iPhone15,2; iOS 18_1; tr_TR; tr; scale=3.00; 1179x2556; 657123456)",
  androidFacebook:
    "Mozilla/5.0 (Linux; Android 14; SM-S918B Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/490.0.0.0;]",
  androidWebView:
    "Mozilla/5.0 (Linux; Android 13; SM-A536B Build/TP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36",
  iosWebView:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
};

describe("uygulamaIciTarayici", () => {
  it("gerçek tarayıcıları uygulama içi saymaz", () => {
    for (const ua of [UA.iosSafari, UA.iosChrome, UA.androidChrome, UA.masaustu]) {
      expect(uygulamaIciTarayici(ua)).toBeNull();
    }
    expect(uygulamaIciTarayici("")).toBeNull();
    expect(uygulamaIciTarayici(undefined)).toBeNull();
  });

  it("bilinen uygulamaları adıyla tanır", () => {
    expect(uygulamaIciTarayici(UA.iosInstagram)).toEqual({ ad: "Instagram", android: false, ios: true });
    expect(uygulamaIciTarayici(UA.androidFacebook)).toEqual({ ad: "Facebook", android: true, ios: false });
  });

  it("çıplak WebView'leri de tanır", () => {
    expect(uygulamaIciTarayici(UA.androidWebView)?.android).toBe(true);
    expect(uygulamaIciTarayici(UA.iosWebView)?.ios).toBe(true);
  });
});

describe("chromeBaglantisi", () => {
  it("https adresini Chrome intent bağlantısına çevirir", () => {
    expect(chromeBaglantisi("https://pollangu.com/giris?devam=/app")).toBe(
      "intent://pollangu.com/giris?devam=/app#Intent;scheme=https;S.browser_fallback_url=https%3A%2F%2Fpollangu.com%2Fgiris%3Fdevam%3D%2Fapp;end",
    );
    expect(chromeBaglantisi("http://localhost:3000/giris")).toBeNull();
  });
});

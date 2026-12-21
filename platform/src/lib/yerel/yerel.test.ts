import { describe, expect, it } from "vitest";
import {
  yerelEklenti,
  yerelGirisIptalMi,
  yerelPlatform,
  yerelTanima,
  yerelTanimaHatasi,
  yerelUygulamaMi,
} from "./yerel";

const uygulama = (eklentiler: Record<string, unknown>, platform = "android") => ({
  Capacitor: {
    isNativePlatform: () => true,
    getPlatform: () => platform,
    isPluginAvailable: (ad: string) => ad in eklentiler,
    Plugins: eklentiler,
  },
});

describe("Capacitor köprüsü", () => {
  it("sitede (Capacitor yok ya da web platformu) hiçbir eklenti dönmez", () => {
    expect(yerelUygulamaMi({})).toBe(false);
    expect(yerelUygulamaMi({ Capacitor: { isNativePlatform: () => false, Plugins: { SpeechRecognition: {} } } })).toBe(
      false,
    );
    expect(yerelTanima({ Capacitor: { isNativePlatform: () => false, Plugins: { SpeechRecognition: {} } } })).toBe(
      null,
    );
    expect(yerelPlatform({})).toBe(null);
  });

  it("uygulamada kurulu eklenti döner, kurulu olmayan dönmez", () => {
    const tanima = { start: () => {} };
    const w = uygulama({ SpeechRecognition: tanima });
    expect(yerelUygulamaMi(w)).toBe(true);
    expect(yerelPlatform(w)).toBe("android");
    expect(yerelTanima(w)).toBe(tanima);
    expect(yerelEklenti("TextToSpeech", w)).toBe(null);
  });

  it("yerel tanıma hataları Web Speech kodlarına çevrilir", () => {
    expect(yerelTanimaHatasi(new Error("Missing permission"))).toBe("not-allowed");
    expect(yerelTanimaHatasi(new Error("No match"))).toBe("no-speech");
    expect(yerelTanimaHatasi(new Error("Didn't understand, please try again."))).toBe("no-speech");
    expect(yerelTanimaHatasi(new Error("Network error"))).toBe("network");
    expect(yerelTanimaHatasi(new Error("Language not supported"))).toBe("language-not-supported");
    expect(yerelTanimaHatasi(new Error("RecognitionService busy"))).toBe("audio-capture");
    expect(yerelTanimaHatasi("bilinmeyen")).toBe(undefined);
  });

  it("Google girişinden vazgeçmek hata sayılmaz", () => {
    expect(yerelGirisIptalMi(new Error("The user canceled the sign-in flow."))).toBe(true);
    expect(yerelGirisIptalMi(new Error("12501: "))).toBe(true);
    expect(yerelGirisIptalMi(new Error("Network error"))).toBe(false);
  });
});

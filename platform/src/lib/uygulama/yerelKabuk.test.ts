import { describe, expect, it } from "vitest";
import { pollanguUygulamasiMi, tanimaHataKodu, yerelHiz } from "./yerelKabuk";

describe("pollanguUygulamasiMi", () => {
  it("uygulamanın tarayıcı kimliğini tanır", () => {
    const ua =
      "Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36 PollanguApp/1.0";
    expect(pollanguUygulamasiMi(ua)).toBe(true);
  });
  it("sıradan tarayıcıyı ve boş değeri uygulama saymaz", () => {
    expect(pollanguUygulamasiMi("Mozilla/5.0 (Linux; Android 14) Chrome/131.0 Mobile Safari/537.36")).toBe(false);
    expect(pollanguUygulamasiMi(undefined)).toBe(false);
    expect(pollanguUygulamasiMi("")).toBe(false);
  });
});

describe("tanimaHataKodu", () => {
  it("Android SpeechRecognizer mesajlarını Web Speech kodlarına çevirir", () => {
    expect(tanimaHataKodu("Insufficient permissions")).toBe("not-allowed");
    expect(tanimaHataKodu("Missing permission")).toBe("not-allowed");
    expect(tanimaHataKodu("No match")).toBe("no-speech");
    expect(tanimaHataKodu("No speech input")).toBe("no-speech");
    expect(tanimaHataKodu("Audio recording error")).toBe("audio-capture");
    expect(tanimaHataKodu("Network error")).toBe("network");
    expect(tanimaHataKodu("error from server")).toBe("network");
    expect(tanimaHataKodu("Language not supported")).toBe("language-not-supported");
    expect(tanimaHataKodu("Speech recognition service is not available.")).toBe("service-not-allowed");
    expect(tanimaHataKodu("RecognitionService busy")).toBe("aborted");
  });
  it("bilinmeyen ya da boş mesajda kod vermez", () => {
    expect(tanimaHataKodu("tuhaf bir şey")).toBeUndefined();
    expect(tanimaHataKodu(undefined)).toBeUndefined();
  });
});

describe("yerelHiz", () => {
  it("hızı korur, uçları kırpar", () => {
    expect(yerelHiz(0.9)).toBe(0.9);
    expect(yerelHiz(5)).toBe(2);
    expect(yerelHiz(0)).toBe(0.1);
    expect(yerelHiz(undefined)).toBe(1);
  });
});

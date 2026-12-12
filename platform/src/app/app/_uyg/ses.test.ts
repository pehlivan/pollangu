import { describe, expect, it } from "vitest";
import { sesYokMesaji, tanimaHataMesaji } from "./ses";

const UA = {
  iphoneChrome:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1",
  iphoneSafari:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  android:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
  winChrome:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  winEdge:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0",
};

describe("ses mesajları", () => {
  it("iPhone'da mikrofon izni: tarayıcının kendi ayarı tarif edilir, kilit simgesi değil", () => {
    expect(tanimaHataMesaji("not-allowed", UA.iphoneChrome)).toBe(
      "Mikrofon izni kapalı. iPhone'da Ayarlar › Chrome › Mikrofon anahtarını aç, sonra bu sayfayı yenileyip tekrar dene.",
    );
    expect(tanimaHataMesaji("not-allowed", UA.iphoneSafari)).toContain("Ayarlar › Safari › Mikrofon");
    expect(tanimaHataMesaji("not-allowed", UA.iphoneChrome)).not.toContain("🔒");
  });

  it("Android ve bilgisayarda adres çubuğundaki simge tarif edilir", () => {
    expect(tanimaHataMesaji("not-allowed", UA.android)).toContain("İzinler › Mikrofon");
    expect(tanimaHataMesaji("not-allowed", UA.winChrome)).toContain("🔒");
  });

  it("Windows'ta ses yoksa Chrome'da Edge önerilir, Edge'de ses ekleme yolu", () => {
    expect(sesYokMesaji("ar-SA", UA.winChrome)).toBe(
      "Bu cihazda Arapça okuma sesi yüklü değil, o yüzden ses çıkmıyor. En kolayı bu sayfayı Microsoft Edge ile açmak: Edge'de ses hazır gelir.",
    );
    expect(sesYokMesaji("ar-SA", UA.winEdge)).toContain("Ses ekle");
  });
});

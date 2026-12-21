import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

/**
 * Mobil uygulamadaki yerel ses köprüsü: sahte bir Capacitor köprüsüyle `ses.ts`nin
 * hiç değişmeden yerel eklentilerle çalıştığı denetlenir.
 */

type Cagri = { eklenti: string; yontem: string; secenekler: Record<string, unknown> };
const cagrilar: Cagri[] = [];
let tanimaSonucu: () => Promise<unknown> = async () => ({ matches: ["I like apples", "I like apple"] });
let izin = "granted";

beforeAll(async () => {
  const g = globalThis as unknown as Record<string, unknown>;
  g.window = globalThis;
  g.sessionStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  g.Capacitor = {
    isNativePlatform: () => true,
    isPluginAvailable: () => true,
    nativePromise: async (eklenti: string, yontem: string, secenekler: Record<string, unknown> = {}) => {
      cagrilar.push({ eklenti, yontem, secenekler });
      if (eklenti === "TextToSpeech") {
        if (yontem === "getSupportedLanguages") return { languages: ["en-US", "es-ES"] };
        if (yontem === "speak") await new Promise((r) => setTimeout(r, 5));
        return {};
      }
      if (yontem === "available") return { available: true };
      if (yontem === "checkPermissions" || yontem === "requestPermissions") return { speechRecognition: izin };
      if (yontem === "start") return tanimaSonucu();
      return {};
    },
  };
  await import("./yerelSes");
});

afterEach(() => {
  cagrilar.length = 0;
  izin = "granted";
  vi.useRealTimers();
});

const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("yerel ses köprüsü", () => {
  it("Web Speech arayüzünü yerel eklentilerle değiştirir", async () => {
    const { tanimaSinifi, sesVarMi } = await import("./ses");
    expect(tanimaSinifi()).not.toBeNull();
    await bekle(1);
    expect(sesVarMi("en-US")).toBe(true);
    expect(sesVarMi("ja-JP")).toBe(false);
  });

  it("cümleyi telefonun sesiyle okur ve bitince haber verir", async () => {
    const { soyle } = await import("./ses");
    const bitti = await new Promise<boolean>((coz) => soyle("I like apples", "en-US", () => coz(true)));
    expect(bitti).toBe(true);
    const okuma = cagrilar.find((c) => c.yontem === "speak");
    expect(okuma?.secenekler).toMatchObject({ text: "I like apples", lang: "en-US", rate: 0.9 });
  });

  it("yeni okuma öncekini keser", async () => {
    const { soyle } = await import("./ses");
    const ilk = vi.fn();
    soyle("first", "en-US", ilk);
    await new Promise<void>((coz) => soyle("second", "en-US", () => coz()));
    expect(ilk).toHaveBeenCalledTimes(1);
    expect(cagrilar.some((c) => c.yontem === "stop")).toBe(true);
    expect(cagrilar.filter((c) => c.yontem === "speak").map((c) => c.secenekler.text)).toEqual(["second"]);
  });

  it("konuşmayı yerel tanımayla dinler ve olası metinleri döner", async () => {
    const { dinle } = await import("./ses");
    const sonuc = await new Promise<string[]>((coz, red) => dinle("en-US", coz, red));
    expect(sonuc).toEqual(["I like apples", "I like apple"]);
    expect(cagrilar.find((c) => c.yontem === "start")?.secenekler).toMatchObject({
      language: "en-US",
      maxResults: 3,
      popup: false,
    });
  });

  it("mikrofon izni verilmezse not-allowed hatası verir", async () => {
    izin = "denied";
    const { dinle } = await import("./ses");
    const kod = await new Promise<string | undefined>((coz) => dinle("en-US", () => coz("sonuc"), coz));
    expect(kod).toBe("not-allowed");
  });

  it("eşleşme yoksa no-speech sayar", async () => {
    tanimaSonucu = async () => {
      throw new Error("No match");
    };
    const { dinle } = await import("./ses");
    const kod = await new Promise<string | undefined>((coz) => dinle("en-US", () => coz("sonuc"), coz));
    expect(kod).toBe("no-speech");
  });
});

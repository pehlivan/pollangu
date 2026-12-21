import { describe, expect, it, vi } from "vitest";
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

/**
 * Safari/Chrome benzeri sahte tanıma: aynı anda tek mikrofon. Sonuçtan sonra oturum kendiliğinden
 * kapanmaz (Safari); mikrofon meşgulken başlatılan oturum hiç olay vermez (ekran "Dinliyorum…"da kalır).
 */
function sahteTarayici() {
  const mikrofon: { sahibi: SahteTanima | null } = { sahibi: null };
  const oturumlar: SahteTanima[] = [];
  class SahteTanima {
    lang = "";
    maxAlternatives = 1;
    onresult: ((e: unknown) => void) | null = null;
    onerror: ((e: { error?: string }) => void) | null = null;
    onstart: (() => void) | null = null;
    onend: (() => void) | null = null;
    durduruldu = false;
    start() {
      oturumlar.push(this);
      if (mikrofon.sahibi) return; // mikrofon başka oturumda: sessizce bekler
      mikrofon.sahibi = this;
      this.onstart?.();
    }
    soyle(metin: string) {
      if (mikrofon.sahibi === this) this.onresult?.({ results: [[{ transcript: metin }]] });
    }
    abort() {
      this.durduruldu = true;
      if (mikrofon.sahibi === this) mikrofon.sahibi = null;
      this.onerror?.({ error: "aborted" });
      this.onend?.();
    }
  }
  Object.assign(globalThis, {
    window: globalThis,
    SpeechRecognition: SahteTanima,
    speechSynthesis: { cancel() {} },
  });
  return { oturumlar };
}

describe("mikrofon oturumu", () => {
  it("sonuç gelince oturum kapanır: ikinci cümlede mikrofon yine tanır", async () => {
    const { oturumlar } = sahteTarayici();
    const { dinle } = await import("./ses");
    const duyulan: string[] = [];
    const hatalar: (string | undefined)[] = [];
    dinle(
      "en-US",
      (a) => duyulan.push(a[0]!),
      (k) => hatalar.push(k),
    );
    oturumlar[0]!.soyle("I am very tired today");
    expect(oturumlar[0]!.durduruldu).toBe(true);
    dinle(
      "en-US",
      (a) => duyulan.push(a[0]!),
      (k) => hatalar.push(k),
    );
    oturumlar[1]!.soyle("I am a teacher");
    expect(duyulan).toEqual(["I am very tired today", "I am a teacher"]);
    expect(hatalar).toEqual([]);
  });

  it("açık oturum varken yeniden Söyle: eskisi sessizce kapanır, yenisi çalışır", async () => {
    const { oturumlar } = sahteTarayici();
    const { dinle } = await import("./ses");
    const eski: unknown[] = [];
    const yeni: string[] = [];
    dinle(
      "en-US",
      (a) => eski.push(a),
      (k) => eski.push(k),
    );
    dinle(
      "en-US",
      (a) => yeni.push(a[0]!),
      (k) => yeni.push(`hata:${k}`),
    );
    expect(oturumlar[0]!.durduruldu).toBe(true);
    oturumlar[1]!.soyle("I am ready");
    expect(eski).toEqual([]);
    expect(yeni).toEqual(["I am ready"]);
  });

  it("mikrofon hiç cevap vermezse süre sonunda 'ses alınamadı' denir, ekran takılı kalmaz", async () => {
    vi.useFakeTimers();
    const { oturumlar } = sahteTarayici();
    const { dinle, TANIMA_SURE_SINIRI_MS } = await import("./ses");
    // Başka bir sekme mikrofonu tutuyor: oturum hiç olay vermez.
    new (globalThis as unknown as { SpeechRecognition: new () => { start(): void } }).SpeechRecognition().start();
    const hatalar: (string | undefined)[] = [];
    dinle(
      "en-US",
      () => hatalar.push("sonuç"),
      (k) => hatalar.push(k),
    );
    vi.advanceTimersByTime(TANIMA_SURE_SINIRI_MS + 1);
    expect(hatalar).toEqual(["no-speech"]);
    expect(oturumlar[1]!.durduruldu).toBe(true);
    vi.useRealTimers();
  });
});

describe("iPhone'da mikrofonu açık tutma", () => {
  function kur(ua: string) {
    const durdurulan: number[] = [];
    let istek = 0;
    vi.stubGlobal("navigator", {
      userAgent: ua,
      maxTouchPoints: 5,
      mediaDevices: {
        getUserMedia: async () => {
          const n = ++istek;
          return { getTracks: () => [{ stop: () => durdurulan.push(n) }] };
        },
      },
    });
    vi.stubGlobal("location", { search: "" });
    vi.stubGlobal("sessionStorage", { getItem: () => null, setItem() {} });
    Object.assign(globalThis, { window: globalThis });
    return { durdurulan, istekSayisi: () => istek };
  }

  it("iPhone'da Konuşmaya girince bir kez açılır, çıkınca bırakılır", async () => {
    const { durdurulan, istekSayisi } = kur(UA.iphoneChrome);
    const { mikrofonuAcikTut, mikrofonuBirak } = await import("./ses");
    mikrofonuAcikTut();
    mikrofonuAcikTut();
    await new Promise((r) => setTimeout(r, 0));
    expect(istekSayisi()).toBe(1);
    mikrofonuBirak();
    expect(durdurulan).toEqual([1]);
    vi.unstubAllGlobals();
  });

  it("bilgisayarda ve Android'de hiçbir şey yapmaz", async () => {
    const { istekSayisi } = kur(UA.winChrome);
    const { mikrofonuAcikTut, mikrofonuBirak, iosMu } = await import("./ses");
    expect(iosMu(UA.android)).toBe(false);
    mikrofonuAcikTut();
    await new Promise((r) => setTimeout(r, 0));
    expect(istekSayisi()).toBe(0);
    mikrofonuBirak();
    vi.unstubAllGlobals();
  });
});

describe("Android uygulaması (Capacitor) yerel eklentileri", () => {
  function uygulama(tanima: Record<string, unknown> | null, okuma: Record<string, unknown> | null = null) {
    const Plugins: Record<string, unknown> = {};
    if (tanima) Plugins.SpeechRecognition = tanima;
    if (okuma) Plugins.TextToSpeech = okuma;
    Object.assign(globalThis, {
      window: globalThis,
      // WebView'de tarayıcının tanıma nesnesi görünür ama çalışmaz: kullanılmamalı.
      SpeechRecognition: class {
        start() {
          throw new Error("WebView'de tarayıcı tanıması kullanıldı");
        }
      },
      speechSynthesis: { cancel() {} },
      Capacitor: {
        isNativePlatform: () => true,
        getPlatform: () => "android",
        isPluginAvailable: (ad: string) => ad in Plugins,
        Plugins,
      },
    });
    vi.stubGlobal("sessionStorage", { getItem: () => null, setItem() {}, removeItem() {} });
  }
  const bekle = () => new Promise((r) => setTimeout(r, 0));

  it("izin istenir, yerel tanımanın sonucu döner", async () => {
    const istenen: unknown[] = [];
    uygulama({
      checkPermissions: async () => ({ speechRecognition: "prompt" }),
      requestPermissions: async () => ({ speechRecognition: "granted" }),
      start: async (o: unknown) => {
        istenen.push(o);
        return { matches: ["I am ready", "I am Freddy"] };
      },
      stop: async () => {},
    });
    const { dinle, tanimaVarMi, konusmaKullanilamaz } = await import("./ses");
    expect(tanimaVarMi()).toBe(true);
    expect(konusmaKullanilamaz()).toBe(false);
    const sonuc: unknown[] = [];
    let basladi = false;
    expect(
      dinle(
        "en-US",
        (a) => sonuc.push(a),
        (k) => sonuc.push(`hata:${k}`),
        () => (basladi = true),
      ),
    ).toBe(true);
    await bekle();
    await bekle();
    expect(basladi).toBe(true);
    expect(istenen[0]).toMatchObject({ language: "en-US", popup: false });
    expect(sonuc).toEqual([["I am ready", "I am Freddy"]]);
    vi.unstubAllGlobals();
  });

  it("izin verilmezse 'not-allowed', mesaj telefon ayarlarını tarif eder", async () => {
    uygulama({
      checkPermissions: async () => ({ speechRecognition: "denied" }),
      requestPermissions: async () => ({ speechRecognition: "denied" }),
      start: async () => ({ matches: [] }),
      stop: async () => {},
    });
    const { dinle, tanimaHataMesaji } = await import("./ses");
    const hatalar: unknown[] = [];
    dinle(
      "en-US",
      () => hatalar.push("sonuç"),
      (k) => hatalar.push(k),
    );
    await bekle();
    await bekle();
    expect(hatalar).toEqual(["not-allowed"]);
    expect(tanimaHataMesaji("not-allowed", UA.android, true)).toContain("Uygulamalar › Pollangu › İzinler");
    expect(tanimaHataMesaji("not-allowed", UA.android, true)).not.toContain("Adres çubuğu");
    vi.unstubAllGlobals();
  });

  it("eklenti yoksa WebView'in tanıması denenmez, konuşma kullanılamaz sayılır", async () => {
    uygulama(null);
    const { dinle, tanimaVarMi, konusmaKullanilamaz } = await import("./ses");
    expect(tanimaVarMi()).toBe(false);
    expect(konusmaKullanilamaz()).toBe(true);
    expect(
      dinle(
        "en-US",
        () => {},
        () => {},
      ),
    ).toBe(false);
    vi.unstubAllGlobals();
  });

  it("sesli okuma yerel eklentiyle, yavaş okumada parça parça ve sırayla", async () => {
    const okunan: string[] = [];
    uygulama(null, {
      speak: async (o: { text: string }) => {
        okunan.push(o.text);
      },
      stop: async () => {},
    });
    const { soyle, YAVAS_HIZ } = await import("./ses");
    let bitti = 0;
    expect(soyle("I am very tired today", "en-US", () => bitti++, YAVAS_HIZ)).toBe(true);
    for (let i = 0; i < 6; i++) await bekle();
    expect(okunan.length).toBeGreaterThan(1);
    expect(okunan.join(" ")).toBe("I am very tired today");
    expect(bitti).toBe(1);
    vi.unstubAllGlobals();
  });
});

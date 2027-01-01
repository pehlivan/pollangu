"use client";

import { okumaSuresiMs, seseUygun, yavasParcalar } from "@/lib/uygulama/okuma";
import {
  yerelOkuma,
  yerelTanima,
  yerelTanimaHatasi,
  yerelUygulamaMi,
  type YerelOkuma,
  type YerelTanima,
} from "@/lib/yerel/yerel";

/**
 * Web Speech API sarmalayıcıları (Chrome/Edge en iyi; Firefox'ta tanıma yok). Android/iOS
 * uygulamasında (Capacitor) aynı işlevler yerel eklentileri kullanır (`lib/yerel/yerel.ts`).
 */

type TanimaSonucu = { transcript: string };
type TanimaOlayi = { results: ArrayLike<ArrayLike<TanimaSonucu>> };
export type Tanima = {
  lang: string;
  maxAlternatives: number;
  onresult: ((e: TanimaOlayi) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  continuous?: boolean;
  interimResults?: boolean;
  start(): void;
  stop?(): void;
  abort?(): void;
};
type TanimaSinifi = new () => Tanima;

export function tanimaSinifi(): TanimaSinifi | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: TanimaSinifi; webkitSpeechRecognition?: TanimaSinifi };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * Konuşma tanıma var mı? Uygulamada yalnız yerel eklenti sayılır: WebView'de tarayıcının
 * tanıma nesnesi görünse de çalışmaz.
 */
export function tanimaVarMi(): boolean {
  if (yerelUygulamaMi()) return yerelTanima() !== null;
  return tanimaSinifi() !== null;
}

const HIZ = 0.9;
/** "🐢 Yavaş dinle": öğrencinin kelimeleri tek tek duyabileceği hız. */
export const YAVAS_HIZ = 0.75;

/** Tarayıcının ses listesi (Chrome'da sonradan yüklenir: `voiceschanged`). */
function sesler(): SpeechSynthesisVoice[] {
  try {
    return speechSynthesis.getVoices();
  } catch {
    return [];
  }
}

/** Dile uyan ses: önce tam eşleşme (ar-SA), sonra aynı dil (ar-EG); yerel sesler önce. */
export function sesSec(dil: string): SpeechSynthesisVoice | undefined {
  const tum = sesler();
  const kod = dil.toLowerCase().replace("_", "-");
  const kok = kod.split("-")[0]!;
  const uyan = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace("_", "-");
  const sirala = (l: SpeechSynthesisVoice[]) => [...l].sort((a, b) => Number(b.localService) - Number(a.localService));
  return sirala(tum.filter((v) => uyan(v) === kod))[0] ?? sirala(tum.filter((v) => uyan(v).split("-")[0] === kok))[0];
}

/** Konuşmacı başına ses tonu: aynı ses tek kalırsa kişiler perdeyle ayrışır. */
const KONUSMACI_PERDE = [1, 0.8, 1.25, 0.9];

/**
 * Dinlemede `n`. konuşmacının sesi: dile uyan sesler arasından sırayla (yerel önce); tek ses varsa `undefined`
 * (o zaman yalnız perde değişir).
 */
export function konusmaciSesi(dil: string, n: number): SpeechSynthesisVoice | undefined {
  const kok = dil.toLowerCase().split(/[-_]/)[0]!;
  const uyan = sesler()
    .filter((v) => v.lang.toLowerCase().split(/[-_]/)[0] === kok)
    .sort((a, b) => Number(b.localService) - Number(a.localService));
  return uyan.length > 1 ? uyan[n % uyan.length] : undefined;
}

/**
 * Bu dilde okuma sesi var mı? Ses listesi henüz yüklenmediyse (ya da tarayıcı hiç listelemiyorsa)
 * `true` sayılır: tarayıcıya bırakılır.
 */
export function sesVarMi(dil: string): boolean {
  if (yerelOkuma()) return true;
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  return sesler().length === 0 || sesSec(dil) !== undefined;
}

const DIL_ADI: Record<string, string> = {
  en: "İngilizce",
  es: "İspanyolca",
  fr: "Fransızca",
  de: "Almanca",
  it: "İtalyanca",
  ru: "Rusça",
  ar: "Arapça",
  tr: "Türkçe",
};

const tarayici = () => (typeof navigator === "undefined" ? "" : navigator.userAgent);

/** Cihazda bu dilin okuma sesi yoksa gösterilecek açıklama. */
export function sesYokMesaji(dil: string, ua = tarayici(), yerel = yerelUygulamaMi()): string {
  const ad = DIL_ADI[dil.split("-")[0]!] ?? "Bu dilin";
  if (yerel)
    return `Bu cihazda ${ad} okuma sesi yüklü değil, o yüzden ses çıkmıyor. Telefonun Ayarlar › Erişilebilirlik › Metin okuma çıkışı bölümünden bu dilin ses verisini indirebilirsin.`;
  // Edge'de çoğu dilin sesi hazır gelir; Windows'a sonradan eklenen sesleri Chrome çoğu zaman görmez.
  const yer = /Windows/.test(ua)
    ? /Edg\//.test(ua)
      ? " Windows'ta Ayarlar › Saat ve dil › Konuşma › Ses ekle'den yükleyip tarayıcıyı kapatıp aç."
      : " En kolayı bu sayfayı Microsoft Edge ile açmak: Edge'de ses hazır gelir."
    : /Mac OS X/.test(ua) && !/Mobile/.test(ua)
      ? " Mac'te Sistem Ayarları › Erişilebilirlik › Seslendirilen İçerik › Sistem sesi'nden ekleyebilirsin."
      : "";
  return `Bu cihazda ${ad} okuma sesi yüklü değil, o yüzden ses çıkmıyor.${yer}`;
}
// Süren okumanın bitiş işlevi: yeni okuma başlarken öncekini kapatır (asla üst üste okunmaz).
let oncekiniBitir: (() => void) | null = null;
// Chrome, referansı tutulmayan konuşmanın `onend`ini bazen hiç göndermez; o yüzden saklanır.
let aktif: SpeechSynthesisUtterance[] | null = null;

function okuyorMu(): boolean {
  try {
    return speechSynthesis.speaking || speechSynthesis.pending;
  } catch {
    return false;
  }
}

/** Süren okumayı durdurur. */
export function sesiDurdur() {
  const f = oncekiniBitir;
  oncekiniBitir = null;
  aktif = null;
  f?.();
  void yerelOkuma()
    ?.stop()
    .catch(() => {});
  try {
    speechSynthesis.cancel();
  } catch {
    /* ses desteklenmiyor */
  }
}

/**
 * Metni sesli okur; önceki okumayı keser, asla üst üste okumaz.
 * `bitince`: okuma bittiğinde (ya da kesildiğinde/okunamadığında) yalnız bir kez çağrılır.
 */
export function soyle(
  metin: string,
  dil: string,
  bitince?: () => void,
  hiz = HIZ,
  /** Dinlemede konuşmacı sırası (0'dan): kişiler farklı ses ya da perdeyle okunur. Verilmezse varsayılan ses. */
  konusmaci?: number,
): boolean {
  sesiDurdur();
  const yo = yerelOkuma();
  const perde = konusmaci === undefined ? undefined : KONUSMACI_PERDE[konusmaci % KONUSMACI_PERDE.length];
  if (yo) return yerelSoyle(yo, metin, dil, bitince, hiz, perde);
  if (!sesVarMi(dil)) {
    bitince?.();
    return false;
  }
  let bitti = false;
  let baslat = 0;
  // Tarayıcı bitişi bildirmezse akış takılmasın.
  const yedek = window.setTimeout(
    () => bitir(),
    okumaSuresiMs(metin, hiz) + (hiz < HIZ ? yavasParcalar(metin).length * 400 : 0) + 1500,
  );
  const bitir = () => {
    if (bitti) return;
    bitti = true;
    clearTimeout(yedek);
    clearTimeout(baslat);
    if (oncekiniBitir === bitir) {
      oncekiniBitir = null;
      aktif = null;
    }
    bitince?.();
  };
  oncekiniBitir = bitir;
  try {
    // Rusça vurgu işareti (´) bazı seslerde ayrı bir ses gibi okunur; okumada atılır.
    const temiz = metin.replace(/\u0301/g, "");
    // Yavaş okumada yalnız `rate` düşürmek bazı seslerde (iPhone, Google çevrim içi sesleri)
    // neredeyse duyulmaz; o yüzden cümle ikişer üçer kelimelik gruplarla, aralarda durarak okunur.
    const yavas = hiz < HIZ ? yavasParcalar(temiz) : [];
    const parcalar = yavas.length ? yavas : [temiz];
    // Ses açıkça seçilmezse bazı masaüstü tarayıcılar varsayılan (ör. İngilizce) sesle okur;
    // o ses Arap/Kiril harflerini okuyamaz ve hiç ses çıkmaz.
    const ayri = konusmaci === undefined ? undefined : konusmaciSesi(dil, konusmaci);
    const v = ayri ?? sesSec(dil);
    const sozler = parcalar.map((parca, i) => {
      const u = new SpeechSynthesisUtterance(seseUygun(parca, dil));
      u.lang = dil;
      if (v) u.voice = v;
      u.rate = hiz;
      // Ayrı ses bulunamadıysa kişiler perdeyle ayrışır.
      if (perde && !ayri) u.pitch = perde;
      u.onerror = bitir;
      if (i === parcalar.length - 1) u.onend = bitir;
      return u;
    });
    aktif = sozler;
    // cancel() ardından hemen speak() bazı tarayıcılarda eski sesi kesemeden yenisini başlatır
    // (üst üste binme); kısa bir ara bunu önler.
    baslat = window.setTimeout(() => {
      if (!bitti && aktif === sozler) {
        // Chrome masaüstünde sentezleyici bazen "duraklatılmış" kalır; speak() o zaman sessizdir.
        // iPhone'da resume() ses oturumunu açık tutup sonraki mikrofonu sağır edebiliyor: orada çağrılmaz.
        if (!iosMu()) speechSynthesis.resume();
        // Hepsi hemen kuyruğa girer: iPhone ilk dokunuştan sonra gelen speak()'i yutabilir.
        for (const u of sozler) speechSynthesis.speak(u);
      }
    }, 60);
  } catch {
    bitir();
  }
  return true;
}

/** Uygulamada sesli okuma: parçalar sırayla okunur; `bitince` yalnız bir kez çağrılır. */
function yerelSoyle(
  yo: YerelOkuma,
  metin: string,
  dil: string,
  bitince: (() => void) | undefined,
  hiz: number,
  perde?: number,
) {
  let bitti = false;
  const temiz = metin.replace(/\u0301/g, "");
  const yavas = hiz < HIZ ? yavasParcalar(temiz) : [];
  const parcalar = yavas.length ? yavas : [temiz];
  const yedek = window.setTimeout(
    () => bitir(),
    okumaSuresiMs(metin, hiz) + (hiz < HIZ ? parcalar.length * 400 : 0) + 3000,
  );
  const bitir = () => {
    if (bitti) return;
    bitti = true;
    clearTimeout(yedek);
    if (oncekiniBitir === bitir) oncekiniBitir = null;
    bitince?.();
  };
  oncekiniBitir = bitir;
  void (async () => {
    for (const parca of parcalar) {
      if (bitti) return;
      await yo.speak({
        text: seseUygun(parca, dil),
        lang: dil,
        rate: hiz,
        ...(perde ? { pitch: perde } : {}),
        category: "playback",
      });
    }
  })()
    .catch(() => {})
    .finally(bitir);
  return true;
}

// Chrome ses listesini sonradan yükler; ilk sorgu boş dönmesin diye erkenden istenir.
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  try {
    speechSynthesis.getVoices();
    speechSynthesis.addEventListener?.("voiceschanged", () => speechSynthesis.getVoices());
  } catch {
    /* ses desteklenmiyor */
  }
}

/** Konuşma tanıma hata kodunu kullanıcıya anlaşılır bir cümleye çevirir. */
export function tanimaHataMesaji(kod?: string, ua = tarayici(), yerel = yerelUygulamaMi()): string {
  if (yerel && kod === "not-allowed")
    return iosMu(ua)
      ? "Mikrofon izni kapalı. Ayarlar › Pollangu bölümünden Mikrofon ve Konuşma Tanıma'yı aç, sonra tekrar dene."
      : "Mikrofon izni kapalı. Telefonun Ayarlar › Uygulamalar › Pollangu › İzinler bölümünden Mikrofon'u aç, sonra tekrar dene.";
  if (yerel && kod === "service-not-allowed")
    return "Bu telefonda konuşma tanıma kullanılamıyor. Google uygulamasının (ya da cihazın ses tanıma hizmetinin) açık olduğundan emin ol; bu arada Atla'ya basabilirsin.";
  // iPadOS Safari kendini Mac gibi tanıtır; dokunmatik Mac yoktur.
  const ios =
    /iPhone|iPad|iPod/.test(ua) ||
    (/Macintosh/.test(ua) && typeof navigator !== "undefined" && navigator.maxTouchPoints > 1);
  const iosUygulama = /CriOS/.test(ua)
    ? "Chrome"
    : /EdgiOS/.test(ua)
      ? "Edge"
      : /FxiOS/.test(ua)
        ? "Firefox"
        : "Safari";
  switch (kod) {
    case "not-allowed":
      return ios
        ? `Mikrofon izni kapalı. ${/iPad/.test(ua) ? "iPad" : "iPhone"}'da Ayarlar › ${iosUygulama} › Mikrofon anahtarını aç, sonra bu sayfayı yenileyip tekrar dene.`
        : /Android/.test(ua)
          ? "Mikrofon izni kapalı. Adres çubuğunun solundaki simgeye dokun, İzinler › Mikrofon'u aç ve tekrar dene."
          : "Mikrofon izni kapalı. Adres çubuğunun solundaki simgeye (🔒) tıkla, Mikrofon'a izin ver ve tekrar dene.";
    case "service-not-allowed":
      return ios
        ? "Konuşma tanıma kapalı. iPhone'da Ayarlar › Genel › Klavye › Dikte'yi açıp Safari'de tekrar dene."
        : "Bu tarayıcıda konuşma tanıma kullanılamıyor. Chrome ile tekrar dene.";
    case "no-speech":
      return "Ses duyulmadı. Mikrofona dokunduktan sonra cümleyi söyle.";
    case "audio-capture":
      return "Mikrofon bulunamadı ya da başka bir uygulama kullanıyor.";
    case "network":
      return "Konuşma tanıma için internet bağlantısı gerekiyor.";
    case "language-not-supported":
      return "Bu tarayıcı bu dilde konuşma tanımayı desteklemiyor. Chrome ile dene ya da Atla'ya bas.";
    case "aborted":
      return "Dinleme durdu. Tekrar dene.";
    default:
      return "Mikrofon açılamadı. Tekrar dene ya da Atla'ya bas.";
  }
}

/**
 * iPhone/iPad (WebKit): sayfada bir ses okununca telefon "yalnız çalma" ses moduna geçer ve ses tanıma
 * sağırlaşır (dinliyor ama hiçbir şey tanımıyor). Konuşma bölümündeyken mikrofon akışı açık tutulursa
 * telefon "kayıt ve çalma" modunda kalır: hem geri okuma çalar hem tanıma çalışır.
 * Deneme için `?iosmik=0` bu davranışı kapatır (oturum boyunca hatırlanır).
 */

export function iosMu(ua = typeof navigator === "undefined" ? "" : navigator.userAgent): boolean {
  if (/iPhone|iPad|iPod/.test(ua)) return true;
  return ua.includes("Macintosh") && typeof navigator !== "undefined" && navigator.maxTouchPoints > 1;
}

function iosMikrofonKapali(): boolean {
  try {
    const p = new URLSearchParams(location.search).get("iosmik");
    if (p !== null) sessionStorage.setItem("pl-iosmik", p);
    return sessionStorage.getItem("pl-iosmik") === "0";
  } catch {
    return false;
  }
}

let tutulanAkis: MediaStream | null = null;
let akisIstegi: Promise<void> | null = null;
let akisIstendi = false;

/** iPhone'da Konuşma bölümüne girince çağrılır: mikrofon akışını açık tutar (başka cihazlarda bir şey yapmaz). */
export function mikrofonuAcikTut(): void {
  if (typeof window === "undefined" || !iosMu() || yerelUygulamaMi() || iosMikrofonKapali()) return;
  akisIstendi = true;
  if (tutulanAkis || akisIstegi || !navigator.mediaDevices?.getUserMedia) return;
  akisIstegi = navigator.mediaDevices
    .getUserMedia({ audio: true })
    .then((a) => {
      // Bu arada bölümden çıkıldıysa hemen bırak.
      if (!akisIstendi) a.getTracks().forEach((t) => t.stop());
      else tutulanAkis = a;
    })
    .catch(() => {
      /* izin yoksa tanıma kendi hatasını gösterir */
    })
    .finally(() => {
      akisIstegi = null;
    });
}

/** Konuşma bölümünden çıkınca mikrofon akışı bırakılır. */
export function mikrofonuBirak(): void {
  akisIstendi = false;
  tutulanAkis?.getTracks().forEach((t) => t.stop());
  tutulanAkis = null;
}

/** Açık mikrofon oturumu: tarayıcı nesneyi bellekten atmasın diye tutulur, yenisinden önce kapatılır. */
let acikTanima: { r: Tanima; sustur: () => void } | null = null;
/** Mikrofon bu sürede sonuç vermezse oturum kapatılır ve "ses alınamadı" sayılır (ekran takılı kalmasın). */
export const TANIMA_SURE_SINIRI_MS = 12000;

function kapatTanima(r: Tanima) {
  try {
    r.abort?.();
  } catch {
    /* zaten kapalı */
  }
}

/**
 * Mikrofonu dinler; olası tüm metinleri döner. `hata` hata koduyla (ör. "not-allowed", "no-speech")
 * yalnız bir kez çağrılır; sonuç gelmeden biten dinleme de "no-speech" sayılır.
 * `basladi`: mikrofon gerçekten açılınca. Sonuç ya da hata gelince oturum hemen kapatılır;
 * TANIMA_SURE_SINIRI_MS içinde hiçbir şey gelmezse "no-speech" sayılır (ekran takılı kalmaz).
 */
export function dinle(
  dil: string,
  sonuc: (alternatifler: string[]) => void,
  hata: (kod?: string) => void,
  basladi?: () => void,
): boolean {
  const yt = yerelTanima();
  if (yt) return yerelDinle(yt, dil, sonuc, hata, basladi);
  // Uygulamada eklenti yoksa WebView'in tanıması da çalışmaz.
  if (yerelUygulamaMi()) return false;
  const SR = tanimaSinifi();
  if (!SR) return false;
  // Önceki oturum hâlâ açıksa (Safari sonuçtan sonra da dinlemeyi sürdürebiliyor; Chrome aynı anda
  // ikinci oturumu sessizce bekletiyor) önce sessizce kapatılır: eski soru için mesaj çıkmaz.
  acikTanima?.sustur();
  let bitti = false;
  let r: Tanima | null = null;
  let sure = 0;
  const birak = () => {
    clearTimeout(sure);
    if (r) {
      // Sonuç geldi ya da hata oldu: mikrofon hemen bırakılır, sıradaki cümle temiz başlar.
      kapatTanima(r);
      if (acikTanima?.r === r) acikTanima = null;
    }
  };
  const kapat = (f: () => void) => {
    if (bitti) return;
    bitti = true;
    birak();
    f();
  };
  try {
    // Okuma sürerken mikrofon kendi sesini duymasın. Okuma yoksa cancel() çağrılmaz:
    // iPhone'da mikrofon açılırken yapılan cancel() tanımayı sağır edebiliyor (12 Aralık öncesi böyleydi).
    if (aktif || oncekiniBitir || okuyorMu()) sesiDurdur();
    r = new SR();
    r.lang = dil;
    r.maxAlternatives = 3;
    r.continuous = false;
    r.interimResults = false;
    r.onstart = () => !bitti && basladi?.();
    r.onresult = (e) => kapat(() => sonuc(Array.from(e.results[0] ?? [], (a) => a.transcript)));
    r.onerror = (e) => kapat(() => hata(e?.error));
    r.onend = () => kapat(() => hata("no-speech"));
    acikTanima = {
      r,
      sustur: () => {
        bitti = true;
        birak();
      },
    };
    sure = window.setTimeout(() => kapat(() => hata("no-speech")), TANIMA_SURE_SINIRI_MS);
    r.start();
  } catch {
    kapat(() => hata());
  }
  return true;
}

/** Uygulamadaki açık yerel dinleme (yenisinden önce sessizce kapatılır). */
let yerelAcik: { sustur: () => void } | null = null;

/** Uygulamada konuşma tanıma: izin, dinleme, sonuç; `dinle` ile aynı sözleşme. */
function yerelDinle(
  yt: YerelTanima,
  dil: string,
  sonuc: (alternatifler: string[]) => void,
  hata: (kod?: string) => void,
  basladi?: () => void,
): boolean {
  yerelAcik?.sustur();
  acikTanima?.sustur();
  if (oncekiniBitir || okuyorMu()) sesiDurdur();
  let bitti = false;
  let sure = 0;
  const durdur = () => void yt.stop().catch(() => {});
  const kapat = (f: () => void) => {
    if (bitti) return;
    bitti = true;
    clearTimeout(sure);
    if (yerelAcik === oturum) yerelAcik = null;
    f();
  };
  const oturum = {
    sustur: () => {
      bitti = true;
      clearTimeout(sure);
      durdur();
    },
  };
  yerelAcik = oturum;
  void (async () => {
    const izin = await yt.checkPermissions().catch(() => null);
    if (izin?.speechRecognition !== "granted") {
      const yeni = await yt.requestPermissions().catch(() => null);
      if (yeni?.speechRecognition !== "granted") return kapat(() => hata("not-allowed"));
    }
    if (bitti) return;
    // İzin penceresi süreye sayılmaz: süre mikrofon açılınca başlar.
    sure = window.setTimeout(() => {
      durdur();
      kapat(() => hata("no-speech"));
    }, TANIMA_SURE_SINIRI_MS);
    basladi?.();
    const r = await yt.start({ language: dil, maxResults: 3, partialResults: false, popup: false });
    const al = (r && r.matches ? r.matches : []).filter((m) => typeof m === "string" && m.trim());
    kapat(() => (al.length ? sonuc(al) : hata("no-speech")));
  })().catch((e: unknown) => kapat(() => hata(yerelTanimaHatasi(e))));
  return true;
}

/** Bu hatalar konuşmanın bu cihazda/oturumda çalışmadığını gösterir (izin yok, mikrofon yok, dil yok). */
const KALICI_HATALAR = new Set(["not-allowed", "service-not-allowed", "audio-capture", "language-not-supported"]);
/** Arka arkaya bu kadar "ses duyulmadı" da bozuk mikrofon sayılır. */
const SESSIZ_SINIRI = 3;
const OTURUM_ANAHTARI = "pl-konusma-yok";
let sessizSayisi = 0;

/**
 * Konuşma hatasını kaydeder. Kalıcı bir hata ya da arka arkaya 3 sessiz deneme, bu oturum için
 * "konuşma kullanılamıyor" sayılır: "4 yaprak" kuralında Konuşma yerine Yazma sayılır.
 * Döndürdüğü değer: konuşma artık kullanılamıyor mu.
 */
export function konusmaHatasiKaydet(kod?: string): boolean {
  sessizSayisi = kod === "no-speech" ? sessizSayisi + 1 : 0;
  if ((kod && KALICI_HATALAR.has(kod)) || sessizSayisi >= SESSIZ_SINIRI) {
    try {
      sessionStorage.setItem(OTURUM_ANAHTARI, "1");
    } catch {
      /* gizli sekme */
    }
  }
  return konusmaKullanilamaz();
}

/** Başarılı bir tanıma sessiz sayacını ve oturum işaretini sıfırlar (mikrofon düzelmiş). */
export function konusmaCalisti() {
  sessizSayisi = 0;
  try {
    sessionStorage.removeItem(OTURUM_ANAHTARI);
  } catch {
    /* gizli sekme */
  }
}

/** Konuşma bu tarayıcıda yok ya da bu oturumda mikrofon çalışmadı. */
export function konusmaKullanilamaz(): boolean {
  if (typeof window === "undefined") return false;
  if (!tanimaVarMi()) return true;
  try {
    return sessionStorage.getItem(OTURUM_ANAHTARI) === "1";
  } catch {
    return false;
  }
}

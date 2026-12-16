import type { DersPaketi } from "@/lib/icerik/sema";
import { kalipGosterimi, tamCumle } from "@/lib/icerik/yardimci";
import { DILLER } from "@/lib/uygulama/yardimci";

/**
 * Tanıtımdaki dil sayfalarının adresleri (pollangu.com/ingilizce …), sitedeki sırayla.
 * Hangi dillerin gösterileceğini yayındaki paketler belirler (`hazirDiller`); burada yalnız adres durur.
 */
export const DIL_ADRESLERI: Record<string, string> = {
  en: "ingilizce",
  es: "ispanyolca",
  de: "almanca",
  fr: "fransizca",
  it: "italyanca",
  ru: "rusca",
  ar: "arapca",
};

/** Sağdan sola yazılan hedef diller. */
const SAGDAN_SOLA = new Set(["ar"]);

export type DilBilgisi = {
  kod: string;
  ad: string;
  adres: string;
  /** `/img/flag-<bayrak>.webp`; yoksa bayrak gösterilmez. */
  bayrak?: string;
};

/** Yayındaki paketlerden (anahtar "tr>es") Türkçe konuşanlar için hazır diller, `DIL_ADRESLERI` sırasıyla. */
export function hazirDiller(paketler: Record<string, unknown>): DilBilgisi[] {
  const hazir = new Set(
    Object.keys(paketler)
      .filter((c) => c.startsWith("tr>"))
      .map((c) => c.slice(3)),
  );
  const sira = Object.keys(DIL_ADRESLERI);
  return [...hazir]
    .sort((a, b) => (sira.indexOf(a) + 1 || 99) - (sira.indexOf(b) + 1 || 99))
    .map((kod) => ({
      kod,
      ad: DILLER[kod]?.ad ?? kod,
      adres: DIL_ADRESLERI[kod] ?? kod,
      bayrak: DILLER[kod]?.bayrak,
    }));
}

/** "İngilizce, İspanyolca ve Arapça" */
export function dilListesi(adlar: string[]): string {
  if (adlar.length < 2) return adlar.join("");
  return `${adlar.slice(0, -1).join(", ")} ve ${adlar.at(-1)}`;
}

export type SeviyeOzeti = { ad: string; cef: string; cicek: number; cumle: number };

/** Paketteki her seviyenin çiçek ve cümle sayısı (elle yazılmaz, içerikten sayılır). */
export function seviyeOzetleri(paket: DersPaketi): SeviyeOzeti[] {
  return paket.seviyeler.map((s) => ({
    ad: s.ad,
    cef: s.cef,
    cicek: s.kaliplar.length,
    cumle: s.kaliplar.reduce((t, k) => t + k.ogeler.length, 0),
  }));
}

export type OrnekCicek = {
  dil: string;
  yon: "rtl" | "ltr";
  /** Ekrandaki kalıp ("I am …"). */
  kalip: string;
  kalipOkunus?: string;
  yapraklar: { kelime: string; cumle: string; ceviri: string; okunus?: string }[];
};

/**
 * Dil sayfasındaki örnek çiçek: ilk seviyenin ilk tam (8 yapraklı) çiçeği, olduğu gibi.
 * Cümle, çeviri ve okunuş yalnız paketten gelir.
 */
export function ornekCicek(paket: DersPaketi, yaprakSayisi = 8): OrnekCicek {
  const kaliplar = paket.seviyeler[0]?.kaliplar ?? [];
  const k = kaliplar.find((x) => x.ogeler.length >= yaprakSayisi) ?? kaliplar[0];
  if (!k) throw new Error(`${paket.hedefDil}: örnek çiçek yok`);
  return {
    dil: paket.hedefDil,
    yon: SAGDAN_SOLA.has(paket.hedefDil) ? "rtl" : "ltr",
    kalip: kalipGosterimi(k.kalip),
    kalipOkunus: k.kalipOkunus,
    yapraklar: k.ogeler.slice(0, yaprakSayisi).map((o) => ({
      kelime: o.kelime,
      cumle: tamCumle(k, o),
      ceviri: o.ceviri,
      okunus: o.okunus,
    })),
  };
}

/** Dil adının belirtme hâli: "İngilizce" → "İngilizceyi", "Arapça" → "Arapçayı". */
export const belirtmeHali = (ad: string): string => `${ad}${/[eiöü]$/.test(ad) ? "yi" : "yı"}`;

export type DilSayfasiMetni = {
  /** Sekme başlığı (şablon " · Pollangu" ekler). */
  baslik: string;
  aciklama: string;
  h1: string;
  sss: { s: string; c: string }[];
};

/** Dil sayfasının başlık, açıklama ve SSS metinleri; sayılar paketten. */
export function dilSayfasiMetni(dil: Pick<DilBilgisi, "kod" | "ad">, paket: DersPaketi): DilSayfasiMetni {
  const ozet = seviyeOzetleri(paket);
  const cicek = ozet.reduce((t, s) => t + s.cicek, 0);
  const cumle = ozet.reduce((t, s) => t + s.cumle, 0);
  const ilk = ozet[0]?.cef ?? "A1";
  const son = ozet.at(-1)?.cef ?? "C1";
  const sayi = (n: number) => n.toLocaleString("tr-TR");
  const sss = [
    {
      s: `Pollangu'da ${dil.ad} öğrenmek ücretsiz mi?`,
      c: `Evet. ${ozet.length} seviyenin tamamı ve dört beceri ücretsiz. Reklam ya da ücretli üyelik yok.`,
    },
    {
      s: "Hesap açmam gerekiyor mu?",
      c: "Hayır. Misafir olarak hemen başlayabilirsin; ilerlemen bu tarayıcıda saklanır. Hesap açarsan ilerlemen hesabına bağlanır.",
    },
    {
      s: `Hiç ${dil.ad} bilmiyorum, nereden başlamalıyım?`,
      c:
        dil.kod === "en"
          ? "“Tohum olarak başla” ile A1 seviyesinden, en temel kalıplardan başlarsın. Biraz biliyorsan “Ormana gir” ile 15 soruluk seviye testini çöz, sana uygun seviyeden devam et."
          : `Tohum (${ilk}) seviyesinin ilk çiçeğinden, en temel kalıplardan başlarsın. Her çiçek sekiz kısa cümle; bir çiçeği bitirince sıradaki açılır.`,
    },
    ...(dil.kod === "ar" || dil.kod === "ru"
      ? [
          {
            s: `${dil.kod === "ar" ? "Arap" : "Kiril"} alfabesini bilmem gerekiyor mu?`,
            c: "Hayır. Her cümlenin altında Türk harfleriyle okunuşu yazar ve yeni harfler çiçek çiçek tanıtılır. Yazarken ekrandaki klavyeyi kullanabilirsin.",
          },
        ]
      : []),
    {
      s: "Konuşma ve dinleme hangi tarayıcıda çalışır?",
      c: "Tarayıcının ses özelliklerini kullanır; en iyi Chrome ve Edge'de çalışır. Firefox konuşmayı desteklemiyor, orada okuma ve yazma ile devam edebilirsin.",
    },
  ];
  return {
    baslik: `Ücretsiz ${dil.ad} Öğren: Çiçek Yöntemi`,
    aciklama: `${belirtmeHali(dil.ad)} ücretsiz öğren: ${ilk}'den ${son}'e ${ozet.length} seviye, ${sayi(cicek)} çiçek, ${sayi(cumle)} cümle. Çiçek Yöntemi ile dinle, oku, yaz ve konuş. Kayıt gerekmez.`,
    h1: `Ücretsiz ${dil.ad} öğren`,
    sss,
  };
}

import { katla } from "./yonetimTipleri";
import { gunTarihi, tarihGun } from "./zaman";

/**
 * Geri çağırma (yönetim paneli, `/admin/geri-cagirma`): ara veren kullanıcıları gruplar ve onlara
 * yöneticinin onayıyla bir kez hatırlatma gönderilmesini sağlar. Saf ve testli; gönderim
 * `lib/bildirim/sunucu.ts` `geriCagirmaGonder` ile yapılır.
 *
 * Kurallar:
 * - Gruplar: hiç başlamamış (kayıttan ≥ 3 gün), 3–6, 7–13, 14+ gün çalışmamış.
 * - Yönetici/editör rolleri ve "test" etiketliler listeye girmez.
 * - Kanal: 🔔 bildirim açık (cihaz > 0) ya da ✉️ e-posta onayı + doğrulanmış adres; ikisi de yoksa "yok".
 * - Aynı kişiye 14 günde en fazla bir geri çağırma (push `durum.g` ya da e-posta `durum.e`).
 * - Push geri çağırması akşam hatırlatmasıyla çakışmaz: bugün akşam hatırlatması almışa gitmez,
 *   bugün geri çağrılana akşam hatırlatması gitmez (`aksamGonderimleri`).
 */

export const GERI_CAGIRMA_ARASI = 14;

export const GRUPLAR = [
  {
    kod: "baslamadi",
    ad: "Hiç başlamamış",
    alt: "Kayıt olmuş, kayıttan bu yana en az 3 gün geçmiş, hiç yaprak açmamış.",
  },
  { kod: "g3", ad: "3–6 gün ara", alt: "Son çalışmasının üzerinden 3–6 gün geçmiş." },
  { kod: "g7", ad: "7–13 gün ara", alt: "Son çalışmasının üzerinden 7–13 gün geçmiş." },
  { kod: "g14", ad: "14+ gün ara", alt: "Son çalışmasının üzerinden 14 gün ya da daha fazla geçmiş." },
] as const;
export type GrupKodu = (typeof GRUPLAR)[number]["kod"];
export const grupKoduMu = (k: unknown): k is GrupKodu => GRUPLAR.some((g) => g.kod === k);

/**
 * Hazır mesajlar (Türkçe; İngilizcesi `lib/arayuz/en.ts`, ana dili İngilizce olana `cevir()` ile).
 * Yönetici Türkçe metni gönderimden önce değiştirebilir; İngilizce konuşanlara hazır İngilizce gider.
 */
export const GERI_CAGIRMA_MESAJLARI: Record<GrupKodu, { baslik: string; govde: string }> = {
  baslamadi: {
    baslik: "İlk çiçeğin seni bekliyor 🌱",
    govde: "Birkaç dakikada ilk çiçeğini aç; ilk yaprak en kolayı.",
  },
  g3: { baslik: "Bahçen seni bekliyor 🌸", govde: "Kaldığın çiçek yerinde duruyor. Bir yaprakla devam et." },
  g7: {
    baslik: "Çiçeklerin susadı 💧",
    govde: "Bir haftadır ara verdin. Birkaç yaprak sula, kaldığın yerden devam et.",
  },
  g14: {
    baslik: "Kaldığın yer hâlâ burada 🌷",
    govde: "Ara vermek sorun değil. Kısa bir turla kaldığın çiçekten yeniden başla.",
  },
};

export type Kanal = { push: boolean; eposta: boolean };

/** Panel için gereken kullanıcı alanları (`KullaniciOzeti`nin alt kümesi). */
export type GeriCagirmaKullanici = {
  uid: string;
  ad: string | null;
  eposta: string | null;
  dogrulandi: boolean;
  rol: string | null;
  etiketler: string[];
  kayitGun: number | null;
  sonOgrenmeGun: number | null;
  yaprak: number;
  enIleri: { seviye: number; sira: number; ad: string } | null;
};

/** Kullanıcının bildirim durumu (`users/{uid}/bildirim/durum`): g = push, e = e-posta geri çağırma günü. */
export type GeriCagirmaDurumu = { h?: string; g?: string; e?: string };

export type GeriCagirmaSatiri = {
  uid: string;
  ad: string | null;
  eposta: string | null;
  grup: GrupKodu;
  /** Son çalışma günü (yoksa null); hiç başlamamışta kayıt günü ayrıca. */
  sonCalisma: number | null;
  kayitGun: number | null;
  /** Bugünle son çalışma (ya da kayıt) arasındaki gün. */
  ara: number;
  kaldigi: string | null;
  yaprak: number;
  kanal: Kanal;
  /** Son geri çağırma günü ("YYYY-AA-GG", push ya da e-posta; hangisi yeniyse). */
  sonGonderim: string | null;
  /** 14 gün sınırı dolmadıysa false (bu turda gönderilmez). */
  uygun: boolean;
};

/** Listeye girmeyenler: yönetici/editör ve "test" etiketliler. */
export const disaridaMi = (k: Pick<GeriCagirmaKullanici, "rol" | "etiketler">) =>
  k.rol === "admin" || k.rol === "editor" || k.etiketler.some((e) => katla(e) === "test");

/** Grup (yoksa null: bugün/dün/önceki gün çalışmış ya da yeni kayıt). */
export function grupBul(k: Pick<GeriCagirmaKullanici, "sonOgrenmeGun" | "kayitGun" | "yaprak">, bugun: number) {
  if (k.sonOgrenmeGun === null && k.yaprak === 0) {
    if (k.kayitGun === null || bugun - k.kayitGun < 3) return null;
    return { grup: "baslamadi" as const, ara: bugun - k.kayitGun };
  }
  if (k.sonOgrenmeGun === null) return null;
  const ara = bugun - k.sonOgrenmeGun;
  if (ara < 3) return null;
  return { grup: (ara < 7 ? "g3" : ara < 14 ? "g7" : "g14") as GrupKodu, ara };
}

/** İki tarihten yenisi. */
const yeni = (a?: string, b?: string) => (a && b ? (a > b ? a : b) : (a ?? b ?? null));

/** Son geri çağırmadan bu yana 14 gün geçti mi (hiç yoksa evet). */
export function siniriGectiMi(d: GeriCagirmaDurumu | undefined, bugun: number): boolean {
  const son = tarihGun(yeni(d?.g, d?.e));
  return son === null || bugun - son >= GERI_CAGIRMA_ARASI;
}

/** Kullanıcıları gruplar; en uzun ara başta. */
export function geriCagirmaListesi(
  kullanicilar: GeriCagirmaKullanici[],
  bugun: number,
  bilgi: {
    pushAcik: ReadonlySet<string>;
    epostaOnayli: ReadonlySet<string>;
    durum: ReadonlyMap<string, GeriCagirmaDurumu>;
  },
): GeriCagirmaSatiri[] {
  const o: GeriCagirmaSatiri[] = [];
  for (const k of kullanicilar) {
    if (disaridaMi(k)) continue;
    const g = grupBul(k, bugun);
    if (!g) continue;
    const d = bilgi.durum.get(k.uid);
    o.push({
      uid: k.uid,
      ad: k.ad,
      eposta: k.eposta,
      grup: g.grup,
      sonCalisma: k.sonOgrenmeGun,
      kayitGun: k.kayitGun,
      ara: g.ara,
      kaldigi: k.enIleri?.ad ?? null,
      yaprak: k.yaprak,
      kanal: { push: bilgi.pushAcik.has(k.uid), eposta: !!k.eposta && k.dogrulandi && bilgi.epostaOnayli.has(k.uid) },
      sonGonderim: yeni(d?.g, d?.e),
      uygun: siniriGectiMi(d, bugun),
    });
  }
  return o.sort((a, b) => b.ara - a.ara);
}

export type GrupOzeti = { push: number; eposta: number; kanalsiz: number; sinirda: number; toplam: number };

/** Gönderim onayı için grup sayıları: kanala göre (yalnız 14 gün sınırı dolmuşlar), sınırda bekleyenler ayrı. */
export function grupOzeti(satirlar: GeriCagirmaSatiri[], grup: GrupKodu): GrupOzeti {
  const s = satirlar.filter((x) => x.grup === grup);
  const uygun = s.filter((x) => x.uygun);
  return {
    toplam: s.length,
    push: uygun.filter((x) => x.kanal.push).length,
    eposta: uygun.filter((x) => x.kanal.eposta).length,
    kanalsiz: s.filter((x) => !x.kanal.push && !x.kanal.eposta).length,
    sinirda: s.filter((x) => !x.uygun).length,
  };
}

/** Push adayları: gruptaki, bildirimi açık ve 14 gün sınırı dolmuş kişiler. */
export const pushAdaylari = (satirlar: GeriCagirmaSatiri[], grup: GrupKodu) =>
  satirlar.filter((x) => x.grup === grup && x.uygun && x.kanal.push).map((x) => x.uid);

/** E-posta adayları (BCC): gruptaki, onaylı ve doğrulanmış adresi olan, 14 gün sınırı dolmuş kişiler. */
export const epostaAdaylari = (satirlar: GeriCagirmaSatiri[], grup: GrupKodu) =>
  satirlar.filter((x) => x.grup === grup && x.uygun && x.kanal.eposta && x.eposta);

/**
 * Sunucuda gönderimden hemen önce: bildirim durumuna göre bu kişiye bugün push geri çağırması
 * gidebilir mi (bugün akşam hatırlatması almamış, 14 gün sınırı dolmuş).
 */
export function pushGidebilirMi(d: GeriCagirmaDurumu | undefined, bugun: number): boolean {
  return d?.h !== gunTarihi(bugun) && siniriGectiMi(d, bugun);
}

/** E-posta geri çağırma metni (BCC ile yöneticinin kendi e-postasından gönderilir; ret satırı zorunlu). */
export function epostaMetni(m: { baslik: string; govde: string }): string {
  return `Merhaba,\n\n${m.govde}\n\nKaldığın yerden devam etmek için: https://pollangu.com/app\n\nBu e-postayı Pollangu Profil'inde yenilik, kampanya ve hatırlatma e-postalarına onay verdiğin için aldın. Onayını Profil'den ya da bu e-postayı yanıtlayarak istediğin an geri alabilirsin.\n\nPollangu`;
}

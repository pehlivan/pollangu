"use server";

import { refresh, revalidatePath } from "next/cache";
import { z } from "zod";
import { adminAuth } from "@/lib/firebase/admin";
import { duyuruGonder, geriCagirmaEpostaIsaretle, geriCagirmaGonder } from "@/lib/bildirim/sunucu";
import { gonderimOrtamiUygunMu } from "@/lib/bildirim/bildirim";
import { cevir } from "@/lib/arayuz/dil";
import { epostaAdaylari, GERI_CAGIRMA_MESAJLARI, grupKoduMu, pushAdaylari } from "@/lib/admin/geriCagirma";
import { geriCagirmaVerisi } from "@/lib/admin/sunucu/geriCagirma";
import { sonYenilik } from "@/lib/yenilik/yenilikler";
import { FILTRE_ALANLARI, HAZIR_GRUPLAR } from "@/lib/admin/filtre";
import { adminZorunlu } from "@/lib/admin/sunucu/yetki";
import { onbellegiBosalt } from "@/lib/admin/sunucu/veri";
import {
  etiketleriYaz,
  islemKaydet,
  kampanyaSil,
  kampanyaYaz,
  kampanyalar,
  notEkle,
  notSil,
  segmentEkle,
  segmentSil,
  segmentler,
} from "@/lib/admin/sunucu/yonetim";
import { etiketleriCoz, KampanyaSema, NotSema, SegmentSema } from "@/lib/admin/yonetimTipleri";

/**
 * Yönetici işlemleri. Her eylem önce sunucuda admin yetkisini doğrular (Server Action'lar herkese
 * açık uç noktalardır), girdiyi doğrular, yapar ve işlem kaydına yazar. Kullanıcıya mesaj yalnız
 * `duyuruGonderEylem` ve `geriCagirmaGonderEylem` gönderir (yöneticinin onay kutusu ve düğmesiyle,
 * yalnız canlı sitede); hiçbiri öğrenme verisini (users/{uid}) değiştirmez.
 */

export type Sonuc = { hata?: string; tamam?: string };

const Uid = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const Id = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);

async function kullaniciVarMi(uid: string) {
  try {
    await adminAuth()!.getUser(uid);
    return true;
  } catch {
    return false;
  }
}

export async function onbellekYenile() {
  const admin = await adminZorunlu();
  onbellegiBosalt();
  await islemKaydet(admin, "veri-yenile");
  refresh();
}

export async function notEkleEylem(uid: string, _: Sonuc, form: FormData): Promise<Sonuc> {
  const admin = await adminZorunlu();
  const u = Uid.safeParse(uid);
  const metin = NotSema.safeParse(form.get("metin") ?? "");
  if (!u.success || !(await kullaniciVarMi(u.data))) return { hata: "Kullanıcı bulunamadı" };
  if (!metin.success) return { hata: metin.error.issues[0]!.message };
  await notEkle(u.data, metin.data, admin.eposta);
  await islemKaydet(admin, "not-ekle", u.data);
  revalidatePath(`/admin/kullanicilar/${u.data}`);
  return { tamam: "Not eklendi" };
}

export async function notSilEylem(uid: string, notId: string) {
  const admin = await adminZorunlu();
  const u = Uid.parse(uid);
  const n = z.string().uuid().parse(notId);
  await notSil(u, n);
  await islemKaydet(admin, "not-sil", u);
  revalidatePath(`/admin/kullanicilar/${u}`);
}

export async function etiketKaydetEylem(uid: string, _: Sonuc, form: FormData): Promise<Sonuc> {
  const admin = await adminZorunlu();
  const u = Uid.safeParse(uid);
  if (!u.success || !(await kullaniciVarMi(u.data))) return { hata: "Kullanıcı bulunamadı" };
  const etiketler = etiketleriCoz(String(form.get("etiketler") ?? ""));
  await etiketleriYaz(u.data, etiketler);
  await islemKaydet(admin, "etiket-guncelle", u.data, { etiketler: etiketler.join(", ") });
  onbellegiBosalt();
  revalidatePath(`/admin/kullanicilar/${u.data}`);
  return { tamam: "Etiketler kaydedildi" };
}

export async function segmentKaydetEylem(_: Sonuc, form: FormData): Promise<Sonuc> {
  const admin = await adminZorunlu();
  const s = SegmentSema.safeParse({ ad: form.get("ad") ?? "", aciklama: form.get("aciklama") ?? "" });
  if (!s.success) return { hata: s.error.issues[0]!.message };
  const ham = new URLSearchParams(String(form.get("filtre") ?? ""));
  const filtre: Record<string, string> = {};
  for (const k of [...FILTRE_ALANLARI, "grup"] as const) {
    const v = ham.get(k);
    if (v) filtre[k] = v.slice(0, 80);
  }
  if (filtre.grup && !HAZIR_GRUPLAR.some((g) => g.kod === filtre.grup)) delete filtre.grup;
  if (!Object.keys(filtre).length) return { hata: "Önce en az bir filtre seç" };
  if ((await segmentler()).length >= 100) return { hata: "En fazla 100 segment kaydedilebilir" };
  const id = await segmentEkle({ ...s.data, filtre, olusturan: admin.eposta, zaman: Date.now() });
  await islemKaydet(admin, "segment-kaydet", id, { ad: s.data.ad });
  revalidatePath("/admin/kullanicilar");
  return { tamam: `"${s.data.ad}" segmenti kaydedildi` };
}

export async function segmentSilEylem(id: string) {
  const admin = await adminZorunlu();
  const i = Id.parse(id);
  const kullanan = (await kampanyalar()).filter((k) => k.hedefTur === "segment" && k.hedefKod === i);
  if (kullanan.length) throw new Error("Bu segmenti kullanan kampanya var");
  await segmentSil(i);
  await islemKaydet(admin, "segment-sil", i);
  revalidatePath("/admin/kullanicilar");
}

export async function kampanyaKaydetEylem(_: Sonuc, form: FormData): Promise<Sonuc> {
  const admin = await adminZorunlu();
  const al = (k: string) => String(form.get(k) ?? "");
  const k = KampanyaSema.safeParse({
    ad: al("ad"),
    aciklama: al("aciklama"),
    hedefTur: al("hedefTur"),
    hedefKod: al("hedefKod"),
    avantaj: al("avantaj"),
    baslangic: al("baslangic"),
    bitis: al("bitis"),
    durum: al("durum"),
  });
  if (!k.success) return { hata: k.error.issues[0]!.message };
  const idHam = al("id");
  const id = idHam ? Id.safeParse(idHam) : null;
  if (id && !id.success) return { hata: "Geçersiz kampanya" };
  const mevcut = id ? (await kampanyalar()).find((x) => x.id === id.data) : undefined;
  if (id && !mevcut) return { hata: "Kampanya bulunamadı" };
  const simdi = Date.now();
  const yeniId = await kampanyaYaz(id?.data ?? null, {
    ...k.data,
    hedefKod: k.data.hedefTur === "hepsi" ? "" : k.data.hedefKod,
    kanal: "yok",
    olusturan: mevcut?.olusturan ?? admin.eposta,
    olusturma: mevcut?.olusturma ?? simdi,
    guncelleme: simdi,
  });
  await islemKaydet(admin, id ? "kampanya-guncelle" : "kampanya-olustur", yeniId, {
    ad: k.data.ad,
    durum: k.data.durum,
  });
  revalidatePath("/admin/kampanyalar");
  return { tamam: id ? "Kampanya güncellendi" : "Kampanya oluşturuldu (kimseye bir şey gönderilmedi)" };
}

export async function kampanyaSilEylem(id: string) {
  const admin = await adminZorunlu();
  const i = Id.parse(id);
  await kampanyaSil(i);
  await islemKaydet(admin, "kampanya-sil", i);
  revalidatePath("/admin/kampanyalar");
}

const DuyuruSema = z.object({
  id: z.string(),
  baslik: z.string().trim().min(2, "Başlık en az 2 karakter").max(60),
  govde: z.string().trim().min(2, "Metin en az 2 karakter").max(160),
  onay: z.literal("on", { error: "Göndermek için onay kutusunu işaretle" }),
});

/** "Yenilikler" duyurusunu web push ile gönderir: yalnız son duyuru, aboneye bir kez. */
export async function duyuruGonderEylem(_: Sonuc, form: FormData): Promise<Sonuc> {
  const admin = await adminZorunlu();
  const g = DuyuruSema.safeParse(Object.fromEntries(form));
  if (!g.success) return { hata: g.error.issues[0]!.message };
  if (g.data.id !== sonYenilik()?.id) return { hata: "Duyuru değişmiş; sayfayı yenile" };
  if (!gonderimOrtamiUygunMu(process.env.VERCEL_ENV)) return { hata: ONIZLEME_HATASI };
  try {
    const en = sonYenilik()?.en;
    const s = await duyuruGonder({
      id: g.data.id,
      baslik: g.data.baslik,
      govde: g.data.govde,
      en: en && { baslik: en.baslik, govde: en.ozet },
    });
    await islemKaydet(admin, "duyuru-gonder", g.data.id, {
      aday: s.aday,
      gonderilen: s.gonderilen,
      basarisiz: s.basarisiz,
    });
    revalidatePath("/admin/duyuru");
    return { tamam: `${s.aday} kişiye gönderildi (${s.gonderilen} cihaz, ${s.basarisiz} başarısız)` };
  } catch (e) {
    console.error("duyuru", (e as Error).message);
    return { hata: "Gönderilemedi (servis hesabı ya da FCM hatası)" };
  }
}

const ONIZLEME_HATASI = "Önizlemeden gönderilmez; canlı sitede (pollangu.com/admin) gönder";

const GeriCagirmaSema = z.object({
  grup: z.string().refine(grupKoduMu, "Grup seçilmedi"),
  baslik: z.string().trim().min(2, "Başlık en az 2 karakter").max(60, "Başlık en fazla 60 karakter"),
  govde: z.string().trim().min(2, "Metin en az 2 karakter").max(160, "Metin en fazla 160 karakter"),
  onay: z.literal("on", { message: "Onay kutusunu işaretle" }),
});

/**
 * Geri çağırma bildirimi: gruptaki, bildirimi açık, 14 gün sınırı dolmuş ve bugün akşam hatırlatması
 * almamış kişilere bir mesaj. Liste o anki veriyle yeniden kurulur; her gönderim işlem kaydına yazılır.
 */
export async function geriCagirmaGonderEylem(_: Sonuc, form: FormData): Promise<Sonuc> {
  const admin = await adminZorunlu();
  const g = GeriCagirmaSema.safeParse(Object.fromEntries(form));
  if (!g.success) return { hata: g.error.issues[0]!.message };
  if (!gonderimOrtamiUygunMu(process.env.VERCEL_ENV)) return { hata: ONIZLEME_HATASI };
  const grup = g.data.grup as keyof typeof GERI_CAGIRMA_MESAJLARI;
  try {
    const { satirlar } = await geriCagirmaVerisi();
    const uidler = pushAdaylari(satirlar, grup);
    const hazir = GERI_CAGIRMA_MESAJLARI[grup];
    const s = await geriCagirmaGonder(
      uidler,
      { baslik: g.data.baslik, govde: g.data.govde },
      { baslik: cevir(hazir.baslik, "en"), govde: cevir(hazir.govde, "en") },
    );
    await islemKaydet(admin, "geri-cagirma-push", grup, {
      aday: s.aday,
      gonderilen: s.gonderilen,
      basarisiz: s.basarisiz,
      baslik: g.data.baslik,
    });
    revalidatePath("/admin/geri-cagirma");
    return { tamam: `${s.aday} kişiye gönderildi (${s.gonderilen} cihaz, ${s.basarisiz} başarısız)` };
  } catch (e) {
    console.error("geri-cagirma", (e as Error).message);
    return { hata: "Gönderilemedi (servis hesabı ya da FCM hatası)" };
  }
}

const EpostaGonderildiSema = z.object({
  grup: z.string().refine(grupKoduMu, "Grup seçilmedi"),
  onay: z.literal("on", { message: "Onay kutusunu işaretle" }),
});

/**
 * "Gönderdim": yönetici e-postayı kendi adresinden BCC ile gönderdikten sonra basar. Listedeki
 * alıcıların e-posta geri çağırma günü işaretlenir (14 gün sınırı) ve işlem kaydına yazılır.
 */
export async function geriCagirmaEpostaEylem(_: Sonuc, form: FormData): Promise<Sonuc> {
  const admin = await adminZorunlu();
  const g = EpostaGonderildiSema.safeParse(Object.fromEntries(form));
  if (!g.success) return { hata: g.error.issues[0]!.message };
  if (!gonderimOrtamiUygunMu(process.env.VERCEL_ENV)) return { hata: ONIZLEME_HATASI };
  const grup = g.data.grup as keyof typeof GERI_CAGIRMA_MESAJLARI;
  try {
    const { satirlar } = await geriCagirmaVerisi();
    const uidler = epostaAdaylari(satirlar, grup).map((x) => x.uid);
    if (!uidler.length) return { hata: "Bu grupta e-posta alıcısı yok" };
    await geriCagirmaEpostaIsaretle(uidler);
    await islemKaydet(admin, "geri-cagirma-eposta", grup, { alici: uidler.length });
    revalidatePath("/admin/geri-cagirma");
    return { tamam: `${uidler.length} kişinin e-posta gönderimi kaydedildi` };
  } catch (e) {
    console.error("geri-cagirma-eposta", (e as Error).message);
    return { hata: "Kaydedilemedi (servis hesabı?)" };
  }
}

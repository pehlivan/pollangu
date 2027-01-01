import Anthropic from "@anthropic-ai/sdk";
import { adminDb } from "@/lib/firebase/admin";
import { oturumKullanicisi } from "@/lib/oturum/sunucu";
import { trGunu } from "@/lib/olcum/olcum";
import { ozellikAcik } from "@/lib/ayar/ozellikler";
import { toeflYukle } from "@/lib/sinav/toefl";
import { ieltsYukle } from "@/lib/sinav/ielts";
import { IeltsIstekSema, ieltsKomut, ieltsSonucAyristir } from "@/lib/sinav/ieltsGeriBildirim";
import { akademikYukle } from "@/lib/sinav/ieltsAcademic";
import { AkademikIstekSema, akademikKomut } from "@/lib/sinav/ieltsAcademicGeriBildirim";
import {
  claudeIstegi,
  GUNLUK_SINIR,
  IstekSema,
  komut,
  sonucAyristirAyrinti,
  type GeriBildirimCevabi,
} from "@/lib/sinav/toeflGeriBildirim";

/*
 * TOEFL Görev geri bildirimi (Anthropic Claude, @anthropic-ai/sdk). Yalnız girişli kullanıcı (oturum çerezi
 * firebase-admin ile doğrulanır). Günde 3 yazma + 3 konuşma; sayaç `users/{uid}/sinav/toeflSayac` belgesinde,
 * yalnız sunucu yazar (istemci kuralı bu belgeyi açmaz). Anahtar yalnız Vercel ortam değişkeninde
 * (ANTHROPIC_API_KEY); depoda, kayıtta ve istemcide yok. Modele ad, e-posta, uid gitmez; metindeki e-posta,
 * telefon ve bağlantılar maskelenir; metin saklanmaz ve kayda yazılmaz. Harcama sınırı, kredi bitmesi ya da
 * başka bir hata olursa öğrenci sakin bir "şu an alınamıyor" görür (neden "yok") ve hakkı geri verilir.
 *
 * IELTS Bahçesi de bu uç noktayı kullanır (gövdede `sinav: "ielts"`, anahtar `ieltsGeriBildirim`): aynı model,
 * aynı anahtar ve TOEFL'la ORTAK günlük sınır (sayaç aynı belge, sınav ayrımı yok); istem ve şema IELTS'e göre.
 * IELTS Academic (`tur: "academic"`, bayrak `ieltsAcademic`) de aynı sınır ve şemayla; görev ve grafik verisi
 * sunucuda `ielts-academic-dosyalar.json`'dan alınır.
 */

const ZAMAN_ASIMI_MS = 20000;

const cevap = (c: GeriBildirimCevabi, status = 200) => Response.json(c, { status });

export async function POST(istek: Request): Promise<Response> {
  const kaynak = istek.headers.get("origin");
  if (kaynak && new URL(kaynak).host !== new URL(istek.url).host)
    return cevap({ tamam: false, neden: "gecersiz" }, 403);
  const kullanici = await oturumKullanicisi();
  if (!kullanici) return cevap({ tamam: false, neden: "giris" }, 401);
  const metin = await istek.text();
  if (metin.length > 4000) return cevap({ tamam: false, neden: "gecersiz" }, 400);
  let govde: unknown;
  try {
    govde = JSON.parse(metin);
  } catch {
    return cevap({ tamam: false, neden: "gecersiz" }, 400);
  }
  const ielts = (govde as { sinav?: unknown } | null)?.sinav === "ielts";
  if (!ozellikAcik(ielts ? "ieltsGeriBildirim" : "toeflGeriBildirim"))
    return cevap({ tamam: false, neden: "yok" }, 404);
  let hazir: { gorev: "yaz" | "konus"; k: { sistem: string; kullanici: string }; ayristir: (m: string) => unknown };
  const akademik = ielts && (govde as { tur?: unknown }).tur === "academic";
  if (akademik) {
    if (!ozellikAcik("ieltsAcademic")) return cevap({ tamam: false, neden: "yok" }, 404);
    const a = AkademikIstekSema.safeParse(govde);
    if (!a.success) return cevap({ tamam: false, neden: "gecersiz" }, 400);
    const dosya = (await akademikYukle().catch(() => null))?.dosyalar[a.data.dosya - 1];
    if (!dosya) return cevap({ tamam: false, neden: "gecersiz" }, 400);
    hazir = {
      gorev: a.data.gorev,
      k: akademikKomut(dosya, a.data),
      ayristir: (m) => ieltsSonucAyristir(m, a.data.gorev === "konus"),
    };
  } else if (ielts) {
    const a = IeltsIstekSema.safeParse(govde);
    if (!a.success) return cevap({ tamam: false, neden: "gecersiz" }, 400);
    const sahne = (await ieltsYukle().catch(() => null))?.sahneler[a.data.sahne - 1];
    if (!sahne) return cevap({ tamam: false, neden: "gecersiz" }, 400);
    hazir = {
      gorev: a.data.gorev,
      k: ieltsKomut(sahne, a.data),
      ayristir: (m) => ieltsSonucAyristir(m, a.data.gorev === "konus"),
    };
  } else {
    const a = IstekSema.safeParse(govde);
    if (!a.success) return cevap({ tamam: false, neden: "gecersiz" }, 400);
    const parca = (await toeflYukle().catch(() => null))?.parcalar[a.data.parca - 1];
    if (!parca) return cevap({ tamam: false, neden: "gecersiz" }, 400);
    hazir = {
      gorev: a.data.gorev,
      k: komut(parca, a.data),
      ayristir: (m) => sonucAyristirAyrinti(m, a.data.gorev === "konus"),
    };
  }
  const g = { gorev: hazir.gorev };
  const db = adminDb();
  if (!process.env.ANTHROPIC_API_KEY || !db) return cevap({ tamam: false, neden: "yok" });

  // Günlük sınır: önce hak ayrılır (yarış durumunda da 3'ü geçmez); model başarısız olursa geri verilir.
  const sayac = db.collection("users").doc(kullanici.uid).collection("sinav").doc("toeflSayac");
  const gun = trGunu(new Date());
  const ayrildi = await db
    .runTransaction(async (t) => {
      const a = await t.get(sayac);
      const d = a.exists ? (a.data() as { g?: string; yaz?: number; konus?: number }) : {};
      const bugun = d.g === gun ? d : { g: gun, yaz: 0, konus: 0 };
      const n = bugun[g.gorev] ?? 0;
      if (n >= GUNLUK_SINIR) return false;
      t.set(sayac, { ...bugun, g: gun, [g.gorev]: n + 1 });
      return true;
    })
    .catch(() => null);
  if (ayrildi === false) return cevap({ tamam: false, neden: "limit" });
  if (ayrildi === null) return cevap({ tamam: false, neden: "yok" });

  const geriVer = () =>
    db
      .runTransaction(async (t) => {
        const a = await t.get(sayac);
        const d = a.data() as { g?: string; yaz?: number; konus?: number } | undefined;
        if (d?.g === gun && (d[g.gorev] ?? 0) > 0) t.set(sayac, { ...d, [g.gorev]: (d[g.gorev] ?? 1) - 1 });
      })
      .catch(() => {});

  try {
    const istemci = new Anthropic({ timeout: ZAMAN_ASIMI_MS, maxRetries: 1 });
    const r = await istemci.messages.create(claudeIstegi(hazir.k));
    if (r.stop_reason === "refusal") {
      console.error("toefl geri bildirim: refusal");
      await geriVer();
      return cevap({ tamam: false, neden: "yok" });
    }
    const metinCevap = r.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    const a = hazir.ayristir(metinCevap) as { sonuc: unknown; neden?: string };
    const sonuc = a.sonuc;
    if (!sonuc) {
      // Yalnız alan adları ve bitiş nedeni kayda yazılır (öğrenci metni ya da model cevabı yazılmaz).
      console.error("geri bildirim: şemaya uymayan cevap", ielts ? "ielts" : "toefl", a.neden ?? "", r.stop_reason);
      await geriVer();
      return cevap({ tamam: false, neden: "yok" });
    }
    return Response.json({ tamam: true, sonuc });
  } catch (e) {
    // 401 (anahtar), 402/400 (kredi ya da harcama sınırı), 429 (hız sınırı), 5xx: kayda yalnız tür ve durum kodu.
    console.error("toefl geri bildirim:", (e as Error).name, e instanceof Anthropic.APIError ? e.status : "");
    await geriVer();
    return cevap({ tamam: false, neden: "yok" });
  }
}

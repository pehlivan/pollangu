import Anthropic from "@anthropic-ai/sdk";
import { adminDb } from "@/lib/firebase/admin";
import { oturumKullanicisi } from "@/lib/oturum/sunucu";
import { trGunu } from "@/lib/olcum/olcum";
import { ozellikAcik } from "@/lib/ayar/ozellikler";
import { toeflYukle } from "@/lib/sinav/toefl";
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
 */

const ZAMAN_ASIMI_MS = 20000;

const cevap = (c: GeriBildirimCevabi, status = 200) => Response.json(c, { status });

export async function POST(istek: Request): Promise<Response> {
  if (!ozellikAcik("toeflGeriBildirim")) return cevap({ tamam: false, neden: "yok" }, 404);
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
  const ayrik = IstekSema.safeParse(govde);
  if (!ayrik.success) return cevap({ tamam: false, neden: "gecersiz" }, 400);
  const g = ayrik.data;
  const v = await toeflYukle().catch(() => null);
  const parca = v?.parcalar[g.parca - 1];
  if (!parca) return cevap({ tamam: false, neden: "gecersiz" }, 400);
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
    const r = await istemci.messages.create(claudeIstegi(komut(parca, g)));
    if (r.stop_reason === "refusal") {
      console.error("toefl geri bildirim: refusal");
      await geriVer();
      return cevap({ tamam: false, neden: "yok" });
    }
    const metinCevap = r.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    const a = sonucAyristirAyrinti(metinCevap, g.gorev === "konus");
    const sonuc = a.sonuc;
    if (!sonuc) {
      // Yalnız alan adları ve bitiş nedeni kayda yazılır (öğrenci metni ya da model cevabı yazılmaz).
      console.error("toefl geri bildirim: şemaya uymayan cevap", a.sonuc === null ? a.neden : "", r.stop_reason);
      await geriVer();
      return cevap({ tamam: false, neden: "yok" });
    }
    return cevap({ tamam: true, sonuc });
  } catch (e) {
    // 401 (anahtar), 402/400 (kredi ya da harcama sınırı), 429 (hız sınırı), 5xx: kayda yalnız tür ve durum kodu.
    console.error("toefl geri bildirim:", (e as Error).name, e instanceof Anthropic.APIError ? e.status : "");
    await geriVer();
    return cevap({ tamam: false, neden: "yok" });
  }
}

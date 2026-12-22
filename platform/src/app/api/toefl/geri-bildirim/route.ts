import { adminDb } from "@/lib/firebase/admin";
import { oturumKullanicisi } from "@/lib/oturum/sunucu";
import { trGunu } from "@/lib/olcum/olcum";
import { ozellikAcik } from "@/lib/ayar/ozellikler";
import { toeflYukle } from "@/lib/sinav/toefl";
import {
  GUNLUK_SINIR,
  IstekSema,
  komut,
  MODEL,
  sonucAyristirAyrinti,
  type GeriBildirimCevabi,
} from "@/lib/sinav/toeflGeriBildirim";

/*
 * TOEFL Görev geri bildirimi (Vercel AI Gateway, OpenAI uyumlu uç; paket yok). Yalnız girişli kullanıcı
 * (oturum çerezi firebase-admin ile doğrulanır). Günde 3 yazma + 3 konuşma; sayaç `users/{uid}/sinav/toeflSayac`
 * belgesinde, yalnız sunucu yazar (istemci kuralı bu belgeyi açmaz). Kimlik doğrulama OIDC ile: Vercel'de
 * `x-vercel-oidc-token` başlığı, yerelde VERCEL_OIDC_TOKEN; depoda anahtar yok. Modele ad, e-posta, uid
 * gitmez; metin saklanmaz ve kayda yazılmaz.
 */

const UC = "https://ai-gateway.vercel.sh/v1/chat/completions";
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
  const belirtec = istek.headers.get("x-vercel-oidc-token") ?? process.env.VERCEL_OIDC_TOKEN;
  const db = adminDb();
  if (!belirtec || !db) return cevap({ tamam: false, neden: "yok" });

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

  const { sistem, kullanici: mesaj } = komut(parca, g);
  try {
    const r = await fetch(UC, {
      method: "POST",
      headers: { authorization: `Bearer ${belirtec}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: sistem },
          { role: "user", content: mesaj },
        ],
        temperature: 0.3,
        max_tokens: 1500,
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(ZAMAN_ASIMI_MS),
    });
    if (!r.ok) {
      // 401/402/403 (Gateway kapalı ya da kredi yok), 429 (sınır): ayrıntı kayda yalnız durum koduyla.
      console.error("toefl geri bildirim: gateway", r.status);
      await geriVer();
      return cevap({ tamam: false, neden: "yok" });
    }
    const veri = (await r.json()) as { choices?: { message?: { content?: string }; finish_reason?: string }[] };
    const secim = veri.choices?.[0];
    const a = sonucAyristirAyrinti(secim?.message?.content ?? "", g.gorev === "konus");
    const sonuc = a.sonuc;
    if (!sonuc) {
      // Yalnız alan adları ve bitiş nedeni kayda yazılır (öğrenci metni ya da model cevabı yazılmaz).
      console.error("toefl geri bildirim: şemaya uymayan cevap", a.sonuc === null ? a.neden : "", secim?.finish_reason);
      await geriVer();
      return cevap({ tamam: false, neden: "yok" });
    }
    return cevap({ tamam: true, sonuc });
  } catch (e) {
    console.error("toefl geri bildirim:", (e as Error).name);
    await geriVer();
    return cevap({ tamam: false, neden: "yok" });
  }
}

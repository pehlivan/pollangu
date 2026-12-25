import { cronYetkili } from "@/lib/bildirim/bildirim";
import { bildirimleriGonder, type Tur } from "@/lib/bildirim/sunucu";
import { eskiIslemKayitlariniSil } from "@/lib/admin/sunucu/yonetim";

/** Vercel Cron uç noktası: yalnız `CRON_SECRET` taşıyan istek gönderim yapar. */
export function bildirimCronu(tur: Tur) {
  return async function GET(istek: Request) {
    if (!cronYetkili(istek.headers.get("authorization"), process.env.CRON_SECRET)) {
      return new Response("Yetkisiz", { status: 401 });
    }
    if (tur === "sabah") {
      // Saklama süresi (2 yıl) dolan yönetim işlem kayıtları; bildirim gönderimini etkilemez.
      try {
        const silinen = await eskiIslemKayitlariniSil();
        if (silinen) console.log("islem kaydi silindi", silinen);
      } catch (e) {
        console.error("islem kaydi silme", (e as Error).message);
      }
    }
    try {
      const sonuc = await bildirimleriGonder(tur);
      console.log("bildirim", tur, JSON.stringify(sonuc));
      return Response.json(sonuc, { headers: { "Cache-Control": "no-store" } });
    } catch (e) {
      console.error("bildirim", tur, (e as Error).message);
      return new Response("Gönderilemedi", { status: 500 });
    }
  };
}

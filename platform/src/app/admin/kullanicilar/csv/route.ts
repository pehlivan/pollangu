import { NextResponse, type NextRequest } from "next/server";
import { kullanicilarCsv } from "@/lib/admin/csv";
import { filtreCoz, filtrele, sirala } from "@/lib/admin/filtre";
import { adminDurumu } from "@/lib/admin/sunucu/yetki";
import { kullaniciVerisi } from "@/lib/admin/sunucu/veri";
import { islemKaydet } from "@/lib/admin/sunucu/yonetim";
import { bugunNo, gunTarihi } from "@/lib/admin/zaman";

/** Filtrelenmiş kullanıcıları CSV olarak indirir. Yalnızca admin; her indirme işlem kaydına yazılır (KVKK). */
export async function GET(istek: NextRequest) {
  const d = await adminDurumu();
  if (d.tur !== "admin") return new NextResponse("Yetkisiz", { status: d.tur === "giris-yok" ? 401 : 403 });
  const p = Object.fromEntries(istek.nextUrl.searchParams);
  const bugun = bugunNo();
  const veri = await kullaniciVerisi();
  const liste = sirala(filtrele(veri.kullanicilar, filtreCoz(p, bugun), bugun), p.sirala, p.yon);
  await islemKaydet(d.kullanici, "csv-indir", null, {
    satir: liste.length,
    filtre: istek.nextUrl.search.slice(0, 300),
  });
  return new NextResponse(kullanicilarCsv(liste), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pollangu-kullanicilar-${gunTarihi(bugun)}.csv"`,
      "Cache-Control": "no-store, private",
    },
  });
}

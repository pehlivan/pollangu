import { PAKETLER } from "@/lib/icerik/paketler";

/**
 * Tek seviyenin tam içeriği (çevirilerle). Derlemede statik üretilir; uygulama seviye seçilince ister.
 * Listede olmayan adresler 404 döner.
 */

const cifteAnahtar = (cift: string) => cift.replace("-", ">");

export function generateStaticParams() {
  return Object.entries(PAKETLER).flatMap(([anahtar, p]) =>
    p.seviyeler.map((_, i) => ({ cift: anahtar.replace(">", "-"), seviye: String(i) })),
  );
}

export async function GET(_: Request, { params }: RouteContext<"/icerik/[cift]/[seviye]">) {
  const { cift, seviye } = await params;
  const s = PAKETLER[cifteAnahtar(cift)]?.seviyeler[Number(seviye)];
  if (!s) return new Response("Bulunamadı", { status: 404 });
  return Response.json(s);
}

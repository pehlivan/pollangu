import { paketIskeleti } from "@/lib/icerik/ozet";
import { PAKETLER } from "@/lib/icerik/paketler";

/**
 * Tek seviyenin tam içeriği (çevirilerle) ya da `iskelet`: paketin çevirisiz iskeleti (dil değişince
 * uygulama ister). Derlemede statik üretilir; listede olmayan adresler 404 döner.
 */

const cifteAnahtar = (cift: string) => cift.replace("-", ">");

export function generateStaticParams() {
  return Object.entries(PAKETLER).flatMap(([anahtar, p]) =>
    [...p.seviyeler.map((_, i) => String(i)), "iskelet"].map((seviye) => ({ cift: anahtar.replace(">", "-"), seviye })),
  );
}

export async function GET(_: Request, { params }: RouteContext<"/icerik/[cift]/[seviye]">) {
  const { cift, seviye } = await params;
  const p = PAKETLER[cifteAnahtar(cift)];
  if (p && seviye === "iskelet") return Response.json(paketIskeleti(p));
  const s = /^\d+$/.test(seviye) ? p?.seviyeler[Number(seviye)] : undefined;
  if (!s) return new Response("Bulunamadı", { status: 404 });
  return Response.json(s);
}

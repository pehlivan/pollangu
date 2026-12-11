import { KELIME_SOZLUKLERI } from "@/lib/kelime/sozlukler";

/** Kelime Bahçem sözlüğü (kelime türü, telaffuz, anlam, çiçek → kelimeler). Derlemede statik üretilir. */
export function generateStaticParams() {
  return Object.keys(KELIME_SOZLUKLERI).map((anahtar) => ({ cift: anahtar.replace(">", "-") }));
}

export async function GET(_: Request, { params }: RouteContext<"/icerik/kelimeler/[cift]">) {
  const { cift } = await params;
  const s = KELIME_SOZLUKLERI[cift.replace("-", ">")];
  if (!s) return new Response("Bulunamadı", { status: 404 });
  return Response.json(s);
}

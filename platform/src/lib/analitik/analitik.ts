/**
 * Vercel Web Analytics'e giden sayfa görüntülemelerini süzer.
 * Kişisel veri gitmesin diye:
 * - /admin sayfaları hiç sayılmaz (adreste kullanıcı uid'si olabilir),
 * - adresin sorgu (?…) ve # kısmı atılır, yalnız yol kalır.
 * Özel olaylar şimdilik gönderilmez.
 */
export type AnalitikOlayi = { type: "pageview" | "event"; url: string };

export function analitikSuz<T extends AnalitikOlayi>(olay: T): T | null {
  if (olay.type !== "pageview") return null;
  let url: URL;
  try {
    url = new URL(olay.url);
  } catch {
    return null;
  }
  if (url.pathname === "/admin" || url.pathname.startsWith("/admin/")) return null;
  return { ...olay, url: url.origin + url.pathname };
}

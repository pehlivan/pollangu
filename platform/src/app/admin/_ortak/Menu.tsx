"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const BAGLANTILAR = [
  { href: "/admin", ad: "Genel bakış", simge: "◎" },
  { href: "/admin/kullanicilar", ad: "Kullanıcılar", simge: "👥" },
  { href: "/admin/huni", ad: "Huni", simge: "📈" },
  { href: "/admin/beceriler", ad: "Dört beceri", simge: "🎧" },
  { href: "/admin/ogrenme", ad: "Öğrenme", simge: "🌸" },
  { href: "/admin/ozellikler", ad: "Özellik kullanımı", simge: "🎯" },
  { href: "/admin/siralama", ad: "Sıralama", simge: "🏆" },
  { href: "/admin/segmentler", ad: "Segmentler", simge: "🧩" },
  { href: "/admin/kampanyalar", ad: "Kampanyalar", simge: "🎁" },
  { href: "/admin/geri-cagirma", ad: "Geri çağırma", simge: "🪃" },
  { href: "/admin/bildirimler", ad: "Bildirimler", simge: "🔔" },
  { href: "/admin/duyuru", ad: "Duyuru", simge: "📣" },
  { href: "/admin/kayit", ad: "İşlem kaydı", simge: "🗒️" },
] as const;

/** Etkin sayfayı işaretleyen menü (adres yalnızca istemcide bilinir, bu yüzden Suspense içinde). */
export function Menu() {
  return <MenuListesi yol={usePathname()} />;
}

export function MenuListesi({ yol }: { yol: string | null }) {
  return (
    <nav className="adm-nav" aria-label="Yönetim menüsü">
      {BAGLANTILAR.map((b) => {
        const aktif = yol !== null && (b.href === "/admin" ? yol === "/admin" : yol.startsWith(b.href));
        return (
          <Link key={b.href} href={b.href} aria-current={aktif ? "page" : undefined}>
            <span className="simge" aria-hidden>
              {b.simge}
            </span>
            {b.ad}
          </Link>
        );
      })}
    </nav>
  );
}

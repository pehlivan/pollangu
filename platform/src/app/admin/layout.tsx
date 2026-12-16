import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Menu, MenuListesi } from "./_ortak/Menu";
import "./admin.css";

export const metadata: Metadata = {
  title: { default: "Yönetim", template: "%s · Pollangu Yönetim" },
  robots: { index: false, follow: false },
};

/**
 * Yönetici paneli düzeni (yalnızca kabuk). Yetki burada değil, her sayfanın ve her
 * Server Action'ın içinde sunucuda doğrulanır; düzen hiçbir kullanıcı verisi taşımaz.
 */
export default function AdminDuzeni({ children }: LayoutProps<"/admin">) {
  return (
    <div className="adm">
      <aside className="adm-yan">
        <Link href="/admin" className="adm-logo">
          <Image src="/img/cicek-logo.webp" alt="" width={26} height={42} style={{ height: 34, width: "auto" }} />
          <span>
            <b>pollangu</b>
            <small>Yönetim</small>
          </span>
        </Link>
        <Suspense fallback={<MenuListesi yol={null} />}>
          <Menu />
        </Suspense>
        <div className="adm-yan-alt">
          Kullanıcılara hiçbir mesaj otomatik gönderilmez; duyuru yalnız onayınla.{" "}
          <Link href="/app">Uygulamaya dön →</Link>
        </div>
      </aside>
      <main className="adm-ana">{children}</main>
    </div>
  );
}

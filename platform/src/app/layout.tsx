import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://pollangu.com"),
  title: { default: "Pollangu — Çiçek Yöntemiyle dil öğren", template: "%s · Pollangu" },
  description:
    "Bir cümle kalıbı, sekiz yeni kullanım. Çiçek Yöntemi ile dili ezberlemeden, kullanarak öğren. Ücretsiz.",
  applicationName: "Pollangu",
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: "Pollangu",
    url: "/",
    title: "Pollangu — Çiçek Yöntemiyle dil öğren",
    description: "Bir cümle kalıbı, sekiz yeni kullanım. Dili ezberlemeden, kullanarak öğren. Ücretsiz.",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#327585" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className="h-full">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}

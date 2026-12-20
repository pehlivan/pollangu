"use client";

import { Analytics } from "@vercel/analytics/next";
import { analitikSuz } from "@/lib/analitik/analitik";

/** Vercel Web Analytics: yalnız sayfa görüntüleme, kişisel veri yok (bkz. lib/analitik). */
export default function Analitik() {
  return <Analytics beforeSend={analitikSuz} />;
}

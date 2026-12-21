"use client";

import { useEffect } from "react";
import { kaynagiKaydet } from "@/lib/olcum/istemci";

/** İlk ziyaretteki UTM değerlerini cihazda saklar (kayıt olayının kaynağı için); başka bir şey yapmaz. */
export default function KaynakKaydi() {
  useEffect(() => kaynagiKaydet(location.href), []);
  return null;
}

"use client";

import { useEffect } from "react";
import { olcumuBuCihazdaKapat } from "@/lib/olcum/istemci";

/** Yönetim paneline giriş yapılan cihaz huni sayacına katılmaz (yönetici denemeleri sayıları şişirmesin). */
export function OlcumKapat() {
  useEffect(() => olcumuBuCihazdaKapat(), []);
  return null;
}

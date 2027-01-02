"use client";

import Link from "next/link";
import { tx } from "@/lib/arayuz/dil";

/** Kayıt sayfası; giriş sonrası misafir ilerlemesi hesapla birleşir (var olan birleştirme). */
export const KAYIT_ADRESI = "/giris?devam=/app&kayit=1";

/** Girişsiz misafire ilk kazançtan sonra ikincil hesap önerisi (ilk çiçek sonu, Ormana gir sonucu). */
export function IlerlemeKaydet() {
  return (
    <div className="ilerleme-kaydet" data-testid="ilerleme-kaydet">
      <Link className="btn ghost cerceve" href={KAYIT_ADRESI}>
        {tx("İlerlemeni kaydet")}
      </Link>
      <p className="sub">{tx("İlerlemen şu an yalnız bu cihazda; hesap açarsan kaybolmaz.")}</p>
    </div>
  );
}

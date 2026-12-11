"use client";

import { useState, useTransition } from "react";
import { segmentSilEylem } from "../eylemler";

export function SegmentSil({ id }: { id: string }) {
  const [bekliyor, baslat] = useTransition();
  const [hata, setHata] = useState("");
  const [emin, setEmin] = useState(false);
  return (
    <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
      {emin ? (
        <>
          <button
            type="button"
            className="adm-dugme tehlike"
            disabled={bekliyor}
            onClick={() =>
              baslat(async () => {
                try {
                  await segmentSilEylem(id);
                } catch {
                  setHata("Silinemedi: bu segmenti kullanan kampanya olabilir.");
                }
              })
            }
          >
            {bekliyor ? "Siliniyor…" : "Evet, sil"}
          </button>
          <button type="button" className="adm-dugme ikincil" onClick={() => setEmin(false)}>
            Vazgeç
          </button>
        </>
      ) : (
        <button type="button" className="adm-dugme ikincil" onClick={() => setEmin(true)}>
          Sil
        </button>
      )}
      {hata && <span className="adm-cip pembe">{hata}</span>}
    </span>
  );
}

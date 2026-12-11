"use client";

import { useActionState } from "react";
import { segmentKaydetEylem, type Sonuc } from "../eylemler";

/** Mevcut filtreyi adlandırıp segment olarak kaydeder (sonra kampanyada hedef olarak kullanılır). */
export function SegmentKaydet({ filtre }: { filtre: string }) {
  const [durum, eylem, bekliyor] = useActionState<Sonuc, FormData>(segmentKaydetEylem, {});
  return (
    <details style={{ position: "relative" }}>
      <summary className="adm-dugme" style={{ listStyle: "none" }}>
        🧩 Segment olarak kaydet
      </summary>
      <form
        action={eylem}
        className="adm-kart"
        style={{ position: "absolute", right: 0, top: "110%", zIndex: 10, width: 300, display: "grid", gap: 8 }}
      >
        <input type="hidden" name="filtre" value={filtre} />
        {!filtre && <p className="adm-uyari">Önce en az bir filtre ya da hazır grup seç.</p>}
        <input type="text" name="ad" placeholder="Segment adı" required minLength={2} maxLength={60} />
        <input type="text" name="aciklama" placeholder="Açıklama (isteğe bağlı)" maxLength={200} />
        <button className="adm-dugme" disabled={bekliyor || !filtre}>
          {bekliyor ? "Kaydediliyor…" : "Kaydet"}
        </button>
        {durum.hata && <p className="adm-hata">{durum.hata}</p>}
        {durum.tamam && <p className="adm-cip">{durum.tamam}</p>}
      </form>
    </details>
  );
}

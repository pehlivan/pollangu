"use client";

import { useActionState, useState } from "react";
import { duyuruGonderEylem, type Sonuc } from "../eylemler";

export function DuyuruFormu({
  id,
  baslik,
  govde,
  aday,
  canli,
}: {
  id: string;
  baslik: string;
  govde: string;
  aday: number;
  canli: boolean;
}) {
  const [durum, eylem, bekliyor] = useActionState<Sonuc, FormData>(duyuruGonderEylem, {});
  const [onay, setOnay] = useState(false);
  return (
    <form action={eylem} className="adm-filtre">
      <input type="hidden" name="id" value={id} />
      <label style={{ gridColumn: "span 2" }}>
        Başlık
        <input type="text" name="baslik" required minLength={2} maxLength={60} defaultValue={baslik} />
      </label>
      <label style={{ gridColumn: "1 / -1" }}>
        Metin
        <textarea name="govde" rows={2} required minLength={2} maxLength={160} defaultValue={govde} />
      </label>
      <label style={{ gridColumn: "1 / -1", flexDirection: "row", alignItems: "center", gap: 8 }}>
        <input type="checkbox" name="onay" checked={onay} onChange={(e) => setOnay(e.target.checked)} />
        Eminim: {aday} kişiye şimdi bildirim gönderilecek (her kişiye bu duyuru için bir kez).
      </label>
      <div style={{ gridColumn: "1 / -1", display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
        <button className="adm-dugme" disabled={bekliyor || !onay || !aday || !canli}>
          {bekliyor ? "Gönderiliyor…" : "Bildirimi gönder"}
        </button>
        {!canli && <span className="adm-cip pembe">Önizlemede gönderim kapalı</span>}
        {durum.hata && <span className="adm-cip pembe">{durum.hata}</span>}
        {durum.tamam && <span className="adm-cip">{durum.tamam}</span>}
      </div>
    </form>
  );
}

export function Kopyala({ metin, etiket }: { metin: string; etiket: string }) {
  const [tamam, setTamam] = useState(false);
  return (
    <button
      type="button"
      className="adm-dugme ikincil"
      style={{ marginTop: 6 }}
      onClick={() => navigator.clipboard?.writeText(metin).then(() => setTamam(true))}
    >
      {tamam ? "Kopyalandı ✓" : etiket}
    </button>
  );
}

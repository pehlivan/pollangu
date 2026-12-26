"use client";

import { useActionState, useState } from "react";
import { geriCagirmaEpostaEylem, geriCagirmaGonderEylem, type Sonuc } from "../eylemler";

/** Geri çağırma bildirimi: metin, onay kutusu ve düğme (kanalı olan kimse yoksa ya da önizlemede kapalı). */
export function GeriCagirmaFormu({
  grup,
  grupAdi,
  baslik,
  govde,
  aday,
  canli,
}: {
  grup: string;
  grupAdi: string;
  baslik: string;
  govde: string;
  aday: number;
  canli: boolean;
}) {
  const [durum, eylem, bekliyor] = useActionState<Sonuc, FormData>(geriCagirmaGonderEylem, {});
  const [onay, setOnay] = useState(false);
  return (
    <form action={eylem} className="adm-filtre">
      <input type="hidden" name="grup" value={grup} />
      <label style={{ gridColumn: "span 2" }}>
        Başlık
        <input type="text" name="baslik" required minLength={2} maxLength={60} defaultValue={baslik} />
      </label>
      <label style={{ gridColumn: "1 / -1" }}>
        Metin
        <textarea name="govde" rows={2} required minLength={2} maxLength={160} defaultValue={govde} />
      </label>
      <label style={{ gridColumn: "1 / -1", flexDirection: "row", alignItems: "center", gap: 8 }}>
        <input
          type="checkbox"
          name="onay"
          checked={onay}
          disabled={!aday || !canli}
          onChange={(e) => setOnay(e.target.checked)}
        />
        Eminim: &quot;{grupAdi}&quot; grubunda {aday} kişiye şimdi bildirim gönderilecek (bugün akşam hatırlatması almış
        olanlar gönderimde atlanır).
      </label>
      <div style={{ gridColumn: "1 / -1", display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
        <button className="adm-dugme" disabled={bekliyor || !onay || !aday || !canli}>
          {bekliyor ? "Gönderiliyor…" : "Bildirimi gönder"}
        </button>
        {!aday && <span className="adm-cip">Bu grupta bildirimle ulaşılabilecek kimse yok</span>}
        {!canli && <span className="adm-cip pembe">Önizlemede gönderim kapalı</span>}
        {durum.hata && <span className="adm-cip pembe">{durum.hata}</span>}
        {durum.tamam && <span className="adm-cip">{durum.tamam}</span>}
      </div>
    </form>
  );
}

/** E-postayı kendi adresinden gönderdikten sonra: alıcıların gönderim günü kaydedilir. */
export function EpostaGonderildiFormu({ grup, alici, canli }: { grup: string; alici: number; canli: boolean }) {
  const [durum, eylem, bekliyor] = useActionState<Sonuc, FormData>(geriCagirmaEpostaEylem, {});
  const [onay, setOnay] = useState(false);
  return (
    <form action={eylem} className="adm-filtre" style={{ marginTop: 12 }}>
      <input type="hidden" name="grup" value={grup} />
      <label style={{ gridColumn: "1 / -1", flexDirection: "row", alignItems: "center", gap: 8 }}>
        <input
          type="checkbox"
          name="onay"
          checked={onay}
          disabled={!canli}
          onChange={(e) => setOnay(e.target.checked)}
        />
        E-postayı bu {alici} adrese BCC ile gönderdim.
      </label>
      <div style={{ gridColumn: "1 / -1", display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
        <button className="adm-dugme ikincil" disabled={bekliyor || !onay || !canli}>
          {bekliyor ? "Kaydediliyor…" : "Gönderdim"}
        </button>
        {durum.hata && <span className="adm-cip pembe">{durum.hata}</span>}
        {durum.tamam && <span className="adm-cip">{durum.tamam}</span>}
      </div>
    </form>
  );
}

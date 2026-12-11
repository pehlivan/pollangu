"use client";

import { useActionState, useTransition } from "react";
import { etiketKaydetEylem, notEkleEylem, notSilEylem, type Sonuc } from "../../eylemler";

export function NotFormu({ uid }: { uid: string }) {
  const [durum, eylem, bekliyor] = useActionState<Sonuc, FormData>(notEkleEylem.bind(null, uid), {});
  return (
    <form action={eylem} style={{ display: "grid", gap: 8 }}>
      <textarea name="metin" rows={3} maxLength={2000} required placeholder="Bu kullanıcı hakkında not…" />
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <button className="adm-dugme" disabled={bekliyor}>
          {bekliyor ? "Ekleniyor…" : "Not ekle"}
        </button>
        {durum.hata && <span className="adm-cip pembe">{durum.hata}</span>}
        {durum.tamam && <span className="adm-cip">{durum.tamam}</span>}
      </div>
    </form>
  );
}

export function NotSil({ uid, notId }: { uid: string; notId: string }) {
  const [bekliyor, baslat] = useTransition();
  return (
    <button
      type="button"
      className="alt"
      style={{ color: "#b3264b" }}
      disabled={bekliyor}
      onClick={() => baslat(() => notSilEylem(uid, notId))}
    >
      {bekliyor ? "Siliniyor…" : "Sil"}
    </button>
  );
}

export function EtiketFormu({ uid, etiketler }: { uid: string; etiketler: string[] }) {
  const [durum, eylem, bekliyor] = useActionState<Sonuc, FormData>(etiketKaydetEylem.bind(null, uid), {});
  return (
    <form action={eylem} style={{ display: "grid", gap: 8 }}>
      <input
        type="text"
        name="etiketler"
        defaultValue={etiketler.join(", ")}
        placeholder="ör. VIP, öğretmen, geri bildirim"
      />
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <button className="adm-dugme" disabled={bekliyor}>
          {bekliyor ? "Kaydediliyor…" : "Etiketleri kaydet"}
        </button>
        {durum.hata && <span className="adm-cip pembe">{durum.hata}</span>}
        {durum.tamam && <span className="adm-cip">{durum.tamam}</span>}
      </div>
    </form>
  );
}

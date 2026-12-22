"use client";

import { useEffect, useState } from "react";
import { oneriGosterilsinMi } from "@/lib/bildirim/bildirim";
import { bildirimAc, bildirimAcikMi, bildirimDestegi, izinDurumu, oneriErtele, oneriRedOku } from "./bildirim";

/**
 * "Bugün" sekmesinde, ilk çiçek açıldıktan sonra: "Akşam hatırlatayım mı?" kartı.
 * Sayfa açılınca hiçbir izin sorulmaz; tarayıcı izni yalnız "Evet, hatırlat"a dokununca istenir.
 */
export function BildirimOnerisi({ uid, cicekActi, gun }: { uid: string | undefined; cicekActi: boolean; gun: number }) {
  const [goster, setGoster] = useState(false);
  const [durum, setDurum] = useState<"soru" | "bekle" | "tamam" | "olmadi">("soru");

  useEffect(() => {
    // Tarayıcı ve yerel kayıt yalnız istemcide okunur (sunucu çıktısıyla uyuşsun diye ilk çizimden sonra).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setGoster(
      oneriGosterilsinMi({
        girisli: !!uid,
        cicekActi,
        destek: bildirimDestegi(),
        acik: !!uid && bildirimAcikMi(uid),
        izin: izinDurumu(),
        red: oneriRedOku(),
        gun,
      }),
    );
  }, [uid, cicekActi, gun]);

  if (!goster || !uid) return null;

  const evet = async () => {
    setDurum("bekle");
    const s = await bildirimAc(uid);
    setDurum(s === "acik" ? "tamam" : "olmadi");
  };
  const simdiDegil = () => {
    oneriErtele(gun);
    setGoster(false);
  };

  return (
    <section className="bg-soz bg-bildirim-oneri" data-testid="bildirim-onerisi" aria-label="Bildirim önerisi">
      <div className="bg-soz-ust">
        <span className="bg-soz-ikon" aria-hidden>
          🔔
        </span>
        <div>
          <small>HATIRLATMA</small>
          {durum === "tamam" ? (
            <b>Tamam! Çalışmadığın akşamlar 19 sularında hatırlatacağım. 🌙</b>
          ) : durum === "olmadi" ? (
            <b>Bildirim açılamadı. İstersen Profil → Bildirimler&apos;den tekrar dene.</b>
          ) : (
            <b>Serin bozulmasın: çalışmadığın akşamlar hatırlatayım mı?</b>
          )}
        </div>
      </div>
      {(durum === "soru" || durum === "bekle") && (
        <div className="bg-bildirim-dugmeler">
          <button className="btn sm" onClick={evet} disabled={durum === "bekle"} data-testid="bildirim-oneri-evet">
            {durum === "bekle" ? "Bekleniyor…" : "Evet, hatırlat"}
          </button>
          <button className="btn sm ghost" onClick={simdiDegil} disabled={durum === "bekle"}>
            Şimdi değil
          </button>
        </div>
      )}
      {(durum === "soru" || durum === "bekle") && (
        <p className="bg-soz-not">Tarayıcın izin isteyecek. İstediğin zaman Profil&apos;den kapatabilirsin.</p>
      )}
    </section>
  );
}

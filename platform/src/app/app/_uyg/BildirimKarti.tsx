"use client";

import { useEffect, useState } from "react";
import { bildirimAc, bildirimAcikMi, bildirimDestegi, bildirimKapat, izinReddedildiMi, type Destek } from "./bildirim";
import { denemeBildirimi } from "./bildirimEylem";

/**
 * Profildeki "Bildirimler" anahtarı (yalnız giriş yapmış kullanıcıya görünür).
 * İzin yalnız anahtara dokununca istenir; sayfa açılınca hiçbir şey sorulmaz.
 */
export function BildirimKarti({ uid }: { uid: string }) {
  const [destek, setDestek] = useState<Destek | null>(null);
  const [acik, setAcik] = useState(false);
  const [mesgul, setMesgul] = useState(false);
  const [not, setNot] = useState("");

  useEffect(() => {
    // Tarayıcı bilgisi yalnız istemcide okunur (sunucu çıktısıyla uyuşsun diye ilk çizimden sonra).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDestek(bildirimDestegi());
    setAcik(bildirimAcikMi(uid));
  }, [uid]);

  const degistir = async () => {
    if (mesgul || destek !== "var") return;
    setMesgul(true);
    setNot("");
    if (acik) {
      await bildirimKapat(uid);
      setAcik(false);
    } else {
      const s = await bildirimAc(uid);
      setAcik(s === "acik");
      if (s === "reddedildi")
        setNot(
          izinReddedildiMi()
            ? "Bildirim izni kapalı. Tarayıcının site ayarlarından Pollangu'ya bildirim izni verip tekrar dene."
            : "İzin verilmedi. İstediğinde tekrar açabilirsin.",
        );
      else if (s === "desteklenmiyor") setNot("Bu tarayıcı bildirimleri desteklemiyor.");
      else if (s === "hata") setNot("Bildirimler açılamadı. Biraz sonra tekrar dene.");
    }
    setMesgul(false);
  };

  const deneme = async () => {
    setNot("Gönderiliyor…");
    const n = await denemeBildirimi();
    setNot(n ? "Deneme bildirimi gönderildi." : "Gönderilemedi. Bildirimleri kapatıp yeniden açmayı dene.");
  };

  return (
    <div className="kb-profil bildirim-kart" data-testid="bildirim-karti">
      <span className="kb-profil-ikon" aria-hidden>
        🔔
      </span>
      <span>
        <small>NOTIFICATIONS</small>
        <b>Bildirimler</b>
        <span className="bildirim-acikla">
          {destek === "ios-ana-ekran"
            ? "iPhone'da bildirim için önce Paylaş → Ana Ekrana Ekle'ye dokun, sonra Pollangu'yu ana ekrandan açıp buradan bildirimleri aç."
            : destek === "yok"
              ? "Bu tarayıcı bildirimleri desteklemiyor."
              : "O gün çalışmadıysan akşam 19 sularında bir hatırlatma, özel günlerde sabah bir haber."}
        </span>
        {acik && (
          <button className="bildirim-deneme" onClick={deneme}>
            Deneme bildirimi gönder
          </button>
        )}
        {not && (
          <span className="bildirim-not" role="status">
            {not}
          </span>
        )}
      </span>
      <button
        role="switch"
        aria-checked={acik}
        aria-label="Bildirimler"
        className="bildirim-anahtar"
        disabled={destek !== "var" || mesgul}
        onClick={degistir}
        data-testid="bildirim-anahtari"
      >
        <i aria-hidden />
      </button>
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { signOut } from "firebase/auth";
import { firebaseAuth } from "@/lib/firebase/istemci";
import {
  SILME_HATALARI,
  SILME_ONAYI,
  silinecekYerelAnahtarlar,
  silmeOnayiGecerli,
  type SilmeSonucu,
} from "@/lib/hesap/silme";
import { yerelGiris } from "@/lib/yerel/yerel";
import { hesabiSil } from "./eylemler";

/** Bu cihazdaki Pollangu verisini (ilerleme, tercihler) siler. */
function yereliTemizle() {
  try {
    for (const a of silinecekYerelAnahtarlar(Object.keys(localStorage))) localStorage.removeItem(a);
    for (const a of silinecekYerelAnahtarlar(Object.keys(sessionStorage))) sessionStorage.removeItem(a);
  } catch {
    /* depolama kapalı */
  }
}

/**
 * Hesabı kalıcı olarak silme: önce açıklama ve onay kutusu, sonra silme. Uygulamada (Profil) ve
 * /hesap-sil sayfasında aynı bileşen kullanılır. Başarıda sayfa baştan yüklenir (bellekteki
 * ilerleme yeniden yazılmasın) ve "silindi" mesajı gösterilir.
 */
export function HesapSilFormu({
  hazirla,
  dugmeSinifi,
}: {
  /** Silmeden önce (ör. uygulamada bulut eşitlemesini ve bildirim aboneliğini kapatmak). */
  hazirla?: () => Promise<void>;
  dugmeSinifi?: string;
}) {
  const [acik, setAcik] = useState(false);
  const [onay, setOnay] = useState("");
  const [hata, setHata] = useState<string | null>(null);
  const [bekliyor, basla] = useTransition();

  if (!acik)
    return (
      <button
        type="button"
        className={dugmeSinifi ?? "font-semibold text-[#b83e68] underline"}
        onClick={() => setAcik(true)}
        data-testid="hesap-sil-ac"
      >
        Hesabımı sil
      </button>
    );

  function sil() {
    setHata(null);
    if (!silmeOnayiGecerli(onay)) return setHata(SILME_HATALARI.onay);
    basla(async () => {
      await hazirla?.().catch(() => {});
      // Önce bu cihazın Firebase oturumu kapanır: silmeden sonra bekleyen bir yazma belgeyi geri açmasın.
      await signOut(firebaseAuth()).catch(() => {});
      const sonuc = await hesabiSil(onay).catch((): SilmeSonucu | null => null);
      if (!sonuc) return setHata(SILME_HATALARI["sunucu-ulasilamadi"]);
      if (!sonuc.tamam) return setHata(SILME_HATALARI[sonuc.hata]);
      yereliTemizle();
      await yerelGiris()
        ?.signOut?.()
        .catch(() => {});
      // Tam yükleme bilerek: bellekteki ilerleme ve eşitleme baştan kurulsun, silinen veri geri yazılmasın.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/hesap-sil?silindi=1");
    });
  }

  return (
    <div
      className="flex flex-col gap-3 rounded-2xl border-2 border-[#eb668e]/50 bg-[#fff5f7] p-4 text-left text-[#5a2333]"
      data-testid="hesap-sil-formu"
    >
      <b className="text-base">Hesabını kalıcı olarak sil</b>
      <p className="text-sm">
        Hesabın, ilerlemen (XP, seri, çiçekler, Kelime Bahçem, rozetler, istatistikler), lig ayarların ve bildirim
        kaydın hemen silinir. Bu işlem geri alınamaz. Ligdeki adın en geç birkaç dakika içinde listeden kalkar.
      </p>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Onaylamak için kutuya {SILME_ONAYI} yaz
        <input
          className="rounded-xl border-2 border-[#eb668e]/40 bg-white px-3 py-2 font-normal text-slate-800 outline-none focus:border-[#eb668e]"
          value={onay}
          onChange={(e) => setOnay(e.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          data-testid="hesap-sil-onay"
        />
      </label>
      {hata && (
        <p role="alert" className="text-sm font-semibold text-[#b83e68]">
          {hata}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={bekliyor}
          onClick={sil}
          className="rounded-full bg-[#b83e68] px-5 py-2 font-semibold text-white disabled:opacity-60"
          data-testid="hesap-sil-onayla"
        >
          {bekliyor ? "Siliniyor…" : "Hesabımı kalıcı olarak sil"}
        </button>
        <button
          type="button"
          disabled={bekliyor}
          onClick={() => {
            setAcik(false);
            setOnay("");
            setHata(null);
          }}
          className="rounded-full border-2 border-[#173f4a]/30 px-5 py-2 font-semibold text-[#173f4a]"
        >
          Vazgeç
        </button>
      </div>
    </div>
  );
}

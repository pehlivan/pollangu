"use client";

import { tx } from "@/lib/arayuz/dil";
import { EPOSTA_IZNI, IZIN_KOLEKSIYONU, izinCoz, izinYazimi } from "@/lib/eposta/izin";
import { istemciBelirteci } from "@/app/giris/eylemler";
import { useEffect, useState } from "react";

/** Firebase'i yükler, (gerekirse) bu hesapla oturum açar ve onay belgesini verir. */
async function belge(uid: string) {
  const [fs, { signInWithCustomToken }, { firebaseAuth, firebaseDb }] = await Promise.all([
    import("firebase/firestore"),
    import("firebase/auth"),
    import("@/lib/firebase/istemci"),
  ]);
  const auth = firebaseAuth();
  await auth.authStateReady();
  if (auth.currentUser?.uid !== uid) {
    const b = await istemciBelirteci();
    if (!b) throw new Error("belirtec-yok");
    await signInWithCustomToken(auth, b);
  }
  return { fs, ref: fs.doc(firebaseDb(), "users", uid, IZIN_KOLEKSIYONU, EPOSTA_IZNI) };
}

/**
 * Profildeki "Yenilik ve kampanya e-postaları" onay kutusu (yalnız girişliye). Varsayılan kapalı; onay ve
 * geri alma zamanı sunucu zamanıyla kaydedilir. Hesapla ilgili zorunlu e-postalar bundan etkilenmez.
 */
export function EpostaIzniKarti({ uid }: { uid: string }) {
  const [acik, setAcik] = useState(false);
  const [hazir, setHazir] = useState(false);
  const [mesgul, setMesgul] = useState(false);
  const [not, setNot] = useState("");

  useEffect(() => {
    let iptal = false;
    belge(uid)
      .then(({ fs, ref }) => fs.getDoc(ref))
      .then((a) => {
        if (iptal) return;
        setAcik(izinCoz(a.exists() ? a.data() : null).acik);
        setHazir(true);
      })
      .catch(() => !iptal && setHazir(true));
    return () => {
      iptal = true;
    };
  }, [uid]);

  const degistir = async () => {
    if (mesgul || !hazir) return;
    const yeni = !acik;
    setMesgul(true);
    setNot("");
    try {
      const { fs, ref } = await belge(uid);
      await fs.setDoc(ref, izinYazimi(yeni, fs.serverTimestamp()), { merge: true });
      setAcik(yeni);
      setNot(
        yeni
          ? tx("Teşekkürler! Yenilikleri e-postayla da haber vereceğiz.")
          : tx("Tamam, artık yenilik ve kampanya e-postası göndermeyeceğiz."),
      );
    } catch {
      setNot(tx("Kaydedilemedi. Biraz sonra tekrar dene."));
    }
    setMesgul(false);
  };

  return (
    <label className="kb-profil bildirim-kart eposta-izni" data-testid="eposta-izni-karti">
      <span className="kb-profil-ikon" aria-hidden>
        ✉️
      </span>
      <span>
        <small>{tx("E-MAIL")}</small>
        <b>{tx("Yenilik ve kampanya e-postaları")}</b>
        <span className="bildirim-acikla">
          {tx(
            "Yeni özellikleri ve kampanyaları ayda en fazla birkaç kez e-postayla haber verelim mi? İstediğin an buradan kapatabilirsin. Hesabınla ilgili zorunlu e-postalar bundan etkilenmez.",
          )}
        </span>
        {not && (
          <span className="bildirim-not" role="status">
            {not}
          </span>
        )}
      </span>
      <input
        type="checkbox"
        className="eposta-izni-kutu"
        checked={acik}
        disabled={!hazir || mesgul}
        onChange={degistir}
        data-testid="eposta-izni-kutusu"
      />
    </label>
  );
}

"use client";

import { tx } from "@/lib/arayuz/dil";
import {
  EPOSTA_IZNI,
  EPOSTA_IZNI_METNI,
  EPOSTA_SORUSU_ANAHTARI,
  IZIN_KOLEKSIYONU,
  epostaSorusuGosterilsinMi,
  izinCoz,
  izinYazimi,
} from "@/lib/eposta/izin";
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
 * Profildeki "Yenilik, kampanya ve hatırlatma e-postaları" onay kutusu (yalnız girişliye). Varsayılan kapalı; onay ve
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
          : tx("Tamam, artık yenilik, kampanya ve hatırlatma e-postası göndermeyeceğiz."),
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
        <b>{tx("Yenilik, kampanya ve hatırlatma e-postaları")}</b>
        <span className="bildirim-acikla">
          {tx(EPOSTA_IZNI_METNI)} {tx("Hesabınla ilgili zorunlu e-postalar bundan etkilenmez.")}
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

function soruldu(): boolean {
  try {
    return localStorage.getItem(EPOSTA_SORUSU_ANAHTARI) === "1";
  } catch {
    return true;
  }
}
function sorulduIsaretle() {
  try {
    localStorage.setItem(EPOSTA_SORUSU_ANAHTARI, "1");
  } catch {
    // depolama kapalı
  }
}

/**
 * "Bugün"de bir kez: e-posta onayı sorusu (kutu işaretsiz gelir; Google ile girenler ve eski kullanıcılar
 * dahil, hiç kararı olmayan herkese). Onay yalnız kutu işaretlenip "Kaydet"e basılınca yazılır; "Hayır,
 * teşekkürler" ret kararını yazar. İkisinden sonra bir daha sorulmaz.
 */
export function EpostaSorusu({ uid, cicekActi }: { uid: string | undefined; cicekActi: boolean }) {
  const [goster, setGoster] = useState(false);
  const [isaret, setIsaret] = useState(false);
  const [durum, setDurum] = useState<"soru" | "bekle" | "tamam" | "olmadi">("soru");

  useEffect(() => {
    if (!uid || !cicekActi || soruldu()) return;
    let iptal = false;
    belge(uid)
      .then(({ fs, ref }) => fs.getDoc(ref))
      .then((a) => {
        if (iptal) return;
        const karar = izinCoz(a.exists() ? a.data() : null);
        setGoster(epostaSorusuGosterilsinMi({ girisli: true, cicekActi, soruldu: soruldu(), karar }));
      })
      .catch(() => {});
    return () => {
      iptal = true;
    };
  }, [uid, cicekActi]);

  if (!goster || !uid) return null;

  // Kaydet yalnız kutu işaretliyken çalışır (onay); "Hayır, teşekkürler" ret kararını yazar (o: false, g),
  // böylece başka cihazda da yeniden sorulmaz. Yazılamazsa da bu cihazda bir daha sorulmaz.
  const karar = async (onay: boolean) => {
    sorulduIsaretle();
    setDurum("bekle");
    try {
      const { fs, ref } = await belge(uid);
      await fs.setDoc(ref, izinYazimi(onay, fs.serverTimestamp()), { merge: true });
      if (onay) setDurum("tamam");
      else setGoster(false);
    } catch {
      if (onay) setDurum("olmadi");
      else setGoster(false);
    }
  };

  return (
    <section className="bg-soz bg-eposta-sorusu" data-testid="eposta-sorusu" aria-label={tx("E-posta onayı")}>
      <div className="bg-soz-ust">
        <span className="bg-soz-ikon" aria-hidden>
          ✉️
        </span>
        <div>
          <small>{tx("E-MAIL")}</small>
          {durum === "tamam" ? (
            <b>{tx("Teşekkürler! Yenilikleri e-postayla da haber vereceğiz.")}</b>
          ) : durum === "olmadi" ? (
            <b>{tx("Kaydedilemedi. İstersen Profil'den tekrar dene.")}</b>
          ) : (
            <b>{tx("Yenilikleri e-postayla da haber verelim mi?")}</b>
          )}
        </div>
      </div>
      {(durum === "soru" || durum === "bekle") && (
        <>
          <label className="bg-eposta-secim">
            <input
              type="checkbox"
              className="eposta-izni-kutu"
              checked={isaret}
              onChange={(e) => setIsaret(e.target.checked)}
              data-testid="eposta-sorusu-kutu"
            />
            <span>{tx(EPOSTA_IZNI_METNI)}</span>
          </label>
          <div className="bg-bildirim-dugmeler">
            <button
              className="btn sm"
              onClick={() => karar(true)}
              disabled={durum === "bekle" || !isaret}
              data-testid="eposta-sorusu-kaydet"
            >
              {durum === "bekle" ? tx("Bekleniyor…") : tx("Kaydet")}
            </button>
            <button
              className="btn sm ghost"
              onClick={() => karar(false)}
              disabled={durum === "bekle"}
              data-testid="eposta-sorusu-hayir"
            >
              {tx("Hayır, teşekkürler")}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

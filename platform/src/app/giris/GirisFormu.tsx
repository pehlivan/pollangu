"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type UserCredential,
} from "firebase/auth";
import { firebaseAuth } from "@/lib/firebase/istemci";
import { epostaKontrol, sifreKontrol } from "@/lib/dogrulama/dogrulama";
import { oturumAc, oturumKapat } from "./eylemler";

const HATALAR: Record<string, string> = {
  "auth/invalid-credential": "E-posta ya da şifre hatalı.",
  "auth/invalid-email": "Geçerli bir e-posta yaz.",
  "auth/email-already-in-use": "Bu e-postayla zaten bir hesap var. Giriş yapmayı dene.",
  "auth/weak-password": "Şifre çok zayıf. En az 8 karakter, harf ve rakam kullan.",
  "auth/password-does-not-meet-requirements": "Şifre çok zayıf. En az 8 karakter, harf ve rakam kullan.",
  "auth/missing-password": "Şifreni yaz.",
  "auth/user-disabled": "Bu hesap kapatılmış.",
  "eposta-dogrulanmadi": "E-postan henüz doğrulanmadı. Gelen kutundaki bağlantıya tıkla, sonra tekrar giriş yap.",
  "auth/too-many-requests": "Çok fazla deneme oldu. Biraz sonra tekrar dene.",
  "auth/popup-blocked": "Tarayıcı açılır pencereyi engelledi. İzin verip tekrar dene.",
  "auth/network-request-failed": "Bağlantı sorunu. İnternetini kontrol et.",
  "sunucu-hazir-degil": "Hesap girişi henüz açılmadı. Şimdilik misafir olarak devam edebilirsin.",
};
const hataMetni = (kod: string) => HATALAR[kod] ?? "Giriş yapılamadı. Tekrar dene.";

/** Doğrulama bağlantısı tıklanınca kullanıcı giriş sayfasına döner. */
const dogrulamaAyari = () => ({ url: `${window.location.origin}/giris` });

export function GirisFormu({ devam }: { devam: string }) {
  const router = useRouter();
  const [kip, setKip] = useState<"giris" | "kayit">("giris");
  const [eposta, setEposta] = useState("");
  const [sifre, setSifre] = useState("");
  const [sifre2, setSifre2] = useState("");
  const [hata, setHata] = useState<string | null>(null);
  const [oneri, setOneri] = useState<string | null>(null);
  const [bilgi, setBilgi] = useState<string | null>(null);
  const [dogrulanmadi, setDogrulanmadi] = useState(false);
  const [bekliyor, basla] = useTransition();

  // Auth'u sayfa açılırken hazırla: tıklamada ilk kez kurulursa signInWithPopup pencereyi
  // bir await'ten sonra açar ve tarayıcı bunu kullanıcı tıklaması saymayıp engeller.
  useEffect(() => {
    firebaseAuth().languageCode = "tr"; // doğrulama ve şifre e-postaları Türkçe gitsin
  }, []);

  function temizle() {
    setHata(null);
    setOneri(null);
    setBilgi(null);
    setDogrulanmadi(false);
  }

  function calistir(giris: () => Promise<UserCredential>) {
    temizle();
    basla(async () => {
      try {
        const { user } = await giris();
        // Şifreyle açılan hesap, e-postası doğrulanmadan oturum açamaz (sunucu da ayrıca reddeder).
        if (user.providerData.some((p) => p.providerId === "password") && !user.emailVerified) {
          await signOut(firebaseAuth());
          setHata(hataMetni("eposta-dogrulanmadi"));
          setDogrulanmadi(true);
          return;
        }
        const sonuc = await oturumAc(await user.getIdToken());
        if (!sonuc.tamam) {
          await signOut(firebaseAuth());
          setHata(hataMetni(sonuc.hata));
          setDogrulanmadi(sonuc.hata === "eposta-dogrulanmadi");
          return;
        }
        router.replace(devam);
        router.refresh();
      } catch (e) {
        const kod = (e as FirebaseError).code;
        if (kod === "auth/popup-closed-by-user" || kod === "auth/cancelled-popup-request") return;
        setHata(hataMetni(kod));
      }
    });
  }

  /** Yeni hesap: kuralları denetle, hesabı aç, doğrulama e-postası gönder, oturumu kapat. */
  function kayitOl() {
    temizle();
    const e = epostaKontrol(eposta);
    if (!e.tamam) {
      setHata(e.hata);
      setOneri(e.oneri ?? null);
      return;
    }
    const sh = sifreKontrol(sifre, e.eposta);
    if (sh) return setHata(sh);
    if (sifre !== sifre2) return setHata("Şifreler aynı değil.");
    basla(async () => {
      try {
        const { user } = await createUserWithEmailAndPassword(auth(), e.eposta, sifre);
        await sendEmailVerification(user, dogrulamaAyari());
        await signOut(auth());
        setKip("giris");
        setSifre2("");
        setBilgi(
          `${e.eposta} adresine bir doğrulama bağlantısı gönderdik. Bağlantıya tıkladıktan sonra buradan giriş yap. Gelmezse gereksiz (spam) klasörüne bak.`,
        );
      } catch (err) {
        setHata(hataMetni((err as FirebaseError).code));
      }
    });
  }

  function girisYap() {
    temizle();
    const e = epostaKontrol(eposta);
    // Girişte yalnızca biçim denetlenir; yazım önerisi yalnızca kayıtta zorunlu.
    if (!e.tamam && !e.oneri) return setHata(e.hata);
    if (!sifre) return setHata(hataMetni("auth/missing-password"));
    calistir(() => signInWithEmailAndPassword(auth(), eposta.trim(), sifre));
  }

  function dogrulamayiTekrarGonder() {
    temizle();
    basla(async () => {
      try {
        const { user } = await signInWithEmailAndPassword(auth(), eposta.trim(), sifre);
        if (!user.emailVerified) await sendEmailVerification(user, dogrulamaAyari());
        await signOut(auth());
        setBilgi(
          user.emailVerified
            ? "E-postan zaten doğrulanmış. Giriş yapabilirsin."
            : `Doğrulama bağlantısını ${user.email} adresine yeniden gönderdik.`,
        );
      } catch (err) {
        setHata(hataMetni((err as FirebaseError).code));
      }
    });
  }

  function sifreSifirla() {
    temizle();
    const e = epostaKontrol(eposta);
    if (!e.tamam && !e.oneri) return setHata("Şifre sıfırlama için önce e-posta adresini yaz.");
    basla(async () => {
      try {
        await sendPasswordResetEmail(auth(), eposta.trim(), dogrulamaAyari());
      } catch (err) {
        const kod = (err as FirebaseError).code;
        if (kod !== "auth/user-not-found") return setHata(hataMetni(kod));
      }
      // Hesap olup olmadığını belli etmemek için her durumda aynı mesaj.
      setBilgi("Bu adresle bir hesap varsa şifre sıfırlama bağlantısı gönderildi.");
    });
  }

  const auth = () => firebaseAuth();
  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        disabled={bekliyor}
        onClick={() => calistir(() => signInWithPopup(auth(), new GoogleAuthProvider()))}
        className="flex items-center justify-center gap-3 rounded-full border-2 border-teal/25 bg-white px-6 py-3 font-marka text-xl text-teal shadow-[0_4px_0_rgb(50_117_133/0.2)] hover:bg-teal/5 disabled:opacity-60"
      >
        Google ile devam et
      </button>

      <div className="flex items-center gap-3 text-sm text-teal-koyu/60">
        <span className="h-px flex-1 bg-teal/20" /> ya da <span className="h-px flex-1 bg-teal/20" />
      </div>

      <form
        className="flex flex-col gap-3"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (kip === "giris") girisYap();
          else kayitOl();
        }}
      >
        <label className="flex flex-col gap-1 text-sm font-semibold text-teal-koyu">
          E-posta
          <input
            type="email"
            required
            autoComplete="email"
            value={eposta}
            onChange={(e) => setEposta(e.target.value)}
            className="rounded-2xl border-2 border-teal/15 bg-[#f3f9f9] px-4 py-3 font-normal outline-none focus:border-pembe"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold text-teal-koyu">
          Şifre
          <input
            type="password"
            required
            autoComplete={kip === "giris" ? "current-password" : "new-password"}
            aria-describedby={kip === "kayit" ? "sifre-kurali" : undefined}
            value={sifre}
            onChange={(e) => setSifre(e.target.value)}
            className="rounded-2xl border-2 border-teal/15 bg-[#f3f9f9] px-4 py-3 font-normal outline-none focus:border-pembe"
          />
        </label>
        {kip === "kayit" && (
          <p id="sifre-kurali" className="-mt-2 text-xs text-teal-koyu/70">
            En az 8 karakter; en az bir harf ve bir rakam.
          </p>
        )}
        {kip === "kayit" && (
          <label className="flex flex-col gap-1 text-sm font-semibold text-teal-koyu">
            Şifre (tekrar)
            <input
              type="password"
              required
              autoComplete="new-password"
              value={sifre2}
              onChange={(e) => setSifre2(e.target.value)}
              className="rounded-2xl border-2 border-teal/15 bg-[#f3f9f9] px-4 py-3 font-normal outline-none focus:border-pembe"
            />
          </label>
        )}
        <button type="submit" disabled={bekliyor} className="marka-dugme mt-1 w-full">
          {kip === "giris" ? "Giriş yap" : "Hesap oluştur"}
        </button>
      </form>

      {hata && (
        <div role="alert" className="flex flex-col gap-2 rounded-xl bg-pembe-acik/50 px-4 py-2 text-sm text-teal-koyu">
          <p>{hata}</p>
          {oneri && (
            <button
              type="button"
              className="self-start font-semibold text-teal underline"
              onClick={() => {
                setEposta(oneri);
                temizle();
              }}
            >
              {oneri} adresini kullan
            </button>
          )}
          {dogrulanmadi && (
            <button
              type="button"
              disabled={bekliyor}
              className="self-start font-semibold text-teal underline"
              onClick={dogrulamayiTekrarGonder}
            >
              Doğrulama e-postasını tekrar gönder
            </button>
          )}
        </div>
      )}
      {bilgi && (
        <p role="status" className="rounded-xl bg-teal/10 px-4 py-2 text-sm text-teal-koyu">
          {bilgi}
        </p>
      )}

      {kip === "giris" && (
        <button type="button" disabled={bekliyor} onClick={sifreSifirla} className="text-sm text-teal underline">
          Şifremi unuttum
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          temizle();
          setKip(kip === "giris" ? "kayit" : "giris");
        }}
        className="text-sm text-teal underline"
      >
        {kip === "giris" ? "Hesabın yok mu? Kayıt ol" : "Zaten hesabın var mı? Giriş yap"}
      </button>
    </div>
  );
}

export function CikisDugmesi({ className, onCikti }: { className?: string; onCikti?: () => void } = {}) {
  const router = useRouter();
  const [bekliyor, basla] = useTransition();
  return (
    <button
      type="button"
      disabled={bekliyor}
      onClick={() =>
        basla(async () => {
          await signOut(firebaseAuth());
          await oturumKapat();
          onCikti?.();
          router.refresh();
        })
      }
      className={
        className ?? "rounded-full border-2 border-teal px-6 py-2 font-baslik font-bold text-teal hover:bg-teal/10"
      }
    >
      Çıkış yap
    </button>
  );
}

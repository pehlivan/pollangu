"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type UserCredential,
} from "firebase/auth";
import { firebaseAuth } from "@/lib/firebase/istemci";
import { oturumAc, oturumKapat } from "./eylemler";

const HATALAR: Record<string, string> = {
  "auth/invalid-credential": "E-posta ya da şifre hatalı.",
  "auth/invalid-email": "Geçerli bir e-posta yaz.",
  "auth/email-already-in-use": "Bu e-postayla zaten bir hesap var. Giriş yapmayı dene.",
  "auth/weak-password": "Şifre en az 6 karakter olmalı.",
  "auth/too-many-requests": "Çok fazla deneme oldu. Biraz sonra tekrar dene.",
  "auth/popup-blocked": "Tarayıcı açılır pencereyi engelledi. İzin verip tekrar dene.",
  "auth/network-request-failed": "Bağlantı sorunu. İnternetini kontrol et.",
  "sunucu-hazir-degil": "Hesap girişi henüz açılmadı. Şimdilik misafir olarak devam edebilirsin.",
};
const hataMetni = (kod: string) => HATALAR[kod] ?? "Giriş yapılamadı. Tekrar dene.";

export function GirisFormu({ devam }: { devam: string }) {
  const router = useRouter();
  const [kip, setKip] = useState<"giris" | "kayit">("giris");
  const [eposta, setEposta] = useState("");
  const [sifre, setSifre] = useState("");
  const [hata, setHata] = useState<string | null>(null);
  const [bekliyor, basla] = useTransition();

  // Auth'u sayfa açılırken hazırla: tıklamada ilk kez kurulursa signInWithPopup pencereyi
  // bir await'ten sonra açar ve tarayıcı bunu kullanıcı tıklaması saymayıp engeller.
  useEffect(() => {
    firebaseAuth();
  }, []);

  function calistir(giris: () => Promise<UserCredential>) {
    setHata(null);
    basla(async () => {
      try {
        const { user } = await giris();
        const sonuc = await oturumAc(await user.getIdToken());
        if (!sonuc.tamam) {
          await signOut(firebaseAuth());
          setHata(hataMetni(sonuc.hata));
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

  const auth = () => firebaseAuth();
  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        disabled={bekliyor}
        onClick={() => calistir(() => signInWithPopup(auth(), new GoogleAuthProvider()))}
        className="rounded-full border-2 border-teal bg-white px-6 py-3 font-baslik font-bold text-teal hover:bg-teal/10 disabled:opacity-60"
      >
        Google ile devam et
      </button>

      <div className="flex items-center gap-3 text-sm text-teal-koyu/60">
        <span className="h-px flex-1 bg-teal/20" /> ya da <span className="h-px flex-1 bg-teal/20" />
      </div>

      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          calistir(() =>
            kip === "giris"
              ? signInWithEmailAndPassword(auth(), eposta, sifre)
              : createUserWithEmailAndPassword(auth(), eposta, sifre),
          );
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
            className="rounded-xl border border-teal/30 bg-white px-4 py-2 font-normal"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold text-teal-koyu">
          Şifre
          <input
            type="password"
            required
            minLength={6}
            autoComplete={kip === "giris" ? "current-password" : "new-password"}
            value={sifre}
            onChange={(e) => setSifre(e.target.value)}
            className="rounded-xl border border-teal/30 bg-white px-4 py-2 font-normal"
          />
        </label>
        <button
          type="submit"
          disabled={bekliyor}
          className="rounded-full bg-teal px-6 py-3 font-baslik font-bold text-krem hover:bg-teal-koyu disabled:opacity-60"
        >
          {kip === "giris" ? "Giriş yap" : "Hesap oluştur"}
        </button>
      </form>

      {hata && (
        <p role="alert" className="rounded-xl bg-pembe-acik/50 px-4 py-2 text-sm text-teal-koyu">
          {hata}
        </p>
      )}

      <button
        type="button"
        onClick={() => setKip(kip === "giris" ? "kayit" : "giris")}
        className="text-sm text-teal underline"
      >
        {kip === "giris" ? "Hesabın yok mu? Kayıt ol" : "Zaten hesabın var mı? Giriş yap"}
      </button>
    </div>
  );
}

export function CikisDugmesi() {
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
          router.refresh();
        })
      }
      className="rounded-full border-2 border-teal px-6 py-2 font-baslik font-bold text-teal hover:bg-teal/10"
    >
      Çıkış yap
    </button>
  );
}

"use client";

import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
  type UserCredential,
} from "firebase/auth";
import { firebaseAuth } from "@/lib/firebase/istemci";
import { epostaKontrol, sifreKontrol } from "@/lib/dogrulama/dogrulama";
import { chromedaAc, uygulamaIciTarayici, type UygulamaIci } from "@/lib/oturum/tarayici";
import { oturumAc, oturumKapat } from "./eylemler";

const HATALAR: Record<string, string> = {
  "auth/invalid-credential": "E-posta ya da şifre hatalı.",
  "auth/invalid-email": "Geçerli bir e-posta yaz.",
  "auth/email-already-in-use":
    'Bu e-postayla zaten bir hesap var. Giriş yap; hesabı Google ile açtıysan "Google ile devam et"e bas.',
  "auth/account-exists-with-different-credential":
    "Bu e-postayla başka bir yöntemle açılmış bir hesap var. E-posta ve şifrenle giriş yap.",
  "auth/user-not-found": "E-posta ya da şifre hatalı.",
  "auth/wrong-password": "E-posta ya da şifre hatalı.",
  "auth/weak-password": "Şifre çok zayıf. En az 8 karakter, harf ve rakam kullan.",
  "auth/password-does-not-meet-requirements": "Şifre çok zayıf. En az 8 karakter, harf ve rakam kullan.",
  "auth/missing-password": "Şifreni yaz.",
  "auth/user-disabled": "Bu hesap kapatılmış.",
  "eposta-dogrulanmadi": "E-postan henüz doğrulanmadı. Gelen kutundaki bağlantıya tıkla, sonra tekrar giriş yap.",
  "auth/too-many-requests": "Çok fazla deneme oldu. Biraz sonra tekrar dene.",
  "auth/popup-blocked": "Tarayıcı açılır pencereyi engelledi. İzin verip tekrar dene.",
  "auth/network-request-failed": "Bağlantı sorunu. İnternetini kontrol et.",
  "auth/unauthorized-domain": "Bu adresten giriş açık değil. pollangu.com üzerinden giriş yap.",
  "auth/web-storage-unsupported":
    "Tarayıcın giriş için gereken depolamayı engelliyor (gizli sekme ya da çerez engeli). Normal sekmede dene.",
  "auth/internal-error": "Google girişi tamamlanamadı. Sayfayı yenileyip tekrar dene.",
  "eski-giris": "Giriş süresi doldu. Bir kez daha giriş yap.",
  "sunucu-hazir-degil": "Hesap girişi henüz açılmadı. Şimdilik misafir olarak devam edebilirsin.",
};
/** Bilinmeyen hatada kodu da göster: kullanıcının ekran görüntüsünden sorunu bulabilelim. */
const hataMetni = (kod: string | undefined) =>
  (kod && HATALAR[kod]) ?? `Giriş yapılamadı. Tekrar dene.${kod ? ` (kod: ${kod.replace(/^auth\//, "")})` : ""}`;

/** Açılır pencerenin hiç çalışmadığı ortamlarda yönlendirmeli girişe geçilir. */
const YONLENDIRME_GEREKIR = new Set([
  "auth/popup-blocked",
  "auth/operation-not-supported-in-this-environment",
  "auth/cancelled-popup-request",
]);

/** Kayıttan sonra e-posta doğrulanana kadar bekleme (oturum çerezi 5 dk içindeki girişle açılabilir). */
const DOGRULAMA_BEKLEME_MS = 4.5 * 60 * 1000;

let tarayiciOnbellek: UygulamaIci | undefined;
const tarayiciBilgisi = () => (tarayiciOnbellek ??= uygulamaIciTarayici(navigator.userAgent));
const hicAbone = () => () => {};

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
  const uygulamaIci = useSyncExternalStore(hicAbone, tarayiciBilgisi, () => null);
  const bekleme = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    const auth = firebaseAuth();
    auth.languageCode = "tr"; // doğrulama ve şifre e-postaları Türkçe gitsin
    // Yönlendirmeli Google girişinden dönüldüyse girişi tamamla.
    if (sessionStorage.getItem("pl-giris-yonlendirme")) {
      sessionStorage.removeItem("pl-giris-yonlendirme");
      basla(async () => {
        try {
          const r = await getRedirectResult(auth);
          if (r) await tamamla(r.user);
        } catch (e) {
          setHata(hataMetni((e as FirebaseError).code));
        }
      });
    }
    return () => {
      if (bekleme.current) clearInterval(bekleme.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- yalnız açılışta
  }, []);

  function temizle() {
    setHata(null);
    setOneri(null);
    setBilgi(null);
    setDogrulanmadi(false);
  }

  /** Firebase girişi olduysa sunucu oturumunu açar ve uygulamaya geçer. */
  async function tamamla(user: User): Promise<boolean> {
    // Şifreyle açılan hesap, e-postası doğrulanmadan oturum açamaz (sunucu da ayrıca reddeder).
    if (user.providerData.some((p) => p.providerId === "password") && !user.emailVerified) {
      await signOut(firebaseAuth());
      setHata(hataMetni("eposta-dogrulanmadi"));
      setDogrulanmadi(true);
      return false;
    }
    let sonuc = await oturumAc(await user.getIdToken());
    // Nadiren belirteç sunucuya eski görünür: bir kez tazesini al ve yeniden dene.
    if (!sonuc.tamam && sonuc.hata === "gecersiz") sonuc = await oturumAc(await user.getIdToken(true));
    if (!sonuc.tamam) {
      await signOut(firebaseAuth());
      setHata(hataMetni(sonuc.hata));
      setDogrulanmadi(sonuc.hata === "eposta-dogrulanmadi");
      return false;
    }
    router.replace(devam);
    router.refresh();
    return true;
  }

  function calistir(giris: () => Promise<UserCredential>, google = false) {
    temizle();
    basla(async () => {
      try {
        const { user } = await giris();
        await tamamla(user);
      } catch (e) {
        const kod = (e as FirebaseError).code;
        if (google && YONLENDIRME_GEREKIR.has(kod)) {
          // Açılır pencere açılamadı (telefon tarayıcısı / engelleyici): aynı sekmede Google'a git.
          sessionStorage.setItem("pl-giris-yonlendirme", devam);
          await signInWithRedirect(firebaseAuth(), new GoogleAuthProvider()).catch((err) =>
            setHata(hataMetni((err as FirebaseError).code)),
          );
          return;
        }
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
        setKip("giris");
        setSifre2("");
        setBilgi(
          `${e.eposta} adresine bir doğrulama bağlantısı gönderdik. Bağlantıya tıkla; bu sayfa açık kalırsa seni kendiliğinden içeri alırız. Gelmezse gereksiz (spam) klasörüne bak.`,
        );
        dogrulamayiBekle(user);
      } catch (err) {
        setHata(hataMetni((err as FirebaseError).code));
      }
    });
  }

  /**
   * Kayıttan sonra kullanıcı bu sayfada beklerken e-postasını doğrularsa şifreyi yeniden
   * sormadan içeri alınır. Süre dolarsa oturum kapanır, giriş formu hazır bekler.
   */
  function dogrulamayiBekle(user: User) {
    if (bekleme.current) clearInterval(bekleme.current);
    const bitis = Date.now() + DOGRULAMA_BEKLEME_MS;
    bekleme.current = setInterval(async () => {
      try {
        if (Date.now() > bitis) {
          clearInterval(bekleme.current!);
          await signOut(auth());
          return;
        }
        await user.reload();
        if (!user.emailVerified) return;
        clearInterval(bekleme.current!);
        setBilgi("E-postan doğrulandı, içeri alıyoruz…");
        await user.getIdToken(true);
        await tamamla(user);
      } catch {
        /* ağ kesintisi: bir sonraki turda yeniden denenir */
      }
    }, 3000);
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
      {uygulamaIci && <UygulamaIciUyarisi bilgi={uygulamaIci} />}
      <button
        type="button"
        disabled={bekliyor}
        onClick={() => calistir(() => signInWithPopup(auth(), new GoogleAuthProvider()), true)}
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

/**
 * Instagram/Facebook gibi uygulamaların içindeki tarayıcıda Google girişi engellenir.
 * Kullanıcıya siteyi gerçek tarayıcıda açmasını söyler (Android'de tek dokunuşla Chrome).
 */
function UygulamaIciUyarisi({ bilgi }: { bilgi: NonNullable<UygulamaIci> }) {
  const [kopyalandi, setKopyalandi] = useState(false);
  const yer = bilgi.ad === "uygulama" ? "bir uygulamanın içinden" : `${bilgi.ad} içinden`;
  return (
    <div
      role="note"
      className="flex flex-col gap-2 rounded-xl bg-altin/30 px-4 py-3 text-sm text-teal-koyu"
      data-testid="uygulama-ici"
    >
      <p>
        <b>Siteyi {yer} açtın.</b> Google bu tür gömülü tarayıcılarda girişe izin vermiyor.{" "}
        {bilgi.ios
          ? 'Sağ üstteki ••• ya da paylaş menüsünden "Safari\'de aç"ı seç.'
          : 'Sağ üstteki ⋮ menüsünden "Tarayıcıda aç"ı seç.'}
      </p>
      <div className="flex flex-wrap gap-3">
        {bilgi.android && (
          <a className="font-semibold text-teal underline" href={chromedaAc(window.location.href)}>
            Chrome&apos;da aç
          </a>
        )}
        <button
          type="button"
          className="font-semibold text-teal underline"
          onClick={() =>
            navigator.clipboard?.writeText(window.location.href).then(
              () => setKopyalandi(true),
              () => {},
            )
          }
        >
          {kopyalandi ? "Bağlantı kopyalandı ✓" : "Bağlantıyı kopyala"}
        </button>
      </div>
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

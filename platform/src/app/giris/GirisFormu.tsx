"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  getRedirectResult,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
  type UserCredential,
} from "firebase/auth";
import { kaynakDegeriOku, olayGonder } from "@/lib/olcum/istemci";
import { girisYontemi } from "@/lib/olcum/olcum";
import { firebaseAuth } from "@/lib/firebase/istemci";
import { EPOSTA_IZNI, EPOSTA_IZNI_METNI, IZIN_KOLEKSIYONU, izinYazimi } from "@/lib/eposta/izin";
import { epostaKontrol, sifreKontrol } from "@/lib/dogrulama/dogrulama";
import { chromeBaglantisi, uygulamaIciTarayici, type UygulamaIci } from "@/lib/oturum/tarayici";
import { yerelGiris, yerelGirisIptalMi, yerelPlatform, yerelUygulamaMi } from "@/lib/yerel/yerel";
import { girisHatasiBildir, oturumAc, oturumKapat, type EylemSonucu } from "./eylemler";

const HATALAR: Record<string, string> = {
  "auth/invalid-credential":
    "E-posta ya da şifre hatalı. Hesabını Google ile açtıysan yukarıdaki “Google ile devam et” düğmesini kullan.",
  "auth/invalid-email": "Geçerli bir e-posta yaz.",
  "auth/email-already-in-use": "Bu e-postayla zaten bir hesap var. Giriş yapmayı dene.",
  "auth/weak-password": "Şifre çok zayıf. En az 8 karakter, harf ve rakam kullan.",
  "auth/password-does-not-meet-requirements": "Şifre çok zayıf. En az 8 karakter, harf ve rakam kullan.",
  "auth/missing-password": "Şifreni yaz.",
  "auth/user-disabled": "Bu hesap kapatılmış.",
  "eposta-dogrulanmadi": "E-postan henüz doğrulanmadı. Gelen kutundaki bağlantıya tıkla, sonra tekrar giriş yap.",
  "auth/too-many-requests": "Çok fazla deneme oldu. Biraz sonra tekrar dene.",
  "auth/popup-blocked": "Tarayıcı açılır pencereyi engelledi. İzin verip tekrar dene.",
  "auth/popup-closed-by-user": "Google penceresi kapandı, giriş tamamlanmadı. Tekrar dene.",
  "auth/network-request-failed": "Bağlantı sorunu. İnternetini kontrol et.",
  "auth/unauthorized-domain": "Bu adresten giriş açık değil. pollangu.com adresinden dene.",
  "auth/web-storage-unsupported":
    "Tarayıcın girişin çalışması için gereken depolamayı kapatmış (gizli sekme ya da çerez engeli olabilir). Normal bir sekmede dene.",
  "auth/operation-not-supported-in-this-environment":
    "Bu tarayıcı Google girişini desteklemiyor. Sayfayı Chrome ya da Safari'de aç veya e-postayla giriş yap.",
  "auth/user-cancelled": "Google girişi iptal edildi.",
  "auth/internal-error":
    "Google girişi şu an tamamlanamadı (bağlantı ya da tarayıcı engeli olabilir). Tekrar dene; olmazsa e-postayla giriş yap.",
  "yonlendirme-sonucsuz":
    "Google girişi bu tarayıcıda tamamlanamadı. Tekrar dene; olmazsa Chrome ya da Safari'de aç veya e-postayla giriş yap.",
  "eski-giris": "Giriş zaman aşımına uğradı. Tekrar dene.",
  gecersiz: "Giriş doğrulanamadı. Sayfayı yenileyip tekrar dene.",
  "sunucu-ulasilamadi": "Sunucuya ulaşılamadı ya da site güncellendi. Sayfayı yenileyip tekrar dene.",
  "sunucu-hazir-degil": "Hesap girişi henüz açılmadı. Şimdilik misafir olarak devam edebilirsin.",
};
const hataMetni = (kod: string) => HATALAR[kod] ?? "Giriş yapılamadı. Tekrar dene; olmazsa e-postayla giriş yap.";

/** Bu kodlarda açılır pencere hiç çalışamaz; aynı sekmede Google'a gidip dönmeyi deneriz. */
const YONLENDIRMEYE_GEC = new Set(["auth/popup-blocked", "auth/operation-not-supported-in-this-environment"]);
/** Google'a yönlendirdiğimizi hatırlamak için: dönüşte sonuç gelmezse sessiz kalmayalım. */
const YONLENDIRME_ISARETI = "pollangu-google-yonlendirme";

/** Hata günlüğü için kaba tarayıcı türü (kişisel veri değil). */
function tarayiciTuru(): string {
  const ua = navigator.userAgent;
  const yp = yerelPlatform();
  if (yp) return `pollangu-uygulama:${yp}`;
  const ui = uygulamaIciTarayici(ua);
  if (ui) return `uygulama-ici:${ui.ad}`;
  const cihaz = /iPhone|iPad/.test(ua) ? "ios" : /Android/.test(ua) ? "android" : "masaustu";
  const ad = /Edg\//.test(ua)
    ? "edge"
    : /CriOS|Chrome\//.test(ua)
      ? "chrome"
      : /FxiOS|Firefox\//.test(ua)
        ? "firefox"
        : /Safari\//.test(ua)
          ? "safari"
          : "diger";
  return `${cihaz}:${ad}`;
}
// Tarayıcı türü oturum boyunca değişmez: tek kez hesaplanır (useSyncExternalStore aynı nesneyi ister).
let uygulamaIciOnbellek: UygulamaIci | null | undefined;
function uygulamaIciOku() {
  if (uygulamaIciOnbellek !== undefined) return uygulamaIciOnbellek;
  // Pollangu'nun kendi uygulaması: Google girişi yerel eklentiyle yapılır, uyarı gerekmez.
  // Eklenti yoksa (eski uygulama sürümü) WebView'de Google çalışmaz: uyarı gösterilir.
  if (yerelUygulamaMi())
    return (uygulamaIciOnbellek = yerelGiris()
      ? null
      : { ad: "uygulama", android: yerelPlatform() === "android", ios: yerelPlatform() === "ios" });
  // Ana ekrana eklenmiş site (PWA) iOS'ta da "Safari/" taşımaz ama uygulama içi tarayıcı değildir.
  const ekranda =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return (uygulamaIciOnbellek = ekranda ? null : uygulamaIciTarayici(navigator.userAgent));
}
const abonelikYok = () => () => {};

/** Yerel eklenti hatasının iletisi, günlük için: e-posta biçimi maskelenir, en fazla 120 harf. */
const yerelHataIletisi = (e: unknown) =>
  String((e as { message?: string } | null)?.message ?? e ?? "")
    .replace(/[^\s@]+@[^\s@]+/g, "[e-posta]")
    .slice(0, 120);

const bildir = (kod: string) => void girisHatasiBildir(kod, tarayiciTuru()).catch(() => {});

/** Doğrulama bağlantısı tıklanınca kullanıcı giriş sayfasına döner. */
const dogrulamaAyari = () => ({ url: `${window.location.origin}/giris` });

export function GirisFormu({ devam, kayitIle = false }: { devam: string; kayitIle?: boolean }) {
  const router = useRouter();
  const [kip, setKip] = useState<"giris" | "kayit">(kayitIle ? "kayit" : "giris");
  const [eposta, setEposta] = useState("");
  const [sifre, setSifre] = useState("");
  const [sifre2, setSifre2] = useState("");
  const [epostaIzni, setEpostaIzni] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [oneri, setOneri] = useState<string | null>(null);
  const [bilgi, setBilgi] = useState<string | null>(null);
  const [dogrulanmadi, setDogrulanmadi] = useState(false);
  const [bekliyor, basla] = useTransition();
  const uygulamaIci = useSyncExternalStore(abonelikYok, uygulamaIciOku, () => null);

  // Auth'u sayfa açılırken hazırla: tıklamada ilk kez kurulursa signInWithPopup pencereyi
  // bir await'ten sonra açar ve tarayıcı bunu kullanıcı tıklaması saymayıp engeller.
  useEffect(() => {
    firebaseAuth().languageCode = "tr"; // doğrulama ve şifre e-postaları Türkçe gitsin
    // Açılır pencere çalışmadığı için Google'a yönlendirildiysek dönüşte girişi burada tamamla.
    let isaretli = false;
    try {
      isaretli = sessionStorage.getItem(YONLENDIRME_ISARETI) === "1";
      sessionStorage.removeItem(YONLENDIRME_ISARETI);
    } catch {
      // depolama kapalı: işaret yok sayılır
    }
    if (!isaretli) return;
    basla(async () => {
      try {
        const sonuc = await getRedirectResult(firebaseAuth());
        if (sonuc) {
          const ek = getAdditionalUserInfo(sonuc);
          return tamamla(sonuc.user, ek?.isNewUser, ek?.providerId);
        }
        bildir("yonlendirme-sonucsuz");
        setHata(hataMetni("yonlendirme-sonucsuz"));
      } catch (e) {
        const kod = (e as FirebaseError).code ?? "bilinmeyen";
        bildir(kod);
        setHata(hataMetni(kod));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- yalnız ilk açılışta
  }, []);

  function temizle() {
    setHata(null);
    setOneri(null);
    setBilgi(null);
    setDogrulanmadi(false);
  }

  /** Firebase girişi olduktan sonra sunucu oturumunu açar ve uygulamaya geçer. */
  async function tamamla(user: User, yeni?: boolean, saglayici?: string | null) {
    // Şifreyle açılan hesap, e-postası doğrulanmadan oturum açamaz (sunucu da ayrıca reddeder).
    if (user.providerData.some((p) => p.providerId === "password") && !user.emailVerified) {
      await signOut(firebaseAuth());
      setHata(hataMetni("eposta-dogrulanmadi"));
      setDogrulanmadi(true);
      return;
    }
    setBilgi("Giriş yapılıyor…");
    // Sunucu eylemi atabilir (ağ kesildi ya da site bu arada güncellendi): hata ekranı yerine mesaj.
    const ac = (belirtec: string) =>
      oturumAc(belirtec).catch((): EylemSonucu => ({ tamam: false, hata: "sunucu-ulasilamadi" }));
    let sonuc = await ac(await user.getIdToken());
    // Geçici bir sunucu/ağ sorununda kullanıcıyı uğraştırmadan bir kez daha dene.
    if (!sonuc.tamam && (sonuc.hata === "gecersiz" || sonuc.hata === "sunucu-ulasilamadi"))
      sonuc = await ac(await user.getIdToken(true));
    if (!sonuc.tamam) {
      bildir(`sunucu:${sonuc.hata}`);
      await signOut(firebaseAuth());
      setBilgi(null);
      setHata(hataMetni(sonuc.hata));
      setDogrulanmadi(sonuc.hata === "eposta-dogrulanmadi");
      return;
    }
    // Huni sayacı (kişisel veri yok): Google ile ilk giriş kayıt sayılır, kaynağıyla.
    // Yöntem: bu girişin sağlayıcısı (Google / e-posta), uygulamadaysa "_uygulama" ekli.
    const yontem = girisYontemi(saglayici ?? user.providerData[0]?.providerId, yerelUygulamaMi());
    if (yeni) {
      olayGonder("kayit_oldu", kaynakDegeriOku());
      olayGonder("kayit_yontemi", yontem);
    } else olayGonder("giris_yapti", yontem);
    router.replace(devam);
    router.refresh();
  }

  function calistir(giris: () => Promise<UserCredential>, google = false) {
    temizle();
    if (google) setBilgi("Açılan Google penceresinde hesabını seç…");
    basla(async () => {
      try {
        const sonuc = await giris();
        const ek = getAdditionalUserInfo(sonuc);
        await tamamla(sonuc.user, ek?.isNewUser, ek?.providerId);
      } catch (e) {
        const kod = (e as FirebaseError).code ?? "bilinmeyen";
        setBilgi(null);
        // Uygulamada Google penceresinden vazgeçmek hata değil.
        if (google && yerelGiris() && (kod === "auth/user-cancelled" || yerelGirisIptalMi(e))) return;
        // Art arda tıklamada önceki pencere iptal edilir: kullanıcıya hata değil.
        if (kod === "auth/cancelled-popup-request") return;
        if (google && YONLENDIRMEYE_GEC.has(kod)) {
          bildir(`${kod}>yonlendirme`);
          try {
            sessionStorage.setItem(YONLENDIRME_ISARETI, "1");
          } catch {
            // depolama kapalı: dönüşte yine getRedirectResult denenmez, hata mesajı gösterilir
          }
          setBilgi("Google'a yönlendiriliyorsun…");
          await signInWithRedirect(firebaseAuth(), googleSaglayici());
          return;
        }
        // Uygulamadaki yerel Google girişi çoğu zaman kodsuz düşer: nedeni görebilmek için iletinin
        // başı da yazılır (hesap/kişisel veri içermez; e-posta biçimi maskelenir).
        if (google && yerelGiris()) bildir(`yerel:${kod}:${yerelHataIletisi(e)}`);
        else if (kod !== "auth/popup-closed-by-user") bildir(kod);
        setHata(hataMetni(kod));
      }
    });
  }

  function googleIleGir() {
    // Uyarı zaten görünüyor; Google'ın hata sayfasına göndermeyelim.
    if (uygulamaIci) return;
    const yg = yerelGiris();
    if (yg) {
      // Uygulamada: telefonun Google hesabı seçicisi açılır; dönen kimlik belirteciyle web
      // Firebase'e girilir, sonrası (sunucu oturumu) sitedekiyle aynı.
      calistir(async () => {
        const r = await yg.signInWithGoogle({ skipNativeAuth: true });
        const belirtec = r.credential?.idToken;
        if (!belirtec) throw Object.assign(new Error("iptal"), { code: "auth/user-cancelled" });
        return signInWithCredential(auth(), GoogleAuthProvider.credential(belirtec));
      }, true);
      return;
    }
    calistir(() => signInWithPopup(auth(), googleSaglayici()), true);
  }

  /** Kayıtta işaretlenen e-posta onayı (yeni hesap bu anda oturum açık). Yazılamazsa kayıt yine sürer. */
  async function epostaIzniniKaydet(uid: string) {
    try {
      const [fs, { firebaseDb }] = await Promise.all([import("firebase/firestore"), import("@/lib/firebase/istemci")]);
      await fs.setDoc(
        fs.doc(firebaseDb(), "users", uid, IZIN_KOLEKSIYONU, EPOSTA_IZNI),
        izinYazimi(true, fs.serverTimestamp()),
        { merge: true },
      );
    } catch {
      // Onay Profil'den sonra da verilebilir.
    }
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
        olayGonder("kayit_oldu", kaynakDegeriOku());
        olayGonder("kayit_yontemi", girisYontemi("password", yerelUygulamaMi()));
        if (epostaIzni) await epostaIzniniKaydet(user.uid);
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
        onClick={googleIleGir}
        className="flex items-center justify-center gap-3 rounded-full border-2 border-teal/25 bg-white px-6 py-3 font-marka text-xl text-teal shadow-[0_4px_0_rgb(23_63_74/0.12)] hover:bg-teal/5 disabled:opacity-60"
      >
        Google ile devam et
      </button>

      {uygulamaIci && <UygulamaIciUyarisi ui={uygulamaIci} />}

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
            className="rounded-2xl border-2 border-teal/15 bg-[#fffaf3] px-4 py-3 font-normal outline-none focus:border-pembe"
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
            className="rounded-2xl border-2 border-teal/15 bg-[#fffaf3] px-4 py-3 font-normal outline-none focus:border-pembe"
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
              className="rounded-2xl border-2 border-teal/15 bg-[#fffaf3] px-4 py-3 font-normal outline-none focus:border-pembe"
            />
          </label>
        )}
        {kip === "kayit" && (
          <label className="flex items-start gap-2 text-sm text-teal-koyu" data-testid="kayit-eposta-izni">
            <input
              type="checkbox"
              checked={epostaIzni}
              onChange={(e) => setEpostaIzni(e.target.checked)}
              className="mt-1 size-4 accent-pembe"
            />
            <span>{EPOSTA_IZNI_METNI} (İsteğe bağlı)</span>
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

/** Hesap seçimini her seferinde sor: telefonda birden çok Google hesabı olanlar yanlışına takılmasın. */
function googleSaglayici() {
  const s = new GoogleAuthProvider();
  s.setCustomParameters({ prompt: "select_account" });
  return s;
}

/** Instagram/WhatsApp gibi uygulamaların içindeki tarayıcıda Google girişi engellidir. */
function UygulamaIciUyarisi({ ui }: { ui: UygulamaIci }) {
  const [kopyalandi, setKopyalandi] = useState(false);
  const adres = typeof window === "undefined" ? "" : window.location.href;
  const chrome = ui.android ? chromeBaglantisi(adres) : null;
  const uygulama = ui.ad === "uygulama" ? "Bu uygulamanın" : `${ui.ad} uygulamasının`;
  if (yerelUygulamaMi())
    return (
      <div role="alert" className="rounded-xl bg-[#fff3c4] px-4 py-3 text-sm text-teal-koyu">
        <p className="font-semibold">Google ile giriş bu uygulama sürümünde yok</p>
        <p>Uygulamayı güncelle ya da aşağıdan e-postayla giriş yap.</p>
      </div>
    );
  return (
    <div role="alert" className="flex flex-col gap-2 rounded-xl bg-[#fff3c4] px-4 py-3 text-sm text-teal-koyu">
      <p className="font-semibold">Google ile giriş burada çalışmaz</p>
      <p>
        {uygulama} içindeki tarayıcıda Google girişe izin vermiyor. Sayfayı {ui.ios ? "Safari’de" : "Chrome’da"} aç,
        Google ile oradan gir. E-posta ile giriş burada da çalışır.
      </p>
      {ui.ios && <p>Sağ üstteki ya da alttaki ••• menüsünden “Tarayıcıda aç” / “Safari’de aç” seç.</p>}
      <div className="flex flex-wrap gap-2">
        {chrome && (
          <a href={chrome} className="rounded-full bg-teal px-4 py-2 font-semibold text-white">
            Chrome’da aç
          </a>
        )}
        <button
          type="button"
          className="rounded-full border-2 border-teal/30 px-4 py-2 font-semibold text-teal"
          onClick={() => {
            navigator.clipboard?.writeText(adres).then(
              () => setKopyalandi(true),
              () => setKopyalandi(false),
            );
          }}
        >
          {kopyalandi ? "Bağlantı kopyalandı" : "Bağlantıyı kopyala"}
        </button>
      </div>
    </div>
  );
}

export function CikisDugmesi({
  className,
  onCikti,
  hazirla,
}: {
  className?: string;
  onCikti?: () => void;
  /** Çıkıştan önce (hâlâ girişliyken) yapılacak iş, ör. bekleyen ilerlemeyi hesaba yazmak. */
  hazirla?: () => Promise<void>;
} = {}) {
  const router = useRouter();
  const [bekliyor, basla] = useTransition();
  return (
    <button
      type="button"
      disabled={bekliyor}
      onClick={() =>
        basla(async () => {
          try {
            await hazirla?.();
            await signOut(firebaseAuth());
            // Uygulamada telefonun Google oturumu da kapanır: sonraki girişte hesap seçici yine açılır.
            await yerelGiris()
              ?.signOut?.()
              .catch(() => {});
            await oturumKapat();
            onCikti?.();
            router.refresh();
          } catch {
            // Sunucuya ulaşılamadı ya da site bu arada güncellendi (eski sayfadaki eylem bulunamaz).
            // Hata ekranı yerine sayfayı baştan yükle; çerez silinemediyse çıkış tekrar denenebilir.
            window.location.reload();
          }
        })
      }
      className={
        className ?? "rounded-full border-2 border-teal px-6 py-2 font-baslik font-bold text-teal hover:bg-teal/10"
      }
    >
      {bekliyor ? "Çıkış yapılıyor…" : "Çıkış yap"}
    </button>
  );
}

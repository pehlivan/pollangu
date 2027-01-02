"use client";

import { arayuzDili, arayuzDiliAyarla, tx, yerel } from "@/lib/arayuz/dil";
import { GirisSecimi, Karsilama, Tanitim } from "./Karsilama";
import { IlerlemeKaydet } from "./IlerlemeKaydet";
import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import type { PaketIskeleti } from "@/lib/icerik/sema";
import { profilKontrol, type ProfilHatalari } from "@/lib/dogrulama/dogrulama";
import { grupBasligi, kalipGosterimi } from "@/lib/icerik/yardimci";
import {
  asama,
  eskiIlerlemeyiTemizle,
  kalipAcikMi,
  kalipBitenSayisi,
  seviyeAcikMi,
  seviyeBitenSayisi,
  seviyeToplami,
} from "@/lib/ogrenme/ilerleme";
import { kursDegistir, oncedenCalisti, yedekKodu, yedektenYukle, type Kayit } from "@/lib/uygulama/kayit";
import {
  GECME_SINIRI,
  kanitlananSeviye,
  ORMAN_USTASI,
  SEVIYE_TESTI,
  seviyeSonuclari,
  seviyeTestiSorulari,
  TEST_SEVIYELERI,
  TEST_YORUMLARI,
  testCevabiDogruMu,
  testSeviyesi,
  type TestSorusu as TestSorusuTipi,
} from "@/lib/uygulama/seviyeTesti";
import { kursKodu, ormanKartiGosterilsinMi, ormanTestiIsaretle, ormanTestiYapildi } from "@/lib/uygulama/ormanTesti";
import { klavyeDuzeni } from "@/lib/uygulama/ekranKlavyesi";
import { EkranKlavyesi, TurkceHarfSeridi, useEkranKlavyesiTercihi } from "./EkranKlavyesi";
import { DILLER, karistir, SES_DILLERI } from "@/lib/uygulama/yardimci";
import {
  bulutaBaglan,
  cikisaHazirla,
  guncelle,
  donemOzetiHazirla,
  haftalikDenetimBekliyor,
  haftalikRozetDenetle,
  ozetGorulduMu,
  podyumGoruldu,
  podyumGorulduMu,
  kayitYaz,
  kelimeleriEkle,
  sifirla,
  useKayit,
  type BulutDurumu,
} from "./depo";
import { KelimeBahcem, KelimeTekrar } from "./KelimeBahcem";
import { AniSatiri, OzetKarti, PodyumKarti, RozetKutlama, Rozetler, RozetlerKarti } from "./Rozetler";
import { podyumAnahtari, podyumKutlamasi, type Podyum } from "@/lib/lig/kutlama";
import { haftaBasi } from "@/lib/lig/lig";
import { gecmisLigGetir } from "./ligEylem";
import { ozetDonemi, type DonemOzeti } from "@/lib/rozet/ozet";
import { paketIskeletiYukle, sozlukYukle } from "./icerik";
import { bahceyeGirenCicekler, dilBahcesi, islenenCicekler, tamamlananCicekler, tazeleOzeti } from "@/lib/kelime/bahce";
import { gunNo } from "@/lib/ogrenme/gunluk";
import { cicekAnahtari, cicekDurumu } from "@/lib/ogrenme/cicekPuani";
import { aniOku, cicekAniAnahtari } from "@/lib/rozet/ani";
import { ozellikAcik } from "@/lib/ayar/ozellikler";
import { cicekTazeligi } from "@/lib/ogrenme/solma";
import { BECERI_ADI } from "@/lib/uygulama/beceri";
import { Bugun } from "./Bugun";
import { Cicek, OyunYukleyici } from "./Oyun";
import { odagiKoru, useKlavyeDuzeni } from "./klavye";
import { dinle, konusmaKullanilamaz, tanimaHataMesaji, tanimaVarMi } from "./ses";
import { dersSimgesi } from "@/lib/uygulama/dersSimgesi";
import { SEVIYE_ACIKLAMA } from "@/lib/uygulama/seviyeAciklama";
import { oturumOzeti, type OturumOzeti } from "@/app/giris/eylemler";
import { EpostaIzniKarti } from "./EpostaIzniKarti";
import { BildirimKarti } from "./BildirimKarti";
import { gorulenYenilik, YenilikKarti, yenilikGoruldu } from "./Yenilikler";
import { sonYenilik, yenilikGosterilsinMi, yenilikListesi } from "@/lib/yenilik/yenilikler";
import { CikisDugmesi } from "@/app/giris/GirisFormu";
import { HesapSilFormu } from "@/app/hesap-sil/HesapSilFormu";
import { Avatar } from "./Avatar";
import { Istatistik, IstatistikKarti } from "./Istatistik";
import { AvatarSecici, benimAvatarim, Lig } from "./Lig";
import { KovanEkrani, SinavlarEkrani } from "./Kovan";
import { DefterProfilKarti, PetekDefteri, Zorlandiklarim, type DefterSinavi } from "./PetekDefteri";
import { birKez, calistiBugun, cicekleriGor, dilBasinaBir, olayGonder } from "@/lib/olcum/istemci";
import { YdsBahcesi, YdsCeldiriciAvi, YdsFlower, YdsHasat, YdsSoruTuru } from "./SinavBahcesi";
import {
  ToeflBahcesi,
  ToeflDinle,
  ToeflFlower,
  ToeflGorev,
  ToeflOku,
  ToeflParcaEkrani,
  ToeflSoruTuru,
} from "./ToeflBahcesi";
import { toeflYukle } from "@/lib/sinav/toefl";
import {
  IeltsBahcesi,
  IeltsDinle,
  IeltsFlower,
  IeltsGorev,
  IeltsOku,
  IeltsSahneEkrani,
  IeltsSoruTuru,
} from "./IeltsBahcesi";
import {
  AkademikDinle,
  AkademikDosyaEkrani,
  AkademikFlower,
  AkademikGorev,
  AkademikOku,
  AkademikSoruTuru,
} from "./IeltsAcademic";
import { ieltsYukle } from "@/lib/sinav/ielts";
import type { IeltsAdimi, IeltsTuru } from "@/lib/sinav/ieltsIlerleme";
import type { ToeflAdimi } from "@/lib/sinav/toeflIlerleme";

/** Hazır dil çiftleri (kaynak>hedef). Yeni dil: paketi `lib/icerik/paketler.ts`'e ekle, buraya da yaz. */
const HAZIR = new Set(["tr>en", "tr>es", "tr>de", "tr>fr", "tr>it", "tr>ar", "tr>ru", "en>tr"]);
/** Ana dil: yalnız İngilizce ve Türkçe kurs kaynağıdır; öbür ana diller Türkçe arayüzle Türkçe kaynaktan. */
const anaDilOf = (k: Kayit | null): "tr" | "en" => (k?.native === "en" ? "en" : "tr");
const hazirMi = (ana: string, dil: string) => HAZIR.has(`${ana}>${dil}`);
/** Ana dilin varsayılan kursu: İngilizce konuşana Türkçe, öbürlerine İngilizce. */
const varsayilanHedef = (ana: string) => (ana === "en" ? "tr" : "en");
/** Bahçe seviye kartlarındaki çizimler (`public/img/seviye/`, yeni görünüm 2. tur). */
const SEVIYE_SVG = ["tohum", "filiz", "cicek", "agac", "orman"];
/** Alt menü simgeleri; Profil herkese aynı (ileride kişinin avatarına çevrilebilir). */
const MENU_SIMGE = {
  kovan: "/img/menu/kovan.svg",
  bugun: "/img/menu/bugun.svg",
  bahce: "/img/menu/bahce.svg",
  lig: "/img/menu/lig.svg",
  profil: "/img/menu/profil.svg",
} as const;

/** Yalnız girişsiz kullanıcının gördüğü açılış ekranları. */
const GIRIS_ONCESI = new Set(["karsilama", "tanitim", "girisSecimi"]);

type Ekran =
  | { ad: "karsilama" }
  | { ad: "tanitim"; i: number }
  | { ad: "girisSecimi" }
  | { ad: "dil"; profil?: boolean }
  | { ad: "dal" }
  | { ad: "testGiris" }
  | { ad: "test"; n: number; dogrular: boolean[] }
  | { ad: "testSonuc"; dogrular: boolean[] }
  | { ad: "tebrik" }
  | { ad: "profilForm"; duzenle: boolean }
  | { ad: "bahce" }
  | { ad: "seviye" }
  | { ad: "oyun"; k: number; ilk?: boolean; tur: number }
  | { ad: "bugun" }
  | { ad: "profil" }
  | { ad: "lig" }
  | { ad: "kelimeler" }
  | { ad: "rozetler" }
  | { ad: "istatistik" }
  | { ad: "kelimeTekrar"; hemen?: boolean }
  | { ad: "kovan" }
  | { ad: "sinavlar" }
  | { ad: "yds" }
  | { ad: "ydsFlower"; no: number; tur: number; ogren?: boolean }
  | { ad: "ydsTur"; no: number; tur: number }
  | { ad: "ydsHasat" }
  | { ad: "ydsAv"; tur: number }
  | { ad: "toefl" }
  | { ad: "toeflParca"; no: number }
  | { ad: "toeflAdim"; no: number; adim: Exclude<ToeflAdimi, "flower">; tur: number }
  | { ad: "toeflFlower"; no: number; tur: number }
  | { ad: "ielts"; tur?: IeltsTuru }
  | { ad: "akDosya"; no: number }
  | { ad: "akAdim"; no: number; adim: Exclude<IeltsAdimi, "flower">; tur: number }
  | { ad: "akFlower"; no: number; tur: number }
  | { ad: "ieltsSahne"; no: number }
  | { ad: "ieltsAdim"; no: number; adim: Exclude<IeltsAdimi, "flower">; tur: number }
  | { ad: "ieltsFlower"; no: number; tur: number }
  | { ad: "defter"; sinav?: DefterSinavi }
  | { ad: "zorlandiklarim"; sinav?: DefterSinavi };

type Sekme = "kovan" | "bahce" | "bugun" | "lig" | "profil";
const SEKMELER: Partial<Record<Ekran["ad"], Sekme>> = {
  bahce: "bahce",
  seviye: "bahce",
  oyun: "bahce",
  bugun: "bugun",
  lig: "lig",
  profil: "profil",
  kelimeler: "profil",
  rozetler: "profil",
  istatistik: "profil",
  kelimeTekrar: "profil",
  kovan: "kovan",
  sinavlar: "kovan",
  yds: "kovan",
  ydsFlower: "kovan",
  ydsTur: "kovan",
  ydsHasat: "kovan",
  ydsAv: "kovan",
  toefl: "kovan",
  toeflParca: "kovan",
  toeflAdim: "kovan",
  toeflFlower: "kovan",
  ielts: "kovan",
  ieltsSahne: "kovan",
  ieltsAdim: "kovan",
  ieltsFlower: "kovan",
  defter: "kovan",
  zorlandiklarim: "kovan",
};

/** Yeni cihazda girişli kullanıcının bulut ilerlemesi için en fazla bu kadar beklenir. */
const BULUT_BEKLEME_MS = 8000;
const girisSonrasi = (k: Kayit): Ekran => (oncedenCalisti(k) ? { ad: "bahce" } : { ad: "dil" });

export function Uygulama({ paket: varsayilan }: { paket: PaketIskeleti }) {
  const kayit = useKayit();
  const ana = anaDilOf(kayit);
  // Arayüz dili alt bileşenlerden önce, bu çizimde ayarlanır (bkz. lib/arayuz/dil.ts).
  arayuzDiliAyarla(ana);
  // Etkin dilin paketi: varsayılan (İngilizce) sayfayla gelir, öbürleri dil seçilince bir kez indirilir.
  const [paketler, setPaketler] = useState<Record<string, PaketIskeleti>>(() => ({
    [varsayilan.hedefDil]: varsayilan,
  }));
  const [paketHatasi, setPaketHatasi] = useState(false);
  const dil = kayit?.lang || varsayilan.hedefDil;
  const paket: PaketIskeleti | undefined = paketler[dil];
  useEffect(() => {
    if (!kayit) return;
    // Hazır olmayan bir dil kayıtlıysa varsayılana geçilir; o dilin ilerlemesi saklı kalır.
    if (!hazirMi(ana, dil)) return void guncelle((k) => kursDegistir(k, varsayilanHedef(ana)));
    if (paket) return;
    let iptal = false;
    paketIskeletiYukle(`${ana}-${dil}`).then(
      (p) => !iptal && setPaketler((x) => ({ ...x, [dil]: p })),
      () => !iptal && setPaketHatasi(true),
    );
    return () => {
      iptal = true;
    };
  }, [kayit, ana, dil, paket]);
  // Dil sayfasından gelen /app?dil=es: o dil seçili açılır (öbür dilin ilerlemesi saklı kalır).
  // Parametre bir kez işlenip adresten silinir; yenilemede tekrar geçiş olmaz.
  useEffect(() => {
    if (!kayit) return;
    const adres = new URL(location.href);
    const istenen = adres.searchParams.get("dil");
    if (istenen === null) return;
    adres.searchParams.delete("dil");
    history.replaceState(history.state, "", adres.pathname + adres.search + adres.hash);
    if (hazirMi(anaDilOf(kayit), istenen) && istenen !== (kayit.lang || varsayilan.hedefDil))
      guncelle((k) => kursDegistir(k, istenen));
  }, [kayit, varsayilan.hedefDil]);
  useKlavyeDuzeni();
  const [ekranSecimi, setEkran] = useState<Ekran | null>(null);
  const [svSecimi, setSv] = useState<number | null>(null);
  const [yardim, setYardim] = useState(false);
  const [avatarSec, setAvatarSec] = useState(false);
  const [tur, setTur] = useState(0);
  const [ormanGizlenen, setOrmanGizlenen] = useState<string[]>(ormanGizlenenOku);
  // TOEFL verisi Sınavlar ekranında doğrulanır; bozuksa satır "Yakında" kalır ve hata konsola yazılır.
  const [toeflSaglam, setToeflSaglam] = useState(false);
  const sinavlarAcik = ekranSecimi?.ad === "sinavlar";
  useEffect(() => {
    if (!sinavlarAcik || !ozellikAcik("toeflBahcesi")) return;
    let iptal = false;
    toeflYukle().then(
      () => !iptal && setToeflSaglam(true),
      (e) => console.error("TOEFL verisi yüklenemedi:", e),
    );
    return () => {
      iptal = true;
    };
  }, [sinavlarAcik]);
  // IELTS verisi de Sınavlar ekranında doğrulanır (bozuksa "Yakında").
  const [ieltsSaglam, setIeltsSaglam] = useState(false);
  useEffect(() => {
    if (!sinavlarAcik || !ozellikAcik("ieltsBahcesi")) return;
    let iptal = false;
    ieltsYukle().then(
      () => !iptal && setIeltsSaglam(true),
      (e) => console.error("IELTS verisi yüklenemedi:", e),
    );
    return () => {
      iptal = true;
    };
  }, [sinavlarAcik]);
  // Derin bağlantı /app?mod=kovan-yds: uygulama doğrudan YDS ana ekranında açılır (Kovan › Sınavlar › YDS).
  // Kayıt hazır olunca bir kez işlenip adresten silinir.
  useEffect(() => {
    if (!kayit) return;
    const adres = new URL(location.href);
    const mod = adres.searchParams.get("mod");
    if (mod !== "kovan-yds" && mod !== "kovan-toefl" && mod !== "kovan-ielts") return;
    adres.searchParams.delete("mod");
    history.replaceState(history.state, "", adres.pathname + adres.search + adres.hash);
    // Efekt içinde eşzamanlı setState yok: ekran bir sonraki adımda kurulur.
    if (mod === "kovan-ielts") {
      // IELTS Bahçesi kapalıysa (anahtar) Sınavlar ekranı açılır.
      // `&tur=academic|gt`: IELTS türü (Academic yalnız `ieltsAcademic` açıkken).
      const t = adres.searchParams.get("tur");
      const ieltsTur: IeltsTuru | undefined =
        t === "gt" || (t === "academic" && ozellikAcik("ieltsAcademic")) ? t : undefined;
      if (t) {
        adres.searchParams.delete("tur");
        history.replaceState(history.state, "", adres.pathname + adres.search + adres.hash);
      }
      if (ozellikAcik("ieltsBahcesi")) birKez("ielts_ilk");
      void Promise.resolve().then(() =>
        setEkran(ozellikAcik("ieltsBahcesi") ? { ad: "ielts", tur: ieltsTur } : { ad: "sinavlar" }),
      );
      return;
    }
    if (mod === "kovan-toefl") {
      // TOEFL Bahçesi kapalıysa (anahtar) Sınavlar ekranı açılır.
      if (ozellikAcik("toeflBahcesi")) birKez("toefl_ilk");
      void Promise.resolve().then(() => setEkran({ ad: ozellikAcik("toeflBahcesi") ? "toefl" : "sinavlar" }));
      return;
    }
    birKez("yds_ilk");
    void Promise.resolve().then(() => setEkran({ ad: "yds" }));
  }, [kayit]);
  // undefined: henüz bilinmiyor; null: girişsiz (misafir); nesne: hesapla giriş yapılmış.
  const [hesap, setHesap] = useState<OturumOzeti | undefined>(undefined);
  useEffect(() => {
    oturumOzeti()
      .then(setHesap)
      .catch(() => setHesap(null));
  }, []);
  // Girişliyse ilerleme Firestore'daki hesapla eşitlenir.
  const [bulut, setBulut] = useState<BulutDurumu | null>(null);
  const uid = hesap?.uid;
  useEffect(() => {
    if (!uid) return;
    return bulutaBaglan(uid, setBulut);
  }, [uid]);
  // Bulut yanıt vermezse açılış ekranında takılı kalınmaz (yerel kayıtla devam edilir).
  const [bulutSuresiDoldu, setBulutSuresiDoldu] = useState(false);
  useEffect(() => {
    if (!uid) return;
    const t = window.setTimeout(() => setBulutSuresiDoldu(true), BULUT_BEKLEME_MS);
    return () => clearTimeout(t);
  }, [uid]);
  // Bildirimler bu cihazda açıksa FCM belirteci tazelenir (açık değilse hiçbir şey yüklenmez).
  useEffect(() => {
    if (uid) void import("./bildirim").then((b) => b.bildirimTazele(uid));
  }, [uid]);

  // İçerik değiştiyse artık var olmayan cümlelerin kaydını temizle (açılmış seviyeler açık kalır).
  // Yalnız etkin dilin paketiyle: başka dilin cümleleri "eski" sayılıp silinmesin.
  useEffect(() => {
    if (!kayit || !paket || paket.hedefDil !== (kayit.lang || "en")) return;
    if (eskiIlerlemeyiTemizle(kayit, paket) !== kayit) guncelle((k) => eskiIlerlemeyiTemizle(k, paket));
  }, [kayit, paket]);

  // Kelime Bahçem: açan (ya da 8 yaprağı tamamlanan) her çiçeğin kelimeleri bahçeye bir kez eklenir.
  // Daha önce tamamlanmış çiçekler de ilk açılışta eklenir. Sözlük yalnız eksik çiçek varsa indirilir.
  useEffect(() => {
    if (!kayit || !paket || paket.hedefDil !== (kayit.lang || "en")) return;
    const islenen = islenenCicekler(dilBahcesi(kayit.kelime ?? {}, paket.hedefDil));
    const eksik = bahceyeGirenCicekler(paket, kayit, gunNo(new Date()), {
      konusmaYok: konusmaKullanilamaz(),
    }).filter((c) => !islenen.has(c.id));
    if (!eksik.length) return;
    sozlukYukle(paket).then(
      (s) => kelimeleriEkle(s, eksik),
      () => {},
    );
  }, [kayit, paket]);

  // Huni sayacı (kişisel veri yok, bkz. lib/olcum): yeni biten çiçekler ve çalışılan gün.
  useEffect(() => {
    if (!kayit || !paket || paket.hedefDil !== (kayit.lang || "en")) return;
    cicekleriGor(paket.hedefDil, tamamlananCicekler(paket, kayit.done, gunNo(new Date())).length);
  }, [kayit, paket]);
  const sonCalisma = kayit?.streak?.last;
  const oncekiCalisma = useRef(sonCalisma);
  useEffect(() => {
    if (sonCalisma && sonCalisma !== oncekiCalisma.current) calistiBugun();
    oncekiCalisma.current = sonCalisma;
  }, [sonCalisma]);

  // Haftanın ilk açılışında geçen haftanın rozetleri (Tam Hafta; girişliyse lig rozetleri) denetlenir,
  // pazartesi ve ayın 1'inde özet kartı hazırlanır. Geçmiş lig sırası yalnız gerektiğinde istenir.
  const [ozet, setOzet] = useState<DonemOzeti | null>(null);
  const [podyum, setPodyum] = useState<Podyum | null>(null);
  const yuklendi = !!kayit && !!paket;
  const hesapBelli = hesap !== undefined;
  useEffect(() => {
    if (!yuklendi || !hesapBelli || !paket) return;
    let iptal = false;
    const simdi = new Date();
    // Deneme: /app?ozet=hafta ya da ?ozet=ay kartı günü beklemeden gösterir.
    const zorla = new URLSearchParams(location.search).get("ozet");
    const donem = ozetDonemi(simdi, zorla === "hafta" || zorla === "ay" ? zorla : undefined);
    const ozetGerek = !!donem && (!!zorla || !ozetGorulduMu(donem.anahtar));
    // Geçen haftanın ilk 3'üne tebrik kartı (hafta başına bir kez). Deneme: /app?podyum=1, 2 ya da 3.
    const bugun = gunNo(simdi);
    const podyumDene = Number(new URLSearchParams(location.search).get("podyum"));
    const podyumAnah = podyumAnahtari(haftaBasi(bugun) - 7);
    const podyumGerek = !!uid && !podyumGorulduMu(podyumAnah);
    const ligGerek = !!uid && (haftalikDenetimBekliyor() || ozetGerek || podyumGerek);
    (ligGerek ? gecmisLigGetir() : Promise.resolve([])).then((lig) => {
      if (iptal) return;
      haftalikRozetDenetle(lig);
      if (podyumDene >= 1 && podyumDene <= 3) {
        setPodyum({ bas: haftaBasi(bugun) - 7, sira: podyumDene as 1 | 2 | 3, xp: 1234, oyuncu: 15 });
      } else if (podyumGerek && lig) {
        const p = podyumKutlamasi(lig, bugun);
        if (p) setPodyum(p);
        else podyumGoruldu(podyumAnah);
      }
      if (donem && ozetGerek)
        setOzet(donemOzetiHazirla(paket, simdi, donem, lig ?? undefined, { konusmaYok: konusmaKullanilamaz() }));
    });
    return () => {
      iptal = true;
    };
    // Paket yalnız "sıradaki rozet" için okunur; dil değişince yeniden çalışması gerekmez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yuklendi, hesapBelli, uid]);

  // Yenilikler: son duyuru bu cihazda görülmediyse açılışta bir kez (özet kartından sonra).
  // Hiç çalışmamış yeni kullanıcı görmüş sayılır. Deneme: /app?yenilik=1.
  const [yenilik, setYenilik] = useState<"son" | "tumu" | null>(null);
  const calisti = !!kayit && oncedenCalisti(kayit);
  useEffect(() => {
    if (!yuklendi) return;
    const gorulen = gorulenYenilik();
    const zorla = !!new URLSearchParams(location.search).get("yenilik");
    const liste = yenilikListesi(arayuzDili());
    const goster =
      !!liste.length && (zorla || (gorulen !== undefined && yenilikGosterilsinMi(gorulen, calisti, liste)));
    if (!goster && gorulen !== undefined && !calisti && sonYenilik(liste)) yenilikGoruldu(sonYenilik(liste)!.id);
    // Durum kart verisi gibi bir sonraki adımda kurulur (efekt içinde eşzamanlı setState yok).
    if (goster) void Promise.resolve().then(() => setYenilik((y) => y ?? "son"));
    // Yalnız açılışta bir kez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yuklendi]);

  // Girişli kullanıcı karşılama/giriş seçimini görmez; durum belli olana kadar açılış ekranı kalır.
  // Yeni cihazda (yerelde hiç ilerleme yok) bulut ilerlemesi gelmeden "Dilini seç" görünmesin:
  // eşitleme bitene (ya da hata/süre dolana) kadar açılış ekranı kalır.
  const bulutBekleniyor =
    !!kayit && !!hesap && !oncedenCalisti(kayit) && bulut !== "hazir" && bulut !== "hata" && !bulutSuresiDoldu;
  if (!kayit || !paket || (hesap === undefined && !kayit.guest) || bulutBekleniyor)
    return (
      <div className="pl-uyg light" data-testid="acilis">
        <main className="uyg-ana">
          <div style={{ margin: "auto 0", display: "grid", placeItems: "center", gap: 16 }}>
            <div className="wordmark" role="img" aria-label={tx("pollangu — Learn Naturally")}>
              <Image src="/img/cicek-maskot.svg" alt="" width={96} height={96} priority unoptimized />
              <b>{tx("pollangu")}</b>
            </div>
            {paketHatasi && (
              <>
                <p role="alert">{tx("Dersler yüklenemedi. İnternet bağlantını kontrol edip tekrar dene.")}</p>
                <button className="btn" onClick={() => location.reload()}>
                  {tx("Tekrar dene")}
                </button>
                <button className="btn ghost" onClick={() => guncelle((k) => kursDegistir(k, varsayilanHedef(ana)))}>
                  {ana === "en" ? tx("Türkçe'ye dön") : tx("İngilizce'ye dön")}
                </button>
              </>
            )}
          </div>
        </main>
      </div>
    );

  // Next.js sayfa durumunu gezinmeler arasında korur: /giris'e gidip girişle dönülünce eski
  // "Nasıl devam edelim?" seçimi kalmasın. Girişliyken giriş öncesi ekranlar hiç gösterilmez.
  const secim = hesap && ekranSecimi && GIRIS_ONCESI.has(ekranSecimi.ad) ? null : ekranSecimi;
  const ekran: Ekran = secim ?? (kayit.guest || hesap ? girisSonrasi(kayit) : { ad: "karsilama" });
  const sv = svSecimi ?? (kayit.last && paket.seviyeler[kayit.last.lv] ? kayit.last.lv : 0);
  const git = (e: Ekran) => {
    if (e.ad === "oyun") dilBasinaBir("ilk_cicek_basladi", paket.hedefDil);
    else if (e.ad === "test" && e.n === 0) dilBasinaBir("test_basladi", paket.hedefDil);
    else if (e.ad === "kovan") birKez("kovan_ilk");
    else if (e.ad === "yds") birKez("yds_ilk");
    else if (e.ad === "toefl") birKez("toefl_ilk");
    else if (e.ad === "ielts") birKez("ielts_ilk");
    setEkran(e);
    window.scrollTo(0, 0);
  };
  const oyna = (k: number, ilk?: boolean) => {
    setTur((t) => t + 1);
    git({ ad: "oyun", k, ilk, tur: tur + 1 });
  };
  // YDS: her açılış yeni bir tur (aynı Flower'a dönünce bileşen baştan kurulur).
  const ydsGit = (ad: "ydsFlower" | "ydsTur", no: number, ogren?: boolean) => {
    setTur((t) => t + 1);
    git(ad === "ydsFlower" ? { ad, no, tur: tur + 1, ogren } : { ad, no, tur: tur + 1 });
  };
  // TOEFL: her adım ve Flower açılışı yeni bir tur (bileşen baştan kurulur).
  const toeflAdim = (no: number, adim: ToeflAdimi) => {
    setTur((t) => t + 1);
    if (adim !== "flower") git({ ad: "toeflAdim", no, adim, tur: tur + 1 });
  };
  const toeflFlower = (no: number) => {
    setTur((t) => t + 1);
    git({ ad: "toeflFlower", no, tur: tur + 1 });
  };
  // IELTS: TOEFL gibi, her adım ve Flower açılışı yeni bir tur.
  const ieltsAdim = (no: number, adim: IeltsAdimi) => {
    setTur((t) => t + 1);
    if (adim !== "flower") git({ ad: "ieltsAdim", no, adim, tur: tur + 1 });
  };
  const ieltsFlower = (no: number) => {
    setTur((t) => t + 1);
    git({ ad: "ieltsFlower", no, tur: tur + 1 });
  };
  // IELTS Academic: GT gibi, Dosya adımları ve Flower'lar her açılışta yeni tur.
  const akAdim = (no: number, adim: IeltsAdimi) => {
    setTur((t) => t + 1);
    if (adim !== "flower") git({ ad: "akAdim", no, adim, tur: tur + 1 });
  };
  const akFlower = (no: number) => {
    setTur((t) => t + 1);
    git({ ad: "akFlower", no, tur: tur + 1 });
  };
  // Çeldirici Avı: her açılış yeni sorularla baştan kurulur.
  const avaCik = () => {
    setTur((t) => t + 1);
    git({ ad: "ydsAv", tur: tur + 1 });
  };
  // "Tohum olarak başla": araya onay ekranı koymadan Tohum'un ilk çiçeği ("I will" varsa o) açılır.
  const tohumdanBasla = () => {
    setSv(0);
    const k = paket.seviyeler[0]!.kaliplar.findIndex((p) => p.kalip === "I will");
    oyna(k < 0 ? 0 : k, true);
  };
  const misafir = () => {
    guncelle((k) => ({ ...k, guest: 1 }));
    git(girisSonrasi(kayit));
  };
  const ilkDakikalar = ozellikAcik("ilkDakikalar");
  const sekme = SEKMELER[ekran.ad];
  const toplam = seviyeToplami(paket, sv);
  const seviye = paket.seviyeler[sv]!;
  const hedef = paket.hedefDil;
  /** Bu kursun "Ormana gir" testi (yoksa null). */
  const seviyeTesti = seviyeTestiSorulari(paket.kaynakDil, hedef);
  /** Test her kursta bir kez yapılır (sıfırlansa da geri gelmez). */
  const kursKod = kursKodu(paket.kaynakDil, hedef);
  const testYapildi = ormanTestiYapildi(kayit, kursKod);
  const icerik = (() => {
    switch (ekran.ad) {
      case "karsilama":
        // İlk dakikalar: "Hemen başla" tanıtım ve giriş seçimini atlayıp misafir olarak dil seçimine gider
        // (hesap önerisi ilk çiçekten sonra); Tanıtım ve Giriş seçimi bayrak kapalıyken aynen durur.
        return ilkDakikalar ? (
          <Karsilama onBasla={misafir} onMisafir={misafir} hesabimVar />
        ) : (
          <Karsilama onBasla={() => git({ ad: "tanitim", i: 0 })} onMisafir={misafir} />
        );
      case "tanitim":
        return (
          <Tanitim
            i={ekran.i}
            onAdim={(i) => setEkran({ ad: "tanitim", i })}
            onBitir={() => git({ ad: "girisSecimi" })}
          />
        );
      case "girisSecimi":
        return <GirisSecimi onMisafir={misafir} onGeri={() => git({ ad: "tanitim", i: 0 })} />;
      case "dil":
        return (
          <DilSecimi
            kayit={kayit}
            profil={!!ekran.profil}
            onDevam={() => {
              setSv(null);
              git(oncedenCalisti(kayit) ? { ad: "bahce" } : { ad: "dal" });
            }}
          />
        );
      case "dal":
        return (
          <>
            <Logo tam />
            <div className="tag">{tx("Kendi yolunu seç")}</div>
            <h2>{tx("Ormana dalmaya hazır mısın?")}</h2>
            <div className="list">
              <button className="opt" onClick={tohumdanBasla}>
                <Image
                  className="stg stg-tohum"
                  src="/img/seviye/tohum.svg"
                  alt=""
                  width={64}
                  height={64}
                  unoptimized
                />
                <span>
                  {tx("Tohum olarak başla")}
                  <small>{tx("İlk kez mi öğreniyorsun? Sıfırdan başla.")}</small>
                </span>
              </button>
              {seviyeTesti && !testYapildi && (
                <button className="opt" onClick={() => git({ ad: "testGiris" })}>
                  <Image className="stg" src="/img/seviye/orman.svg" alt="" width={64} height={64} unoptimized />
                  <span>
                    {tx("Ormana gir")}
                    <small>{tx("15 soruluk testle seviyeni kanıtla.")}</small>
                  </span>
                </button>
              )}
            </div>
            <button className="btn ghost" onClick={() => git({ ad: "dil" })}>
              {tx("Geri")}
            </button>
          </>
        );
      case "testGiris":
        if (testYapildi)
          return (
            <>
              <div className="bigcircle orman">
                <Image src="/img/seviye/orman.svg" alt="" width={180} height={180} unoptimized />
              </div>
              <h2>{tx("Bu kursun testini yaptın")}</h2>
              <p>{tx("Ormana gir testi her kursta bir kez yapılır. Açılan seviyelerin bahçende seni bekliyor.")}</p>
              <button className="btn" onClick={() => git({ ad: "bahce" })}>
                {tx("Bahçeye git")}
              </button>
            </>
          );
        return (
          <div className="iki">
            <div className="iki-g">
              <div className="bigcircle orman">
                <Image src="/img/seviye/orman.svg" alt="" width={180} height={180} priority unoptimized />
              </div>
            </div>
            <div className="iki-m">
              <div className="tag">{tx("Seviye testi")}</div>
              <h2>{tx("Seviyeni keşfet")}</h2>
              <p>{tx("Kolaydan zora 15 soru: her seviyeden 3. Bildiğin seviyeler açılır.")}</p>
              <ul className="test-ozet">
                <li>
                  <b>15</b>
                  {tx("soru")}
                </li>
                <li>
                  <b>3</b>
                  {tx("konuşma")}
                </li>
                <li>
                  <b>~6</b>
                  {tx("dakika")}
                </li>
              </ul>
              <div className="list">
                {[
                  ["🌱", "Tohum'dan Orman'a", tx("Her seviyeden 3 soru; sorular giderek zorlaşır.")],
                  ["✍️", tx("Cümle kurma"), tx("Seçmenin yanında cümleyi kendin yazarsın.")],
                  ["🎙️", tx("3 konuşma sorusu"), tx("Cümleyi mikrofona sesli söylersin.")],
                  [
                    "🔓",
                    tx("Seviye nasıl açılır?"),
                    tx(
                      "Bir seviyenin 3 sorusundan en az {GECME_SINIRI}'sini, en az biri yazma ya da konuşma olmak üzere doğru yap.",
                      { GECME_SINIRI },
                    ),
                  ],
                ].map(([em, b, a]) => (
                  <div key={b} className="opt">
                    <span className="em">{em}</span>
                    <span>
                      {b}
                      <small>{a}</small>
                    </span>
                  </div>
                ))}
              </div>
              <p className="sub">{tx("Süre sınırı yok. Elinden geleni yap.")}</p>
              <button className="btn" onClick={() => git({ ad: "test", n: 0, dogrular: [] })}>
                {tx("Teste başla →")}
              </button>
              <button className="btn ghost" onClick={() => git({ ad: "dal" })}>
                {tx("Geri")}
              </button>
            </div>
          </div>
        );
      case "test": {
        if (!seviyeTesti) return null;
        return (
          <TestSorusu
            key={ekran.n}
            n={ekran.n}
            sorular={seviyeTesti}
            dil={hedef}
            paket={paket}
            onCik={() => git({ ad: "testGiris" })}
            onSonraki={(dogru) => {
              const dogrular = [...ekran.dogrular, dogru];
              if (ekran.n + 1 < seviyeTesti.length) git({ ad: "test", n: ekran.n + 1, dogrular });
              else {
                const lv = testSeviyesi(dogrular, seviyeTesti);
                guncelle((k) => ({
                  ...ormanTestiIsaretle(k, kursKod),
                  placementScore: dogrular.filter(Boolean).length,
                  placementLevel: Math.max(Number.isInteger(k.placementLevel) ? k.placementLevel! : 0, lv),
                  placementAt: new Date().toISOString(),
                }));
                dilBasinaBir("test_bitti", paket.hedefDil);
                git({ ad: "testSonuc", dogrular });
              }
            }}
          />
        );
      }
      case "testSonuc": {
        const test = seviyeTesti ?? SEVIYE_TESTI;
        const lv = testSeviyesi(ekran.dogrular, test);
        const usta = kanitlananSeviye(ekran.dogrular, test) === TEST_SEVIYELERI.length;
        const sonuclar = seviyeSonuclari(ekran.dogrular, test);
        const puan = ekran.dogrular.filter(Boolean).length;
        const ad = paket.seviyeler.map((s) => s.ad);
        return (
          <div className="iki sonuc">
            <div className="iki-g">
              <div className="sonuc-sahne">
                <span className="sonuc-hale" aria-hidden />
                <Image
                  className="sonuc-gorsel"
                  src={`/img/seviye/${SEVIYE_SVG[lv] ?? "orman"}.svg`}
                  alt=""
                  width={220}
                  height={220}
                  priority
                  unoptimized
                />
                <div className="sonuc-puan">
                  <b>{puan}</b>/{test.length}
                </div>
              </div>
            </div>
            <div className="iki-m">
              <div className="tag">{tx("Test tamamlandı")}</div>
              <h2>
                {ad[lv]} {tx("seviyesindesin!")}
              </h2>
              <p>{tx(usta ? ORMAN_USTASI : TEST_YORUMLARI[lv]!)}</p>
              <ol className="sonuc-yol" aria-label={tx("Seviyeler")}>
                {paket.seviyeler.map((s, i) => (
                  <li key={s.ad} className={i <= lv ? "acik" : ""}>
                    <Image
                      src={`/img/seviye/${SEVIYE_SVG[i] ?? "orman"}.svg`}
                      alt=""
                      width={64}
                      height={64}
                      unoptimized
                    />
                    <b>{tx(s.ad)}</b>
                    <small>{i <= lv ? s.cef : tx("🔒 Kilitli")}</small>
                    {sonuclar[i] && (
                      <small className={`sonuc-skor${sonuclar[i].gecti ? " gecti" : ""}`}>
                        {sonuclar[i].gecti ? "✓ " : ""}
                        {sonuclar[i].dogru}/3
                      </small>
                    )}
                  </li>
                ))}
              </ol>
              <p className="sub">
                {tx(
                  "Seviyen kaydedildi. Seviyene kadar her bölümün ilk çiçeği açık; bölümdeki sıradaki çiçek, öncekini dört beceriyle açtırınca açılır.",
                )}
              </p>
              {!usta && <p className="sub sonuc-not">{tx("Sonraki seviyeyi çiçekleri açarak kazanırsın.")}</p>}
              <button
                className="btn"
                onClick={() => {
                  // Seviyesindeki ilk açık çiçek; (beklenmedik biçimde) hiçbiri açık değilse Bahçe.
                  const k = paket.seviyeler[lv]?.kaliplar.findIndex((_, i) => kalipAcikMi(paket, kayit, lv, i)) ?? -1;
                  if (k < 0) return git({ ad: "bahce" });
                  setSv(lv);
                  oyna(k);
                }}
              >
                {tx("Yolculuğuma başla →")}
              </button>
              {ilkDakikalar && hesap === null && <IlerlemeKaydet />}
            </div>
          </div>
        );
      }
      case "tebrik":
        return (
          <>
            <h2 style={{ marginTop: 20 }}>{tx("Tebrikler!")}</h2>
            <div className="bigcircle">
              <Image src="/img/seviye/tohum.svg" alt="" width={180} height={180} unoptimized />
            </div>
            <h2>{tx("Sen bir tohumsun")}</h2>
            <button className="btn" onClick={() => git({ ad: "profilForm", duzenle: false })}>
              {tx("Profil oluştur")}
            </button>
            <button className="btn mint" onClick={() => git({ ad: "bahce" })}>
              {tx("Sonra")}
            </button>
          </>
        );
      case "profilForm":
        return (
          <ProfilFormu
            kayit={kayit}
            duzenle={ekran.duzenle}
            onKaydet={() => git(ekran.duzenle ? { ad: "profil" } : { ad: "bahce" })}
          />
        );
      case "bahce":
        return (
          <Bahce
            paket={paket}
            kayit={kayit}
            aktif={sv}
            onSeviye={(k) => (setSv(k), git({ ad: "seviye" }))}
            onKelimeler={() => git({ ad: "kelimeler" })}
            orman={
              ormanKartiGosterilsinMi(kayit, kursKod, !!seviyeTesti, ormanGizlenen)
                ? {
                    onGir: () => git({ ad: "testGiris" }),
                    onGizle: () => setOrmanGizlenen(ormanGizle(kursKod)),
                  }
                : null
            }
          />
        );
      case "seviye":
        return (
          <div className="gwrap">
            <button className="gback" onClick={() => git({ ad: "bahce" })}>
              {tx("‹ Bahçe")}
            </button>
            <h2 className="lvh">
              {tx(seviye.ad)} • {seviye.cef}
            </h2>
            {seviye.kaliplar.map((p, k) => {
              const secenek = { konusmaYok: konusmaKullanilamaz() };
              const acik = kalipAcikMi(paket, kayit, sv, k, secenek);
              const d = cicekDurumu(kayit.puan, sv, p, secenek);
              const g = grupBasligi(p.grup);
              const yeniGrup = k === 0 || grupBasligi(seviye.kaliplar[k - 1]!.grup) !== g;
              const taze = cicekTazeligi(kayit, sv, p, gunNo(new Date()))?.durum;
              const susadi = taze === "susadi" || taze === "soldu";
              const ani =
                d.tam && ozellikAcik("aniMuhru")
                  ? aniOku(kayit.rozet?.a, cicekAniAnahtari(kayit.lang || "en", cicekAnahtari(sv, p)))
                  : null;
              return (
                <div key={`${p.grup}¦${p.kalip}`} style={{ display: "contents" }}>
                  {yeniGrup && (
                    <h3 className="grp" lang={hedef}>
                      {g}
                    </h3>
                  )}
                  <button
                    className={`gpcard${acik ? "" : " lock"}${susadi ? ` ${taze}` : ""}`}
                    disabled={!acik}
                    onClick={() => oyna(k)}
                    data-tazelik={taze}
                  >
                    <span className="gpe">
                      {acik ? (
                        // eslint-disable-next-line @next/next/no-img-element -- küçük statik SVG
                        <img
                          src={dersSimgesi(sv, kalipBitenSayisi(kayit, sv, p))}
                          alt=""
                          width={34}
                          height={34}
                          data-testid="ders-simgesi"
                        />
                      ) : (
                        <Kilit />
                      )}
                    </span>
                    <span className="gpt" lang={hedef}>
                      {kalipGosterimi(p.kalip)}
                      <small lang="tr" className="gp-yaprak">
                        {susadi && (
                          <span
                            className="gp-susadi"
                            title={tx("Bir süredir tekrar etmedin: yapraklarının yarısını sula, canlansın")}
                          >
                            {taze === "soldu" ? tx("🥀 Soldu · ") : tx("💧 Susadı · ")}
                          </span>
                        )}
                        {d.tam ? tx("Tam açtı ✨ ") : d.acti ? tx("Açtı · ") : ""}
                        {d.toplam}/{d.enFazla} {tx("XP")}
                        <span className="gp-noktalar" aria-hidden>
                          {d.beceriler.map((b) => (
                            <i
                              key={b.beceri}
                              className={b.tamam ? "on" : b.puan ? "yarim" : ""}
                              title={tx(BECERI_ADI[b.beceri])}
                            />
                          ))}
                        </span>
                      </small>
                    </span>
                    <span className="gpbar">
                      <i style={{ width: `${(d.toplam / d.enFazla) * 100}%` }} />
                    </span>
                    {ani && <AniSatiri ani={ani} kisa />}
                  </button>
                </div>
              );
            })}
          </div>
        );
      case "oyun":
        return (
          <Suspense key={ekran.tur} fallback={<p className="sub">{tx("Çiçek hazırlanıyor…")}</p>}>
            <OyunYukleyici
              paket={paket}
              kayit={kayit}
              sv={sv}
              k={ekran.k}
              ilk={ekran.ilk}
              onIlkBitti={() => git({ ad: "tebrik" })}
              ilkSon={
                ilkDakikalar
                  ? {
                      misafir: hesap === null,
                      onProfil: () => git({ ad: "profilForm", duzenle: false }),
                      onBahce: () => git({ ad: "bahce" }),
                    }
                  : undefined
              }
              onCicek={(k) => oyna(k)}
              onSeviye={() => git({ ad: "seviye" })}
              onKelimeBahcem={() => git({ ad: "kelimeler" })}
            />
          </Suspense>
        );
      case "kovan":
        return (
          <KovanEkrani
            kayit={kayit}
            onSinavlar={() => git({ ad: "sinavlar" })}
            onDefter={() => git({ ad: "defter" })}
          />
        );
      case "defter":
        return (
          <Suspense fallback={<p className="sub">{tx("Petek Defteri hazırlanıyor…")}</p>}>
            <PetekDefteri
              kayit={kayit}
              sinav={ekran.sinav}
              onSinav={(sinav) => git({ ad: "defter", sinav })}
              onGeri={() => git({ ad: "kovan" })}
              onFlower={(no) => ydsGit("ydsFlower", no, true)}
              onIeltsSahne={(no) => git({ ad: "ieltsSahne", no })}
              onIeltsDosya={(no) => git({ ad: "akDosya", no })}
              onToeflParca={(no) => git({ ad: "toeflParca", no })}
              onZorlandiklarim={() => git({ ad: "zorlandiklarim", sinav: ekran.sinav })}
            />
          </Suspense>
        );
      case "zorlandiklarim":
        return (
          <Suspense fallback={<p className="sub">{tx("Zorlandıklarım hazırlanıyor…")}</p>}>
            <Zorlandiklarim
              kayit={kayit}
              sinav={ekran.sinav}
              onGeri={() => git({ ad: "defter", sinav: ekran.sinav })}
            />
          </Suspense>
        );
      case "sinavlar":
        return (
          <SinavlarEkrani
            onGeri={() => git({ ad: "kovan" })}
            onYds={() => git({ ad: "yds" })}
            onToefl={toeflSaglam ? () => git({ ad: "toefl" }) : undefined}
            onIelts={ieltsSaglam ? () => git({ ad: "ielts" }) : undefined}
          />
        );
      case "ielts":
        return (
          <Suspense fallback={<p className="sub">IELTS Bahçesi hazırlanıyor…</p>}>
            <IeltsBahcesi
              kayit={kayit}
              onGeri={() => git({ ad: "sinavlar" })}
              onSahne={(no) => git({ ad: "ieltsSahne", no })}
              onDosya={(no) => git({ ad: "akDosya", no })}
              tur={ekran.tur}
            />
          </Suspense>
        );
      case "akDosya":
        return (
          <Suspense fallback={<p className="sub">Dosya hazırlanıyor…</p>}>
            <AkademikDosyaEkrani
              kayit={kayit}
              no={ekran.no}
              onGeri={() => git({ ad: "ielts", tur: "academic" })}
              onAdim={(a) => akAdim(ekran.no, a)}
              onFlower={akFlower}
            />
          </Suspense>
        );
      case "akFlower": {
        const dosyaNo = Math.ceil(ekran.no / 3);
        return (
          <Suspense key={ekran.tur} fallback={<p className="sub">Flower hazırlanıyor…</p>}>
            <AkademikFlower
              kayit={kayit}
              no={ekran.no}
              onTekrar={() => akFlower(ekran.no)}
              onGeri={() => git({ ad: "akDosya", no: dosyaNo })}
            />
          </Suspense>
        );
      }
      case "akAdim": {
        const dosyaya = () => git({ ad: "akDosya", no: ekran.no });
        return (
          <Suspense key={ekran.tur} fallback={<p className="sub">Hazırlanıyor…</p>}>
            {ekran.adim === "oku" ? (
              <AkademikOku no={ekran.no} onGeri={dosyaya} onDosya={dosyaya} />
            ) : ekran.adim === "dinle" ? (
              <AkademikDinle no={ekran.no} onGeri={dosyaya} onDosya={dosyaya} />
            ) : ekran.adim === "gorev" ? (
              <AkademikGorev kayit={kayit} no={ekran.no} girisli={!!hesap} onGeri={dosyaya} onDosya={dosyaya} />
            ) : (
              <AkademikSoruTuru
                kayit={kayit}
                no={ekran.no}
                onGeri={dosyaya}
                onBahce={() => git({ ad: "ielts", tur: "academic" })}
                onDosya={(no) => git({ ad: "akDosya", no })}
              />
            )}
          </Suspense>
        );
      }
      case "ieltsSahne":
        return (
          <Suspense fallback={<p className="sub">Sahne hazırlanıyor…</p>}>
            <IeltsSahneEkrani
              kayit={kayit}
              no={ekran.no}
              onGeri={() => git({ ad: "ielts" })}
              onAdim={(a) => ieltsAdim(ekran.no, a)}
              onFlower={ieltsFlower}
            />
          </Suspense>
        );
      case "ieltsFlower": {
        const sahneNo = Math.ceil(ekran.no / 3);
        return (
          <Suspense key={ekran.tur} fallback={<p className="sub">Flower hazırlanıyor…</p>}>
            <IeltsFlower
              kayit={kayit}
              no={ekran.no}
              onTekrar={() => ieltsFlower(ekran.no)}
              onGeri={() => git({ ad: "ieltsSahne", no: sahneNo })}
            />
          </Suspense>
        );
      }
      case "ieltsAdim": {
        const sahneye = () => git({ ad: "ieltsSahne", no: ekran.no });
        return (
          <Suspense key={ekran.tur} fallback={<p className="sub">Hazırlanıyor…</p>}>
            {ekran.adim === "oku" ? (
              <IeltsOku no={ekran.no} onGeri={sahneye} onSahne={sahneye} />
            ) : ekran.adim === "dinle" ? (
              <IeltsDinle no={ekran.no} onGeri={sahneye} onSahne={sahneye} />
            ) : ekran.adim === "gorev" ? (
              <IeltsGorev kayit={kayit} no={ekran.no} girisli={!!hesap} onGeri={sahneye} onSahne={sahneye} />
            ) : (
              <IeltsSoruTuru no={ekran.no} onGeri={sahneye} onBahce={() => git({ ad: "ielts" })} />
            )}
          </Suspense>
        );
      }
      case "toefl":
        return (
          <Suspense fallback={<p className="sub">TOEFL Bahçesi hazırlanıyor…</p>}>
            <ToeflBahcesi
              kayit={kayit}
              onGeri={() => git({ ad: "sinavlar" })}
              onParca={(no) => git({ ad: "toeflParca", no })}
            />
          </Suspense>
        );
      case "toeflParca":
        return (
          <Suspense fallback={<p className="sub">Parça hazırlanıyor…</p>}>
            <ToeflParcaEkrani
              kayit={kayit}
              no={ekran.no}
              onGeri={() => git({ ad: "toefl" })}
              onAdim={(a) => toeflAdim(ekran.no, a)}
              onFlower={toeflFlower}
            />
          </Suspense>
        );
      case "toeflFlower": {
        const parcaNo = Math.ceil(ekran.no / 3);
        return (
          <Suspense key={ekran.tur} fallback={<p className="sub">Flower hazırlanıyor…</p>}>
            <ToeflFlower
              kayit={kayit}
              no={ekran.no}
              onTekrar={() => toeflFlower(ekran.no)}
              onGeri={() => git({ ad: "toeflParca", no: parcaNo })}
            />
          </Suspense>
        );
      }
      case "toeflAdim": {
        const parcaya = () => git({ ad: "toeflParca", no: ekran.no });
        return (
          <Suspense key={ekran.tur} fallback={<p className="sub">Hazırlanıyor…</p>}>
            {ekran.adim === "oku" ? (
              <ToeflOku no={ekran.no} onGeri={parcaya} onParca={parcaya} />
            ) : ekran.adim === "dinle" ? (
              <ToeflDinle no={ekran.no} onGeri={parcaya} onParca={parcaya} />
            ) : ekran.adim === "gorev" ? (
              <ToeflGorev kayit={kayit} no={ekran.no} girisli={!!hesap} onGeri={parcaya} onParca={parcaya} />
            ) : (
              <ToeflSoruTuru kayit={kayit} no={ekran.no} onGeri={parcaya} onBahce={() => git({ ad: "toefl" })} />
            )}
          </Suspense>
        );
      }
      case "yds":
        return (
          <Suspense fallback={<p className="sub">{tx("YDS Bahçesi hazırlanıyor…")}</p>}>
            <YdsBahcesi
              kayit={kayit}
              onGeri={() => git({ ad: "sinavlar" })}
              onFlower={(no) => ydsGit("ydsFlower", no)}
              onTur={(no) => ydsGit("ydsTur", no)}
              onHasat={() => git({ ad: "ydsHasat" })}
              onAv={avaCik}
            />
          </Suspense>
        );
      case "ydsFlower":
        return (
          <Suspense key={ekran.tur} fallback={<p className="sub">{tx("Flower hazırlanıyor…")}</p>}>
            <YdsFlower
              kayit={kayit}
              no={ekran.no}
              ogren={ekran.ogren}
              onSoruTuru={() => ydsGit("ydsTur", ekran.no)}
              onTekrar={() => ydsGit("ydsFlower", ekran.no)}
              onGeri={() => git({ ad: "yds" })}
            />
          </Suspense>
        );
      case "ydsTur":
        return (
          <Suspense key={ekran.tur} fallback={<p className="sub">{tx("Sorular hazırlanıyor…")}</p>}>
            <YdsSoruTuru
              no={ekran.no}
              onFlower={(no) => ydsGit("ydsFlower", no)}
              onHatirla={() => ydsGit("ydsFlower", ekran.no, true)}
              onGeri={() => git({ ad: "yds" })}
            />
          </Suspense>
        );
      case "ydsAv":
        return (
          <Suspense key={ekran.tur} fallback={<p className="sub">{tx("Av hazırlanıyor…")}</p>}>
            <YdsCeldiriciAvi kayit={kayit} onTekrar={avaCik} onGeri={() => git({ ad: "yds" })} />
          </Suspense>
        );
      case "ydsHasat":
        return (
          <Suspense fallback={<p className="sub">{tx("Hasat hazırlanıyor…")}</p>}>
            <YdsHasat kayit={kayit} onFlower={(no) => ydsGit("ydsFlower", no)} onGeri={() => git({ ad: "yds" })} />
          </Suspense>
        );
      case "bugun":
        return (
          <Bugun
            paket={paket}
            kayit={kayit}
            dil={hedef}
            onDevam={(lv, k) => {
              setSv(lv);
              oyna(k);
            }}
            onBahce={() => git({ ad: "bahce" })}
            onKelimeler={() => git({ ad: "kelimeler" })}
            onKelimeTekrar={() => git({ ad: "kelimeTekrar", hemen: true })}
            uid={hesap?.uid}
          />
        );
      case "kelimeler":
        return (
          <KelimeBahcem
            paket={paket}
            kayit={kayit}
            onTekrar={() => git({ ad: "kelimeTekrar" })}
            onGeri={() => git({ ad: "profil" })}
            onBahce={() => git({ ad: "bahce" })}
          />
        );
      case "rozetler":
        return <Rozetler paket={paket} kayit={kayit} onGeri={() => git({ ad: "profil" })} />;
      case "istatistik":
        return <Istatistik paket={paket} kayit={kayit} onGeri={() => git({ ad: "profil" })} />;
      case "lig":
        return <Lig paket={paket} kayit={kayit} hesap={hesap ?? null} onAvatar={() => setAvatarSec(true)} />;
      case "kelimeTekrar":
        return (
          <KelimeTekrar paket={paket} kayit={kayit} hemen={ekran.hemen} onBitti={() => git({ ad: "kelimeler" })} />
        );
      case "profil":
        return (
          <Profil
            onKelimeler={() => git({ ad: "kelimeler" })}
            onRozetler={() => git({ ad: "rozetler" })}
            onIstatistik={() => git({ ad: "istatistik" })}
            onDefter={() => git({ ad: "defter" })}
            onYenilikler={() => setYenilik("tumu")}
            onAvatar={() => setAvatarSec(true)}
            onLig={() => git({ ad: "lig" })}
            paket={paket}
            kayit={kayit}
            hesap={hesap ?? null}
            bulut={bulut}
            onCikti={() => {
              setHesap(null);
              setSv(null);
              git({ ad: "karsilama" });
            }}
            onDuzenle={() => git({ ad: "profilForm", duzenle: !!kayit.profile })}
            onDil={() => git({ ad: "dil", profil: true })}
            onSifirla={() => {
              sifirla();
              setSv(null);
              git({ ad: "karsilama" });
            }}
          />
        );
    }
  })();

  return (
    <div className={`pl-uyg${sekme ? " chrome" : ""}`}>
      <Dekor />
      {sekme && (
        <header className="uyg-hud">
          <div className="hud-in">
            <button className="hud-brand" aria-label={tx("Bahçe")} onClick={() => git({ ad: "bahce" })}>
              <Image src="/img/cicek-maskot.svg" unoptimized alt="" width={40} height={40} />
              <div>
                <b>{tx("pollangu")}</b>
                <i>{tx("LEARN NATURALLY")}</i>
                <small>
                  {tx(seviye.ad)} • {seviye.cef}
                </small>
              </div>
            </button>
            <div className="hud-r">
              <span className="hchip gold" title={tx("Sulama serisi")}>
                💧<b data-testid="seri">{kayit.streak?.n ?? 0}</b>
              </span>
              <span className="hchip" title={tx("Bahçe puanı")}>
                ☀️<b data-testid="xp">{kayit.xp}</b>
              </span>
              <button
                className="hbtn"
                title={tx("Otomatik sesli okuma")}
                onClick={() => guncelle((k) => ({ ...k, auto: k.auto === false }))}
              >
                {kayit.auto === false ? "🔇" : "🔊"}
              </button>
              <button className="hbtn" title={tx("Rehber")} onClick={() => setYardim(true)}>
                ?
              </button>
            </div>
          </div>
          <div className="hbar">
            <i style={{ width: `${(seviyeBitenSayisi(paket, kayit, sv) / toplam) * 100}%` }} />
          </div>
        </header>
      )}
      <main className={`uyg-ana${GENIS.has(ekran.ad) ? " genis" : ""}`} aria-live="polite">
        {icerik}
      </main>
      {sekme && (
        <nav className="uyg-nav">
          {(
            [
              ["kovan", MENU_SIMGE.kovan, "Kovan", () => git({ ad: "kovan" })],
              ["bugun", MENU_SIMGE.bugun, tx("Bugün"), () => git({ ad: "bugun" })],
              ["bahce", MENU_SIMGE.bahce, tx("Bahçe"), () => git({ ad: "bahce" })],
              ["lig", MENU_SIMGE.lig, tx("Lig"), () => git({ ad: "lig" })],
              ["profil", MENU_SIMGE.profil, tx("Profil"), () => git({ ad: "profil" })],
            ] as const
          )
            // Kovan (sınavlar, YDS) Türkçe konuşanlar için; İngilizce → Türkçe kursunda yok.
            .filter(([s]) => s !== "kovan" || ana !== "en")
            .map(([s, img, ad, f]) => (
              <button
                key={s}
                className={`${s === sekme ? "on" : ""}${s === "bahce" ? " merkez" : ""}`.trim()}
                onClick={f}
                data-testid={`nav-${s}`}
              >
                <Image src={img} alt="" width={s === "bahce" ? 23 : 26} height={26} unoptimized />
                {ad}
              </button>
            ))}
        </nav>
      )}
      <RozetKutlama />
      {podyum && <PodyumKarti podyum={podyum} onKapat={() => setPodyum(null)} />}
      {ozet && !podyum && <OzetKarti ozet={ozet} onKapat={() => setOzet(null)} />}
      {!ozet && yenilik && <YenilikKarti tumu={yenilik === "tumu"} onKapat={() => setYenilik(null)} />}
      {avatarSec && <AvatarSecici kayit={kayit} onKapat={() => setAvatarSec(false)} />}
      {yardim && (
        <div className="uyg-modal" onClick={(e) => e.target === e.currentTarget && setYardim(false)}>
          <div className="mc" role="dialog" aria-modal="true" aria-label={tx("Pollangu Rehberi")}>
            <Image src="/img/cicek-maskot.svg" unoptimized alt="" width={80} height={80} style={{ margin: "0 auto" }} />
            <h2>{tx("Pollangu Rehberi")}</h2>
            <p>
              {tx(
                "Merkezdeki kalıbın etrafındaki yaprakları doldur: önce dinle, sonra oku, yaz ve en sonunda söyle. Doğru cevap Dinlemede +5, Okumada +10, Yazmada +15, Konuşmada +20 XP kazandırır. Yanlış cevap bunun yarısını götürür; ikinci denemede doğru yarım XP verir. Arka arkaya 3 doğruya +5 bonus!",
              )}
            </p>
            <p>
              <b>{tx("Çiçeği açtır:")}</b>{" "}
              {tx(
                "sonraki çiçeğe geçmek için her becerinin (Dinleme, Okuma, Yazma, Konuşma) 8 cümlesinden 4'ünü doğru yapman yeter; 4. doğrudan sonra istersen sıradaki beceriye geçersin. İsteyen hepsini doldurur: 400 puanın 360'ını geçersen çiçek tam açar, +20 bonus!",
              )}
            </p>
            <p>
              <b>{tx("Seri ve dondurma:")}</b>{" "}
              {tx(
                "her gün bir yaprak sulamak serini büyütür. Bir gün kaçırırsan 🧊 seri dondurma o günü kendiliğinden kapatır (7 günde bir). Tamamlanan çiçekler 7 gün tekrar edilmezse susar 💧, yapraklarının yarısını sulayınca canlanır.",
              )}
            </p>
            <p>
              <b>{tx("Dinleme")}</b>
              {tx(": duyduğunu seç.")} <b>{tx("Okuma")}</b>
              {tx(": kelimeyi seç.")} <b>{tx("Yazma")}</b>
              {tx(": cümleyi yaz.")} <b>{tx("Konuşma")}</b>
              {tx(": cümleyi söyle. Klavyede 1-8 kelime seçer, R cümleyi tekrar dinletir.")}
            </p>
            <button className="btn" onClick={() => setYardim(false)}>
              {tx("Anladım")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Masaüstünde geniş (iki sütunlu) açılan ekranlar. */
const GENIS = new Set(["test", "testGiris", "testSonuc", "karsilama", "tanitim", "girisSecimi"]);

/** Arka planda süzülen polen ve rüzgârda sallanan çimen (sabit konumlar: sunucu ve istemci aynı). */
const POLEN = Array.from({ length: 12 }, (_, i) => ({
  x: (i * 41 + 7) % 100,
  g: 10 + ((i * 53) % 14),
  b: (i * 2.3) % 14,
  s: 5 + ((i * 7) % 9),
  y: i % 3 === 0,
}));
function Dekor() {
  return (
    <div className="uyg-dekor" aria-hidden>
      {POLEN.map((p, i) => (
        <i
          key={i}
          className={`u-polen${p.y ? " y" : ""}`}
          style={{ left: `${p.x}%`, "--g": `${p.g}s`, "--b": `-${p.b}s`, "--s": `${p.s}px` } as React.CSSProperties}
        />
      ))}
      <div className="u-cimen arka" />
      <div className="u-cimen on" />
    </div>
  );
}

/** Bahçe'deki "Ormana gir" kartını gizlenen kurslar (cihaz başına). */
const ORMAN_GIZLE_ANAHTARI = "pl-orman-gizle";
function ormanGizlenenOku(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(ORMAN_GIZLE_ANAHTARI) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function ormanGizle(kod: string): string[] {
  const yeni = [...new Set([...ormanGizlenenOku(), kod])];
  try {
    localStorage.setItem(ORMAN_GIZLE_ANAHTARI, JSON.stringify(yeni));
  } catch {
    /* gizli sekme: yalnız bu oturumda gizli */
  }
  return yeni;
}

function Logo({ boyut, tam }: { boyut?: number; tam?: boolean }) {
  if (tam)
    // Saplı, yapraklı tam çiçek (scripts/gorsel/koy.py çizer).
    return (
      <div className="logo tam">
        <Image
          className="brand-flower"
          src="/img/koy/cicek-tam.svg"
          unoptimized
          alt={tx("Pollangu")}
          width={180}
          height={180}
          priority
        />
      </div>
    );
  return (
    <div className="logo" style={boyut ? { width: boyut, height: boyut } : undefined}>
      <Image
        className="brand-flower"
        src="/img/cicek-maskot.svg"
        unoptimized
        alt={tx("Pollangu")}
        width={150}
        height={150}
      />
    </div>
  );
}

const Kilit = () => <Image className="ico dk" src="/img/i_l.webp" alt={tx("Kilitli")} width={22} height={22} />;

function Bayrak({ k }: { k: string }) {
  const b = DILLER[k]?.bayrak;
  return b ? (
    <Image className="flag" src={`/img/flag-${b}.webp`} alt="" width={46} height={30} />
  ) : (
    <span className={`flag fl-${k}`} />
  );
}

function DilSecimi({ kayit, profil, onDevam }: { kayit: Kayit; profil: boolean; onDevam: () => void }) {
  const [ana, setAna] = useState(kayit.native ?? "tr");
  const [hedef, setHedef] = useState(kayit.lang || "en");
  const [acik, setAcik] = useState<"n" | "t" | null>(null);
  const hazir = HAZIR.has(`${ana}>${hedef}`);
  const hazirlar = [...HAZIR].filter((c) => c.startsWith(`${ana}>`)).map((c) => tx(DILLER[c.split(">")[1]!]?.ad ?? ""));
  // Ana dil seçilirken ekran o dilde görünür (İngilizce seçilince İngilizce).
  arayuzDiliAyarla(ana);
  const sec = (k: string) => {
    if (acik === "n") {
      setAna(k);
      // Ana dilin hazır kursu varsa ve seçili hedef o ana dilde hazır değilse hazır olana geçilir.
      const ilk = [...HAZIR].find((c) => c.startsWith(`${k}>`));
      if (ilk && !HAZIR.has(`${k}>${hedef}`)) setHedef(ilk.split(">")[1]!);
      else if (hedef === k) setHedef(Object.keys(DILLER).find((x) => x !== k)!);
    } else setHedef(k);
    setAcik(null);
  };
  const hap = (r: "n" | "t", k: string, etiket: string) => (
    <>
      <div className="lbl">{etiket}</div>
      <button className="pill" aria-expanded={acik === r} onClick={() => setAcik(acik === r ? null : r)}>
        <span className="chev">{acik === r ? "⌃" : "⌄"}</span>
        <Bayrak k={k} />
        <span>{tx(DILLER[k]?.ad ?? k)}</span>
        <Image className="ico dk" src="/img/i_o.webp" alt="" width={22} height={22} />
      </button>
      {acik === r && (
        <div className="llist">
          {Object.keys(DILLER)
            .filter((x) => r === "n" || x !== ana)
            .map((x) => (
              <button key={x} className={`lrow${x === (r === "n" ? ana : hedef) ? " sel" : ""}`} onClick={() => sec(x)}>
                <Bayrak k={x} />
                <span>{tx(DILLER[x]!.ad)}</span>
              </button>
            ))}
        </div>
      )}
    </>
  );
  return (
    <>
      <Image className="pp" src="/img/cicek-maskot.svg" unoptimized alt="" width={130} height={130} />
      <h2>{tx("Dilini seç")}</h2>
      {hap("n", ana, tx("Ana dilim"))}
      {hap("t", hedef, tx("Öğrenmek istediğim dil"))}
      {!hazir && (
        <p className="sub">
          {tx("Bu dil çifti yakında geliyor.")}{" "}
          {hazirlar.length
            ? tx("Şimdilik {a} → {b} hazır.", { a: tx(DILLER[ana]?.ad ?? ana), b: hazirlar.join(", ") })
            : ""}
        </p>
      )}
      <button
        className="btn"
        disabled={!hazir}
        onClick={() => {
          // Dil değişince öbür dilin ilerlemesi saklanır, geri dönünce aynen gelir.
          // Huni: ilk seçim cihaz + dil başına bir kez; Profil'den değiştirme ayrı sayılır (yalnız gerçekten değişince).
          if (!profil) dilBasinaBir("dil_secti", hedef);
          else if (hedef !== (kayit.lang || "en")) olayGonder("dil_degistirdi", hedef);
          guncelle((k) => ({ ...kursDegistir(k, hedef), native: ana }));
          onDevam();
        }}
      >
        {tx("Devam et")}
      </button>
    </>
  );
}

function TestSorusu({
  n,
  sorular,
  dil,
  paket,
  onSonraki,
  onCik,
}: {
  n: number;
  sorular: TestSorusuTipi[];
  dil: string;
  paket: PaketIskeleti;
  onSonraki: (dogru: boolean) => void;
  onCik: () => void;
}) {
  const s = sorular[n]!;
  const toplam = sorular.length;
  const yon = dil === "ar" ? "rtl" : undefined;
  const girdi = useRef<HTMLInputElement>(null);
  // Latin dışı alfabede (Arapça, Rusça) derslerdeki gibi ekran klavyesi; Türkçede harf şeridi.
  const duzen = klavyeDuzeni(dil);
  const [ekKlavyeAcik] = useEkranKlavyesiTercihi();
  const [sira] = useState(() => (s.tur === "secim" ? karistir(s.secenekler.map((_, i) => i)) : []));
  const [secilen, setSecilen] = useState<number | null>(null);
  const [cevap, setCevap] = useState("");
  /** Konuşmada tanıyıcının verdiği olası metinler; hepsi denenir. */
  const [duyulan, setDuyulan] = useState<string[]>([]);
  /** Konuşma sorusunda yazmaya yalnız ses tanıma yoksa ya da iki kez ses alınamazsa izin verilir. */
  const [sesHatasi, setSesHatasi] = useState(0);
  const [sesVar] = useState(() => tanimaVarMi());
  const [geri, setGeri] = useState<{ ok?: boolean; t: string; m?: string; o?: string; n?: string } | null>(null);
  const [bitti, setBitti] = useState(false);
  const bitir = (dogru: boolean, ms: number) => {
    setBitti(true);
    window.setTimeout(() => onSonraki(dogru), ms);
  };
  const kalip = s.kalip.replace(/\s*…$/, "");
  const secim = s.tur === "secim";
  const konusma = s.tur === "konusma";
  const yazilabilir = !konusma || !sesVar || sesHatasi >= 2;
  const uzun = secim && s.secenekler.some((v) => v.length > 12);
  const seviyeAdi = TEST_SEVIYELERI[s.seviye]!;
  const sorununSirasi = sorular.slice(0, n).filter((x) => x.seviye === s.seviye).length + 1;
  // Yazma/konuşmada çiçeğin öbür yaprakları (cevap hariç) ipucu olarak çevrede durur; hedef yaprak boştur.
  const digerleri =
    s.yapraklar ??
    paket.seviyeler[s.seviye]?.kaliplar
      .find((k) => k.kalip === s.kaynak?.kalip)
      ?.ogeler.map((o) => o.kelime)
      .filter((k) => k !== s.kaynak?.kelime)
      .slice(0, 7) ??
    [];
  /** Cevap yaprağı: öbür dillerin testinde veriden, İngilizce testte kaynak çiçekten. */
  const cevapYapragi = s.tur === "secim" ? "" : (s.gizli ?? s.kaynak?.kelime ?? "");
  /** Doğru tam cümle ve (Rusça/Arapça) okunuşu: geri bildirimde gösterilir. */
  const dogruCumle = s.cumle ?? (s.tur === "secim" ? `${kalip} ${s.secenekler[s.cevap]}` : s.cevaplar[0]!);
  /** Kalıpta yaprak ortada ya da başta olabilir ("…" ile): o zaman "Başlangıç" değil "İpucu" yazılır. */
  const ipucu = kalip.includes("…");
  const yapraklar = secim
    ? secilen === null
      ? []
      : [{ yer: 0, etiket: s.secenekler[secilen]! }]
    : [
        ...digerleri.map((etiket, i) => ({ yer: i + 1, etiket })),
        ...(geri?.ok ? [{ yer: 0, etiket: cevapYapragi }] : []),
      ];
  const kontrol = () => {
    if (bitti || s.tur === "secim") return;
    if (!cevap.trim())
      return setGeri({ t: konusma && !yazilabilir ? tx("Önce 🎙️ Söyle'ye bas.") : tx("Cümleni yaz.") });
    const ok = testCevabiDogruMu(s, [cevap, ...duyulan], konusma);
    setGeri(
      ok
        ? { ok, t: dogruCumle, o: s.okunus, m: tx("Doğru! +1 puan.") }
        : { ok, t: dogruCumle, o: s.okunus, m: tx("Doğru cevap"), n: s.neden },
    );
    bitir(ok, ok ? 1400 : 2600);
  };
  const soyleBasla = () => {
    const basladi = dinle(
      SES_DILLERI[dil] ?? dil,
      (alt) => {
        setDuyulan(alt);
        setCevap(alt[0] ?? "");
        setGeri({ t: tx("Duyduğum cümle kutuda. Doğruysa Kontrol et'e bas, değilse tekrar söyle.") });
      },
      (kod) => {
        setSesHatasi((h) => h + 1);
        setGeri({
          t: sesHatasi + 1 >= 2 ? tx("Ses yine alınamadı. Bu soruda cümleni yazabilirsin.") : tanimaHataMesaji(kod),
        });
      },
      () => setGeri({ t: tx("🎙️ Dinliyorum… şimdi söyle.") }),
    );
    setGeri({
      t: basladi ? tx("Mikrofon açılıyor…") : tx("Tarayıcın ses tanımayı desteklemiyor; cümleni yazabilirsin."),
    });
  };

  return (
    <div className="testo">
      <div className="top">
        <button className="btn ghost" onClick={onCik} aria-label={tx("Testten çık")}>
          ✕
        </button>
        <div className="bar">
          <i style={{ width: `${(n / toplam) * 100}%` }} />
        </div>
        <span className="chip">
          {n + 1}/{toplam}
        </span>
      </div>
      <div className="oyun2">
        <div className="o2-ust">
          <div className="rbadge">
            {tx(seviyeAdi)} <i>•</i> {tx("Soru")} {sorununSirasi}/3
          </div>
          <h2 className="gtitle">{secim ? tx("Çiçeği doldur") : konusma ? tx("Sesli cümle kur") : tx("Cümle kur")}</h2>
          <p className="gsub">
            {secim
              ? tx("Merkezdeki kalıba uygun ifadeyi seç.")
              : konusma
                ? dil === "en"
                  ? tx("Merkezdeki ipucuyla başlayan İngilizce cümleyi sesli söyle.")
                  : tx("Merkezdeki ipucuyla {dil} cümleyi sesli söyle.", { dil: tx(DILLER[dil]?.ad ?? dil) })
                : dil === "en"
                  ? tx("Merkezdeki ipucuyla başlayan İngilizce cümlenin tamamını yaz.")
                  : tx("Merkezdeki ipucuyla {dil} cümlenin tamamını yaz.", { dil: tx(DILLER[dil]?.ad ?? dil) })}
          </p>
          <div className="tcard">
            <div>
              <small>{tx("HEDEF ANLAM (TÜRKÇE)")}</small>
              <p data-testid="test-hedef">{s.tr}</p>
            </div>
          </div>
        </div>

        <div className="o2-cicek">
          {kalip.length > 22 && (
            <p className="kalip-serit" lang={dil} dir={yon}>
              <small>{tx("KALIP")}</small>
              {kalip} {!kalip.includes("…") && <span className="bosluk">…</span>}
            </p>
          )}
          <div className="flwr">
            <Cicek
              kalip={kalip}
              konu={`${tx("Seviye testi")} • ${tx(seviyeAdi)}`}
              konuDil={paket.kaynakDil}
              dil={dil}
              n={8}
              hedef={(secim && secilen === null) || (!secim && !geri?.ok) ? 0 : -1}
              yapraklar={yapraklar}
            />
          </div>
          <div className="fcard" aria-live="polite">
            {geri && (
              <div className={`fbox ${geri.ok ? "ok" : geri.ok === false ? "no" : ""}`}>
                <div>
                  <p
                    className="ft"
                    lang={geri.ok === undefined ? undefined : dil}
                    dir={geri.ok === undefined ? undefined : yon}
                  >
                    {geri.t}
                  </p>
                  {geri.o && (
                    <p className="fs" data-testid="test-okunus">
                      {geri.o}
                    </p>
                  )}
                  {geri.m && <p className="fs">{geri.m}</p>}
                  {geri.n && <p className="fs">{geri.n}</p>}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="o2-alt meadow">
          {s.tur === "secim" ? (
            <div className={uzun ? "ccards" : "crowns"} role="group" aria-label={tx("Seçenekler")}>
              {sira.map((i, yer) => {
                const v = s.secenekler[i]!;
                const durum = secilen === null ? "" : i === s.cevap ? " dogru" : secilen === i ? " wrong" : " soluk";
                return (
                  <button
                    key={i}
                    lang={dil}
                    disabled={bitti}
                    className={`${uzun ? "ccard" : "crown-pin"}${durum}`}
                    onClick={() => {
                      const ok = i === s.cevap;
                      setSecilen(i);
                      setGeri(
                        ok
                          ? { ok, t: s.cumle ?? `${kalip} ${v}`, o: s.okunus, m: tx("Doğru! +1 puan.") }
                          : { ok, t: dogruCumle, o: s.okunus, m: tx("Doğru cevap"), n: s.neden },
                      );
                      bitir(ok, ok ? 1300 : 2200);
                    }}
                  >
                    <span className="cn">{yer + 1}</span>
                    <span className="cw">{v}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="wpanel">
              <small>{konusma ? tx("KONUŞMA • CÜMLENİ SÖYLE") : tx("YAZMA • CÜMLENİ YAZ")}</small>
              <p>
                {ipucu ? tx("İpucu:") : tx("Başlangıç:")}{" "}
                <b lang={dil} dir={yon}>
                  {kalip.includes("…") ? kalip : `${kalip} …`}
                </b>
              </p>
              <input
                ref={girdi}
                dir={yon}
                inputMode={duzen && ekKlavyeAcik && yazilabilir ? "none" : undefined}
                className="in"
                id="answer"
                lang={dil}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-label={tx("Cümlen")}
                readOnly={!yazilabilir}
                placeholder={yazilabilir ? (kalip.includes("…") ? kalip : `${kalip} …`) : tx("🎙️ Söyle'ye bas")}
                value={cevap}
                onChange={(e) => {
                  setCevap(e.target.value);
                  setDuyulan([]);
                }}
                onKeyDown={(e) => e.key === "Enter" && kontrol()}
              />
              {yazilabilir && !bitti && duzen && ekKlavyeAcik && (
                <EkranKlavyesi duzen={duzen} dil={dil} girdi={girdi} />
              )}
              {yazilabilir && !bitti && dil === "tr" && <TurkceHarfSeridi girdi={girdi} />}
              <div className="row">
                {konusma && (
                  <button className="btn pink" disabled={bitti} onClick={soyleBasla}>
                    🎙️ {cevap ? tx("Tekrar söyle") : tx("Söyle")}
                  </button>
                )}
                <button className="btn" disabled={bitti} onMouseDown={odagiKoru} onClick={kontrol}>
                  {tx("Kontrol et")}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ProfilFormu({ kayit, duzenle, onKaydet }: { kayit: Kayit; duzenle: boolean; onKaydet: () => void }) {
  const p = kayit.profile;
  const [u, setU] = useState(p?.u ?? "");
  const [a, setA] = useState(p?.a ?? "");
  const [j, setJ] = useState(p?.j ?? "");
  const [hatalar, setHatalar] = useState<ProfilHatalari>({});
  const alan = (ad: keyof ProfilHatalari, etiket: string, deger: string, degis: (v: string) => void, ek: object) => (
    <>
      <input
        className="in"
        aria-label={etiket}
        placeholder={etiket}
        value={deger}
        aria-invalid={!!hatalar[ad]}
        aria-describedby={hatalar[ad] ? `hata-${ad}` : undefined}
        onChange={(e) => {
          degis(e.target.value);
          if (hatalar[ad]) setHatalar((h) => ({ ...h, [ad]: undefined }));
        }}
        {...ek}
      />
      {hatalar[ad] && (
        <div className="fb" id={`hata-${ad}`} role="alert">
          {hatalar[ad]}
        </div>
      )}
    </>
  );
  return (
    <>
      <h2 style={{ marginTop: 20 }}>{duzenle ? tx("Profilini düzenle") : tx("Tohumlarını sula")}</h2>
      <Logo boyut={110} />
      <p>{tx("Merhaba! Ben Pollangu. Senin adın ne?")}</p>
      {alan("u", tx("Kullanıcı adı"), u, setU, { maxLength: 24, autoComplete: "nickname" })}
      {alan("a", tx("Yaş"), a, setA, { type: "text", inputMode: "numeric", maxLength: 3 })}
      {alan("j", "Meslek", j, setJ, { maxLength: 40 })}
      <button
        className="btn"
        onClick={() => {
          const s = profilKontrol({ u, a, j });
          if (!s.tamam) return setHatalar(s.hatalar);
          guncelle((k) => ({ ...k, profile: s.profil }));
          onKaydet();
        }}
      >
        {duzenle ? tx("Kaydet") : tx("Hoş geldin!")}
      </button>
    </>
  );
}

function Bahce({
  paket,
  kayit,
  aktif,
  onSeviye,
  onKelimeler,
  orman,
}: {
  paket: PaketIskeleti;
  kayit: Kayit;
  aktif: number;
  onSeviye: (k: number) => void;
  onKelimeler: () => void;
  /** "Ormana gir" kartı (testi henüz yapılmamış kurs); yoksa null. */
  orman: { onGir: () => void; onGizle: () => void } | null;
}) {
  const kelime = tazeleOzeti(dilBahcesi(kayit.kelime ?? {}, paket.hedefDil), gunNo(new Date()));
  const tamCicek = (sv: number) =>
    paket.seviyeler[sv]!.kaliplar.filter((p) => kalipBitenSayisi(kayit, sv, p) === p.ogeler.length).length;
  const cicek = paket.seviyeler.reduce((t, _, i) => t + tamCicek(i), 0);
  const cicekToplam = paket.seviyeler.reduce((t, s) => t + s.kaliplar.length, 0);
  return (
    <div className="gwrap">
      <div className="scard">
        <Image className="spp" src="/img/cicek-maskot.svg" unoptimized alt="" width={92} height={92} />
        <div className="eyebrow">{tx("YOUR STORY • SENİN BAHÇEN")}</div>
        <h2>
          {tx("Merhaba")}
          {kayit.profile ? `, ${kayit.profile.u}` : ""}
          {tx("! Tohumlarını sulamaya hazır mısın?")}
        </h2>
        <p>{tx("Her doğru seçim çiçeğinin yapraklarını açar ve seni Tohum aşamasından Orman seviyesine taşır.")}</p>
        <div className="stats">
          <div className="st t1">
            <small>{tx("TOPLAM XP")}</small>
            <b>{kayit.xp}</b>
          </div>
          <div className="st t2">
            <small>{tx("SULAMA SERİSİ")}</small>
            <b>{kayit.streak?.n ?? 0}</b>
          </div>
          <div className="st t3">
            <small>{tx("AÇILAN ÇİÇEK")}</small>
            <b>
              {cicek} / {cicekToplam}
            </b>
          </div>
          <button type="button" className="st t4" onClick={onKelimeler} data-testid="bahce-kelimelerim">
            <Image src="/img/kelime/kelime-bahcem.svg" unoptimized alt="" width={54} height={54} />
            <small>{tx("KELİMELERİM")}</small>
            <b>{kelime.toplam}</b>
            <span>
              {kelime.toplam === 0
                ? tx("İlk çiçeğin açınca dolmaya başlar")
                : kelime.tekrar > 0
                  ? tx("{n} kelime tazelenmeyi bekliyor", { n: kelime.tekrar })
                  : tx("Hepsi taze")}
            </span>
            <i aria-hidden>›</i>
          </button>
        </div>
      </div>
      {orman && (
        <section className="orman-kart" data-testid="orman-karti" aria-label={tx("Ormana gir")}>
          <Image src="/img/seviye/orman.svg" alt="" width={72} height={72} unoptimized />
          <div>
            <small>{tx("SEVİYE TESTİ")}</small>
            <b>{tx("Bu dili zaten biliyor musun?")}</b>
            <p>
              {tx(
                "15 soruluk testle bildiğin seviyeleri aç. Test her kursta bir kez yapılır; ilerlemen silinmez, yalnız yeni seviyeler açılır.",
              )}
            </p>
            <div className="orman-kart-dg">
              <button className="btn sm" onClick={orman.onGir} data-testid="orman-gir">
                {tx("Ormana gir")}
              </button>
              <button className="btn sm ghost" onClick={orman.onGizle}>
                {tx("Gerek yok")}
              </button>
            </div>
          </div>
        </section>
      )}
      <div className="gwrap" data-testid="seviyeler" role="list">
        {paket.seviyeler.map((s, k) => {
          const acik = seviyeAcikMi(paket, kayit, k);
          const r = seviyeBitenSayisi(paket, kayit, k) / seviyeToplami(paket, k);
          const etkin = k === aktif && acik;
          return (
            <button
              key={s.ad}
              role="listitem"
              className={`stcard${etkin ? " act" : ""}${acik ? "" : " lock"}`}
              disabled={!acik}
              onClick={() => onSeviye(k)}
            >
              <Image
                className="stg"
                src={`/img/seviye/${SEVIYE_SVG[k] ?? "orman"}.svg`}
                alt=""
                width={62}
                height={62}
                unoptimized
              />
              <div className="sbody">
                <div className="sname">
                  {tx(s.ad)}
                  <small> • {s.cef}</small>
                  {etkin && <span className="badge">{tx("AKTİF")}</span>}
                </div>
                <p>
                  {acik
                    ? (SEVIYE_ACIKLAMA[paket.hedefDil] ?? SEVIYE_ACIKLAMA.en!)[k]
                    : tx("Önceki seviyenin %70'i bitince açılır")}
                </p>
                {acik && (
                  <>
                    <div className="sbar">
                      <i style={{ width: `${r * 100}%` }} />
                    </div>
                    <span className="scnt">
                      {tamCicek(k)}/{s.kaliplar.length} {tx("Çiçek")}
                    </span>
                  </>
                )}
              </div>
              {!acik && <Kilit />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Profil({
  paket,
  kayit,
  hesap,
  bulut,
  onCikti,
  onDuzenle,
  onDil,
  onSifirla,
  onKelimeler,
  onRozetler,
  onIstatistik,
  onDefter,
  onYenilikler,
  onAvatar,
  onLig,
}: {
  onKelimeler: () => void;
  onRozetler: () => void;
  onIstatistik: () => void;
  onDefter: () => void;
  onYenilikler: () => void;
  onAvatar: () => void;
  onLig: () => void;
  paket: PaketIskeleti;
  kayit: Kayit;
  hesap: OturumOzeti;
  bulut: BulutDurumu | null;
  onCikti: () => void;
  onDuzenle: () => void;
  onDil: () => void;
  onSifirla: () => void;
}) {
  const p = kayit.profile;
  const [kod, setKod] = useState<string | null>(null);
  const [geri, setGeri] = useState("");
  const biten = paket.seviyeler.reduce((t, _, i) => t + seviyeBitenSayisi(paket, kayit, i), 0);
  const toplam = paket.seviyeler.reduce((t, _, i) => t + seviyeToplami(paket, i), 0);
  const a = asama(kayit.xp);
  const kelime = tazeleOzeti(dilBahcesi(kayit.kelime ?? {}, paket.hedefDil), gunNo(new Date()));
  return (
    <div className="iki profil">
      <div className="iki-g">
        <button className="profil-avatar" onClick={onAvatar} data-testid="avatar-sec">
          <Avatar id={benimAvatarim(kayit)} boyut={120} etiket={tx("Avatarın")} />
          <span>{tx("Değiştir")}</span>
        </button>
        <h2>{p ? p.u : (hesap?.ad ?? tx("Misafir"))}</h2>
        <p className="sub">
          {p && (p.a || p.j)
            ? [p.a && tx("{a} yaş", { a: p.a }), p.j].filter(Boolean).join(" · ")
            : tx("Profilini oluştur")}
        </p>
        <div className="row">
          <span className="chip">
            {a.simge} {tx(a.ad)}
          </span>
          <span className="chip">
            {kayit.xp} {tx("XP")}
          </span>
          <span className="chip">
            {biten}/{toplam}
          </span>
          {kayit.streak?.n ? (
            <span className="chip">
              🔥 {kayit.streak.n} {tx("gün")}
            </span>
          ) : null}
        </div>
        <div className="row">
          <button className="btn sm" onClick={onDuzenle}>
            {p ? tx("Profili düzenle") : tx("Profil oluştur")}
          </button>
          <button className="btn sm pink" onClick={onDil}>
            {tx("Dil değiştir")}
          </button>
        </div>
        <button className="kb-profil kb-profil-kelime" onClick={onKelimeler} data-testid="kelime-bahcem-ac">
          <span className="kb-profil-ikon" aria-hidden>
            <Image src="/img/kelime/kelime-bahcem.svg" unoptimized alt="" width={52} height={52} />
          </span>
          <span>
            <small>{tx("MY VOCABULARY GARDEN")}</small>
            <b>{tx("Kelime Bahçem")}</b>
            {kelime.tekrar > 0 && (
              <i className="kb-profil-not">{tx("{n} kelime tazelenmeyi bekliyor", { n: kelime.tekrar })}</i>
            )}
          </span>
          <span className="kb-profil-say">
            <b>{kelime.toplam}</b>
            <small>{tx("kelime")}</small>
          </span>
        </button>
        <button className="kb-profil" onClick={onLig}>
          <span className="kb-profil-ikon" aria-hidden>
            🏔️
          </span>
          <span>
            <small>{tx("LEADERBOARD")}</small>
            <b>{tx("Lig ve sıralama")}</b>
          </span>
          <span className="kb-profil-say">
            <b>{kayit.lig?.g ? tx("Gizli") : tx("Açık")}</b>
            <small>{tx("görünürlük")}</small>
          </span>
        </button>
        <IstatistikKarti kayit={kayit} onAc={onIstatistik} />
        <DefterProfilKarti kayit={kayit} onAc={onDefter} />
        <RozetlerKarti kayit={kayit} onAc={onRozetler} />
        {hesap && <BildirimKarti uid={hesap.uid} />}
        {hesap && <EpostaIzniKarti uid={hesap.uid} />}
        {yenilikListesi(arayuzDili()).length > 0 && (
          <button className="kb-profil" onClick={onYenilikler} data-testid="yenilikler-ac">
            <span className="kb-profil-ikon" aria-hidden>
              ✨
            </span>
            <span>
              <small>{tx("WHAT'S NEW")}</small>
              <b>{tx("Yenilikler")}</b>
            </span>
            <span className="kb-profil-say">
              <b>
                {sonYenilik()
                  ? new Date(sonYenilik()!.id + "T12:00:00Z").toLocaleDateString(yerel(), {
                      day: "numeric",
                      month: "short",
                    })
                  : "–"}
              </b>
              <small>{tx("son")}</small>
            </span>
          </button>
        )}
      </div>
      <div className="iki-m">
        <div className="opt note">
          {hesap ? (
            <span>
              <b>{tx("{kim} ile giriş yaptın", { kim: hesap.eposta ?? hesap.ad ?? "" })}</b>
              <small>
                {bulut === "hata"
                  ? tx(
                      "İlerlemen şu an hesabına kaydedilemiyor; bu tarayıcıda saklanıyor. Sayfayı yenileyip tekrar dene.",
                    )
                  : bulut === "hazir"
                    ? tx(
                        "İlerlemen hesabına kaydediliyor. Başka bir cihazda giriş yapınca kaldığın yerden devam edersin.",
                      )
                    : tx("Hesabındaki ilerleme yükleniyor…")}
              </small>
            </span>
          ) : (
            <span>
              <b>{tx("Misafir modundasın")}</b>
              <small>
                {tx(
                  "İlerlemen yalnız bu cihazda saklanır; cihaz verisini silersen kaybolur. Hesap oluşturursan bu cihazdaki ilerlemen hesabına taşınır ve her cihazda kaldığın yerden devam edersin.",
                )}
              </small>
            </span>
          )}
        </div>
        {hesap ? (
          <CikisDugmesi className="btn mint" hazirla={cikisaHazirla} onCikti={onCikti} />
        ) : (
          <>
            <Link className="btn" href="/giris?devam=/app&kayit=1" data-testid="hesap-olustur">
              {tx("Hesap oluştur, ilerlemen kaybolmasın")}
            </Link>
            <Link className="btn mint" href="/giris?devam=/app">
              {tx("Hesabım var, giriş yap")}
            </Link>
            {/* Eski misafirler yedek koduyla cihaz taşıyabilsin diye küçük bağlantı olarak kalır. */}
            <p className="profil-yedek">
              <button
                type="button"
                onClick={() => {
                  const c = yedekKodu(kayit);
                  setKod(c);
                  navigator.clipboard?.writeText(c).then(
                    () => setGeri(tx("Kod kopyalandı. Güvenli bir yere kaydet.")),
                    () => setGeri(tx("Kodu seçip kopyala.")),
                  );
                }}
              >
                {tx("Yedek kodu al")}
              </button>
              {" · "}
              <button
                type="button"
                onClick={() => {
                  if (kod === null) {
                    setKod("");
                    return setGeri(tx('Kodu yapıştırıp tekrar "Yedekten yükle"ye bas.'));
                  }
                  const k = yedektenYukle(kod);
                  if (!k) return setGeri(tx("Kod geçersiz. Eksiksiz yapıştırdığından emin ol."));
                  kayitYaz(k);
                  setKod(null);
                  setGeri(tx("Yedek yüklendi."));
                }}
              >
                {tx("Yedekten yükle")}
              </button>
            </p>
            {kod !== null && (
              <textarea
                className="in"
                rows={3}
                aria-label={tx("Yedek kodu")}
                placeholder={tx("Yedek kodunu buraya yapıştır")}
                value={kod}
                onChange={(e) => setKod(e.target.value)}
                onFocus={(e) => e.target.select()}
                autoFocus
              />
            )}
            <div className="fb">{geri}</div>
          </>
        )}
        <button
          className="btn ghost"
          onClick={() => confirm(tx("Tüm ilerleme bu cihazdan silinecek. Emin misin?")) && onSifirla()}
        >
          {tx("İlerlemeyi sıfırla")}
        </button>
        {hesap && <HesapSilFormu hazirla={cikisaHazirla} dugmeSinifi="btn ghost" />}
        <p className="profil-yasal">
          <Link href="/gizlilik" data-testid="gizlilik-baglantisi">
            {tx("Gizlilik Politikası")}
          </Link>
          {" · "}
          <Link href="/hesap-sil">{tx("Hesap silme")}</Link>
        </p>
      </div>
    </div>
  );
}

"use client";

import { GirisSecimi, Karsilama, Tanitim } from "./Karsilama";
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
  TEST_SEVIYELERI,
  TEST_YORUMLARI,
  testCevabiDogruMu,
  testSeviyesi,
} from "@/lib/uygulama/seviyeTesti";
import { DILLER, karistir, SES_DILLERI } from "@/lib/uygulama/yardimci";
import {
  bulutaBaglan,
  cikisaHazirla,
  guncelle,
  donemOzetiHazirla,
  haftalikDenetimBekliyor,
  haftalikRozetDenetle,
  ozetGorulduMu,
  kayitYaz,
  kelimeleriEkle,
  sifirla,
  useKayit,
  type BulutDurumu,
} from "./depo";
import { KelimeBahcem, KelimeTekrar } from "./KelimeBahcem";
import { AniSatiri, OzetKarti, RozetKutlama, Rozetler, RozetlerKarti } from "./Rozetler";
import { gecmisLigGetir } from "./ligEylem";
import { ozetDonemi, type DonemOzeti } from "@/lib/rozet/ozet";
import { paketIskeletiYukle, sozlukYukle } from "./icerik";
import { dilBahcesi, islenenCicekler, tamamlananCicekler } from "@/lib/kelime/bahce";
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
import { BildirimKarti } from "./BildirimKarti";
import { gorulenYenilik, YenilikKarti, yenilikGoruldu } from "./Yenilikler";
import { sonYenilik, yenilikGosterilsinMi } from "@/lib/yenilik/yenilikler";
import { CikisDugmesi } from "@/app/giris/GirisFormu";
import { HesapSilFormu } from "@/app/hesap-sil/HesapSilFormu";
import { Avatar } from "./Avatar";
import { Istatistik, IstatistikKarti } from "./Istatistik";
import { AvatarSecici, benimAvatarim, Lig } from "./Lig";
import { KovanEkrani, SinavlarEkrani } from "./Kovan";
import { DefterProfilKarti, PetekDefteri, Zorlandiklarim } from "./PetekDefteri";
import { birKez, calistiBugun, cicekleriGor, olayGonder } from "@/lib/olcum/istemci";
import { YdsBahcesi, YdsCeldiriciAvi, YdsFlower, YdsHasat, YdsSoruTuru } from "./SinavBahcesi";

/** Hazır dil çiftleri (kaynak>hedef). Yeni dil: paketi `lib/icerik/paketler.ts`'e ekle, buraya da yaz. */
const HAZIR = new Set(["tr>en", "tr>es", "tr>de", "tr>fr", "tr>it", "tr>ar", "tr>ru"]);
const hazirMi = (dil: string) => HAZIR.has(`tr>${dil}`);
const ASAMA_GORSEL = ["seed", "sprout", "flower", "tree", "forest"];

/** Yalnız girişsiz kullanıcının gördüğü açılış ekranları. */
const GIRIS_ONCESI = new Set(["karsilama", "tanitim", "girisSecimi"]);

type Ekran =
  | { ad: "karsilama" }
  | { ad: "tanitim"; i: number }
  | { ad: "girisSecimi" }
  | { ad: "dil" }
  | { ad: "dal" }
  | { ad: "tohum" }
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
  | { ad: "kelimeTekrar" }
  | { ad: "kovan" }
  | { ad: "sinavlar" }
  | { ad: "yds" }
  | { ad: "ydsFlower"; no: number; tur: number; ogren?: boolean }
  | { ad: "ydsTur"; no: number; tur: number }
  | { ad: "ydsHasat" }
  | { ad: "ydsAv"; tur: number }
  | { ad: "defter" }
  | { ad: "zorlandiklarim" };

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
  defter: "kovan",
  zorlandiklarim: "kovan",
};

/** Yeni cihazda girişli kullanıcının bulut ilerlemesi için en fazla bu kadar beklenir. */
const BULUT_BEKLEME_MS = 8000;
const girisSonrasi = (k: Kayit): Ekran => (oncedenCalisti(k) ? { ad: "bahce" } : { ad: "dil" });

export function Uygulama({ paket: varsayilan }: { paket: PaketIskeleti }) {
  const kayit = useKayit();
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
    if (!hazirMi(dil)) return void guncelle((k) => kursDegistir(k, varsayilan.hedefDil));
    if (paket) return;
    let iptal = false;
    paketIskeletiYukle(`tr-${dil}`).then(
      (p) => !iptal && setPaketler((x) => ({ ...x, [dil]: p })),
      () => !iptal && setPaketHatasi(true),
    );
    return () => {
      iptal = true;
    };
  }, [kayit, dil, paket, varsayilan.hedefDil]);
  // Dil sayfasından gelen /app?dil=es: o dil seçili açılır (öbür dilin ilerlemesi saklı kalır).
  // Parametre bir kez işlenip adresten silinir; yenilemede tekrar geçiş olmaz.
  useEffect(() => {
    if (!kayit) return;
    const adres = new URL(location.href);
    const istenen = adres.searchParams.get("dil");
    if (istenen === null) return;
    adres.searchParams.delete("dil");
    history.replaceState(history.state, "", adres.pathname + adres.search + adres.hash);
    if (hazirMi(istenen) && istenen !== (kayit.lang || varsayilan.hedefDil)) guncelle((k) => kursDegistir(k, istenen));
  }, [kayit, varsayilan.hedefDil]);
  useKlavyeDuzeni();
  const [ekranSecimi, setEkran] = useState<Ekran | null>(null);
  const [svSecimi, setSv] = useState<number | null>(null);
  const [yardim, setYardim] = useState(false);
  const [avatarSec, setAvatarSec] = useState(false);
  const [tur, setTur] = useState(0);
  // Derin bağlantı /app?mod=kovan-yds: uygulama doğrudan YDS ana ekranında açılır (Kovan › Sınavlar › YDS).
  // Kayıt hazır olunca bir kez işlenip adresten silinir.
  useEffect(() => {
    if (!kayit) return;
    const adres = new URL(location.href);
    if (adres.searchParams.get("mod") !== "kovan-yds") return;
    adres.searchParams.delete("mod");
    history.replaceState(history.state, "", adres.pathname + adres.search + adres.hash);
    // Efekt içinde eşzamanlı setState yok: ekran bir sonraki adımda kurulur.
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

  // Kelime Bahçem: tamamlanan (8 yaprağı da açılmış) her çiçeğin kelimeleri bahçeye bir kez eklenir.
  // Daha önce tamamlanmış çiçekler de ilk açılışta eklenir. Sözlük yalnız eksik çiçek varsa indirilir.
  useEffect(() => {
    if (!kayit || !paket || paket.hedefDil !== (kayit.lang || "en")) return;
    const islenen = islenenCicekler(dilBahcesi(kayit.kelime ?? {}, paket.hedefDil));
    const eksik = tamamlananCicekler(paket, kayit.done, gunNo(new Date())).filter((c) => !islenen.has(c.id));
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
    const ligGerek = !!uid && (haftalikDenetimBekliyor() || ozetGerek);
    (ligGerek ? gecmisLigGetir() : Promise.resolve([])).then((lig) => {
      if (iptal) return;
      haftalikRozetDenetle(lig);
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
    const goster = zorla || (gorulen !== undefined && yenilikGosterilsinMi(gorulen, calisti));
    if (!goster && gorulen !== undefined && !calisti && sonYenilik()) yenilikGoruldu(sonYenilik()!.id);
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
            <div className="wordmark" role="img" aria-label="pollangu — Learn Naturally">
              <Image src="/img/cicek-maskot.svg" alt="" width={96} height={96} priority unoptimized />
              <b>pollangu</b>
            </div>
            {paketHatasi && (
              <>
                <p role="alert">Dersler yüklenemedi. İnternet bağlantını kontrol edip tekrar dene.</p>
                <button className="btn" onClick={() => location.reload()}>
                  Tekrar dene
                </button>
                <button className="btn ghost" onClick={() => guncelle((k) => kursDegistir(k, varsayilan.hedefDil))}>
                  {"İngilizce'ye dön"}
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
    if (e.ad === "oyun") birKez("ilk_cicek_basladi", kayit.lang || "en");
    else if (e.ad === "kovan") birKez("kovan_ilk");
    else if (e.ad === "yds") birKez("yds_ilk");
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
  // Çeldirici Avı: her açılış yeni sorularla baştan kurulur.
  const avaCik = () => {
    setTur((t) => t + 1);
    git({ ad: "ydsAv", tur: tur + 1 });
  };
  const misafir = () => {
    guncelle((k) => ({ ...k, guest: 1 }));
    git(girisSonrasi(kayit));
  };
  const sekme = SEKMELER[ekran.ad];
  const toplam = seviyeToplami(paket, sv);
  const seviye = paket.seviyeler[sv]!;
  const hedef = paket.hedefDil;
  const icerik = (() => {
    switch (ekran.ad) {
      case "karsilama":
        return <Karsilama onBasla={() => git({ ad: "tanitim", i: 0 })} onMisafir={misafir} />;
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
            onDevam={() => {
              setSv(null);
              git(oncedenCalisti(kayit) ? { ad: "bahce" } : { ad: "dal" });
            }}
          />
        );
      case "dal":
        return (
          <>
            <Logo />
            <div className="tag">Kendi yolunu seç</div>
            <h2>Ormana dalmaya hazır mısın?</h2>
            <div className="list">
              <button className="opt" onClick={() => git({ ad: "tohum" })}>
                <Image className="stg" src="/img/stage-seed-3.webp" alt="" width={64} height={64} />
                <span>
                  Tohum olarak başla<small>İlk kez mi öğreniyorsun? Sıfırdan başla.</small>
                </span>
              </button>
              {/* Seviye testi şimdilik yalnız İngilizce. */}
              {hedef === "en" && (
                <button className="opt" onClick={() => git({ ad: "testGiris" })}>
                  <Image className="stg" src="/img/stage-forest-3.webp" alt="" width={64} height={64} />
                  <span>
                    Ormana gir<small>15 soruluk testle seviyeni kanıtla.</small>
                  </span>
                </button>
              )}
            </div>
            <button className="btn ghost" onClick={() => git({ ad: "dil" })}>
              Geri
            </button>
          </>
        );
      case "tohum":
        return (
          <>
            <div className="bigcircle">
              <Image src="/img/stage-seed-3.webp" alt="" width={180} height={180} />
            </div>
            <h2>Tohum olarak başla</h2>
            <p>İlk kez öğreniyorsan en baştan başlayalım.</p>
            <div className="row">
              <button className="btn sm pink" onClick={() => git({ ad: "dal" })}>
                İptal
              </button>
              <button
                className="btn sm mint"
                onClick={() => {
                  setSv(0);
                  const k = paket.seviyeler[0]!.kaliplar.findIndex((p) => p.kalip === "I will");
                  oyna(k < 0 ? 0 : k, true);
                }}
              >
                Başla
              </button>
            </div>
          </>
        );
      case "testGiris":
        return (
          <div className="iki">
            <div className="iki-g">
              <div className="bigcircle orman">
                <Image src="/img/stage-forest-3.webp" alt="" width={180} height={180} priority />
              </div>
            </div>
            <div className="iki-m">
              <div className="tag">Seviye testi</div>
              <h2>Seviyeni keşfet</h2>
              <p>Kolaydan zora 15 soru: her seviyeden 3. Bildiğin seviyeler açılır.</p>
              <ul className="test-ozet">
                <li>
                  <b>15</b>soru
                </li>
                <li>
                  <b>3</b>konuşma
                </li>
                <li>
                  <b>~6</b>dakika
                </li>
              </ul>
              <div className="list">
                {[
                  ["🌱", "Tohum'dan Orman'a", "Her seviyeden 3 soru; sorular giderek zorlaşır."],
                  ["✍️", "Cümle kurma", "Seçmenin yanında cümleyi kendin yazarsın."],
                  ["🎙️", "3 konuşma sorusu", "Cümleyi mikrofona sesli söylersin."],
                  [
                    "🔓",
                    "Seviye nasıl açılır?",
                    `Bir seviyenin 3 sorusundan en az ${GECME_SINIRI}'sini, en az biri yazma ya da konuşma olmak üzere doğru yap.`,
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
              <p className="sub">Süre sınırı yok. Elinden geleni yap.</p>
              <button className="btn" onClick={() => git({ ad: "test", n: 0, dogrular: [] })}>
                Teste başla →
              </button>
              <button className="btn ghost" onClick={() => git({ ad: "dal" })}>
                Geri
              </button>
            </div>
          </div>
        );
      case "test":
        return (
          <TestSorusu
            key={ekran.n}
            n={ekran.n}
            dil={hedef}
            paket={paket}
            onCik={() => git({ ad: "testGiris" })}
            onSonraki={(dogru) => {
              const dogrular = [...ekran.dogrular, dogru];
              if (ekran.n + 1 < SEVIYE_TESTI.length) git({ ad: "test", n: ekran.n + 1, dogrular });
              else {
                const lv = testSeviyesi(dogrular);
                guncelle((k) => ({
                  ...k,
                  placementScore: dogrular.filter(Boolean).length,
                  placementLevel: Math.max(Number.isInteger(k.placementLevel) ? k.placementLevel! : 0, lv),
                  placementAt: new Date().toISOString(),
                }));
                git({ ad: "testSonuc", dogrular });
              }
            }}
          />
        );
      case "testSonuc": {
        const lv = testSeviyesi(ekran.dogrular);
        const usta = kanitlananSeviye(ekran.dogrular) === TEST_SEVIYELERI.length;
        const sonuclar = seviyeSonuclari(ekran.dogrular);
        const puan = ekran.dogrular.filter(Boolean).length;
        const ad = paket.seviyeler.map((s) => s.ad);
        return (
          <div className="iki sonuc">
            <div className="iki-g">
              <div className="sonuc-sahne">
                <span className="sonuc-hale" aria-hidden />
                <Image
                  className="sonuc-gorsel"
                  src={`/img/stage-${ASAMA_GORSEL[lv]}-3.webp`}
                  alt=""
                  width={220}
                  height={220}
                  priority
                />
                <div className="sonuc-puan">
                  <b>{puan}</b>/{SEVIYE_TESTI.length}
                </div>
              </div>
            </div>
            <div className="iki-m">
              <div className="tag">Test tamamlandı</div>
              <h2>{ad[lv]} seviyesindesin!</h2>
              <p>{usta ? ORMAN_USTASI : TEST_YORUMLARI[lv]}</p>
              <ol className="sonuc-yol" aria-label="Seviyeler">
                {paket.seviyeler.map((s, i) => (
                  <li key={s.ad} className={i <= lv ? "acik" : ""}>
                    <Image
                      src={`/img/stage-${ASAMA_GORSEL[i]}-${i <= lv ? 3 : 1}.webp`}
                      alt=""
                      width={64}
                      height={64}
                    />
                    <b>{s.ad}</b>
                    <small>{i <= lv ? s.cef : "🔒 Kilitli"}</small>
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
                Seviyen kaydedildi. Seviyene kadar her bölümün ilk çiçeği açık; bölümdeki sıradaki çiçek, öncekini dört
                beceriyle açtırınca açılır.
              </p>
              <button className="btn" onClick={() => git({ ad: "bahce" })}>
                Yolculuğuma başla →
              </button>
              <button className="btn ghost" onClick={() => git({ ad: "test", n: 0, dogrular: [] })}>
                Testi tekrar çöz
              </button>
            </div>
          </div>
        );
      }
      case "tebrik":
        return (
          <>
            <h2 style={{ marginTop: 20 }}>Tebrikler!</h2>
            <div className="bigcircle">
              <Image src="/img/stage-seed-3.webp" alt="" width={180} height={180} />
            </div>
            <h2>Sen bir tohumsun</h2>
            <button className="btn" onClick={() => git({ ad: "profilForm", duzenle: false })}>
              Profil oluştur
            </button>
            <button className="btn mint" onClick={() => git({ ad: "bahce" })}>
              Sonra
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
        return <Bahce paket={paket} kayit={kayit} aktif={sv} onSeviye={(k) => (setSv(k), git({ ad: "seviye" }))} />;
      case "seviye":
        return (
          <div className="gwrap">
            <button className="gback" onClick={() => git({ ad: "bahce" })}>
              ‹ Bahçe
            </button>
            <h2 className="lvh">
              {seviye.ad} • {seviye.cef}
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
                            title="Bir süredir tekrar etmedin: yapraklarının yarısını sula, canlansın"
                          >
                            {taze === "soldu" ? "🥀 Soldu · " : "💧 Susadı · "}
                          </span>
                        )}
                        {d.tam ? "Tam açtı ✨ " : d.acti ? "Açtı · " : ""}
                        {d.toplam}/{d.enFazla} XP
                        <span className="gp-noktalar" aria-hidden>
                          {d.beceriler.map((b) => (
                            <i
                              key={b.beceri}
                              className={b.tamam ? "on" : b.puan ? "yarim" : ""}
                              title={BECERI_ADI[b.beceri]}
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
          <Suspense key={ekran.tur} fallback={<p className="sub">Çiçek hazırlanıyor…</p>}>
            <OyunYukleyici
              paket={paket}
              kayit={kayit}
              sv={sv}
              k={ekran.k}
              ilk={ekran.ilk}
              onIlkBitti={() => git({ ad: "tebrik" })}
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
          <Suspense fallback={<p className="sub">Petek Defteri hazırlanıyor…</p>}>
            <PetekDefteri
              kayit={kayit}
              onGeri={() => git({ ad: "kovan" })}
              onFlower={(no) => ydsGit("ydsFlower", no, true)}
              onZorlandiklarim={() => git({ ad: "zorlandiklarim" })}
            />
          </Suspense>
        );
      case "zorlandiklarim":
        return (
          <Suspense fallback={<p className="sub">Zorlandıklarım hazırlanıyor…</p>}>
            <Zorlandiklarim kayit={kayit} onGeri={() => git({ ad: "defter" })} />
          </Suspense>
        );
      case "sinavlar":
        return <SinavlarEkrani onGeri={() => git({ ad: "kovan" })} onYds={() => git({ ad: "yds" })} />;
      case "yds":
        return (
          <Suspense fallback={<p className="sub">YDS Bahçesi hazırlanıyor…</p>}>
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
          <Suspense key={ekran.tur} fallback={<p className="sub">Flower hazırlanıyor…</p>}>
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
          <Suspense key={ekran.tur} fallback={<p className="sub">Sorular hazırlanıyor…</p>}>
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
          <Suspense key={ekran.tur} fallback={<p className="sub">Av hazırlanıyor…</p>}>
            <YdsCeldiriciAvi kayit={kayit} onTekrar={avaCik} onGeri={() => git({ ad: "yds" })} />
          </Suspense>
        );
      case "ydsHasat":
        return (
          <Suspense fallback={<p className="sub">Hasat hazırlanıyor…</p>}>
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
        return <KelimeTekrar paket={paket} kayit={kayit} onBitti={() => git({ ad: "kelimeler" })} />;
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
            onDil={() => git({ ad: "dil" })}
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
            <button className="hud-brand" aria-label="Bahçe" onClick={() => git({ ad: "bahce" })}>
              <Image src="/img/cicek-maskot.svg" unoptimized alt="" width={40} height={40} />
              <div>
                <b>pollangu</b>
                <i>LEARN NATURALLY</i>
                <small>
                  {seviye.ad} • {seviye.cef}
                </small>
              </div>
            </button>
            <div className="hud-r">
              <span className="hchip gold" title="Sulama serisi">
                💧<b data-testid="seri">{kayit.streak?.n ?? 0}</b>
              </span>
              <span className="hchip" title="Bahçe puanı">
                ☀️<b data-testid="xp">{kayit.xp}</b>
              </span>
              <button
                className="hbtn"
                title="Otomatik sesli okuma"
                onClick={() => guncelle((k) => ({ ...k, auto: k.auto === false }))}
              >
                {kayit.auto === false ? "🔇" : "🔊"}
              </button>
              <button className="hbtn" title="Rehber" onClick={() => setYardim(true)}>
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
              ["kovan", "/img/kovan/kovan-sekme.svg", "Kovan", () => git({ ad: "kovan" })],
              ["bugun", "/img/nv-bugun.svg", "Bugün", () => git({ ad: "bugun" })],
              ["bahce", "/img/cicek-maskot.svg", "Bahçe", () => git({ ad: "bahce" })],
              ["lig", "/img/nv-lig.svg", "Lig", () => git({ ad: "lig" })],
              ["profil", "/img/cicek-maskot.svg", "Profil", () => git({ ad: "profil" })],
            ] as const
          ).map(([s, img, ad, f]) => (
            <button
              key={s}
              className={`${s === sekme ? "on" : ""}${s === "bahce" ? " merkez" : ""}`.trim()}
              onClick={f}
              data-testid={`nav-${s}`}
            >
              <Image src={img} alt="" width={26} height={26} unoptimized={img.endsWith(".svg")} />
              {ad}
            </button>
          ))}
        </nav>
      )}
      <RozetKutlama />
      {ozet && <OzetKarti ozet={ozet} onKapat={() => setOzet(null)} />}
      {!ozet && yenilik && <YenilikKarti tumu={yenilik === "tumu"} onKapat={() => setYenilik(null)} />}
      {avatarSec && <AvatarSecici kayit={kayit} onKapat={() => setAvatarSec(false)} />}
      {yardim && (
        <div className="uyg-modal" onClick={(e) => e.target === e.currentTarget && setYardim(false)}>
          <div className="mc" role="dialog" aria-modal="true" aria-label="Pollangu Rehberi">
            <Image src="/img/cicek-maskot.svg" unoptimized alt="" width={80} height={80} style={{ margin: "0 auto" }} />
            <h2>Pollangu Rehberi</h2>
            <p>
              Merkezdeki kalıbın etrafındaki yaprakları doldur: önce dinle, sonra oku, yaz ve en sonunda söyle. Doğru
              cevap Dinlemede +5, Okumada +10, Yazmada +15, Konuşmada +20 XP kazandırır. Yanlış cevap bunun yarısını
              götürür; ikinci denemede doğru yarım XP verir. Arka arkaya 3 doğruya +5 bonus!
            </p>
            <p>
              <b>Çiçeği açtır:</b> sonraki çiçeğe geçmek için çiçek 400 puanın en az 280&apos;ine ulaşmalı; puanın hangi
              beceriden geldiği fark etmez. 360&apos;ı geçersen çiçek tam açar: +20 bonus!
            </p>
            <p>
              <b>Seri ve dondurma:</b> her gün bir yaprak sulamak serini büyütür. Bir gün kaçırırsan 🧊 seri dondurma o
              günü kendiliğinden kapatır (7 günde bir). Tamamlanan çiçekler 7 gün tekrar edilmezse susar 💧,
              yapraklarının yarısını sulayınca canlanır.
            </p>
            <p>
              <b>Dinleme</b>: duyduğunu seç. <b>Okuma</b>: kelimeyi seç. <b>Yazma</b>: cümleyi yaz. <b>Konuşma</b>:
              cümleyi söyle. Klavyede 1-8 kelime seçer, R cümleyi tekrar dinletir.
            </p>
            <button className="btn" onClick={() => setYardim(false)}>
              Anladım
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

function Logo({ boyut }: { boyut?: number }) {
  return (
    <div className="logo" style={boyut ? { width: boyut, height: boyut } : undefined}>
      <Image className="brand-flower" src="/img/cicek-maskot.svg" unoptimized alt="Pollangu" width={150} height={150} />
    </div>
  );
}

const Kilit = () => <Image className="ico dk" src="/img/i_l.webp" alt="Kilitli" width={22} height={22} />;

function Bayrak({ k }: { k: string }) {
  const b = DILLER[k]?.bayrak;
  return b ? (
    <Image className="flag" src={`/img/flag-${b}.webp`} alt="" width={46} height={30} />
  ) : (
    <span className={`flag fl-${k}`} />
  );
}

function DilSecimi({ kayit, onDevam }: { kayit: Kayit; onDevam: () => void }) {
  const [ana, setAna] = useState(kayit.native ?? "tr");
  const [hedef, setHedef] = useState(kayit.lang || "en");
  const [acik, setAcik] = useState<"n" | "t" | null>(null);
  const hazir = HAZIR.has(`${ana}>${hedef}`);
  const hazirlar = [...HAZIR].filter((c) => c.startsWith(`${ana}>`)).map((c) => DILLER[c.split(">")[1]!]?.ad);
  const sec = (k: string) => {
    if (acik === "n") {
      setAna(k);
      if (hedef === k) setHedef(Object.keys(DILLER).find((x) => x !== k)!);
    } else setHedef(k);
    setAcik(null);
  };
  const hap = (r: "n" | "t", k: string, etiket: string) => (
    <>
      <div className="lbl">{etiket}</div>
      <button className="pill" aria-expanded={acik === r} onClick={() => setAcik(acik === r ? null : r)}>
        <span className="chev">{acik === r ? "⌃" : "⌄"}</span>
        <Bayrak k={k} />
        <span>{DILLER[k]?.ad}</span>
        <Image className="ico dk" src="/img/i_o.webp" alt="" width={22} height={22} />
      </button>
      {acik === r && (
        <div className="llist">
          {Object.keys(DILLER)
            .filter((x) => r === "n" || x !== ana)
            .map((x) => (
              <button key={x} className={`lrow${x === (r === "n" ? ana : hedef) ? " sel" : ""}`} onClick={() => sec(x)}>
                <Bayrak k={x} />
                <span>{DILLER[x]!.ad}</span>
              </button>
            ))}
        </div>
      )}
    </>
  );
  return (
    <>
      <Image className="pp" src="/img/cicek-maskot.svg" unoptimized alt="" width={130} height={130} />
      <h2>Dilini seç</h2>
      {hap("n", ana, "Ana dilim")}
      {hap("t", hedef, "Öğrenmek istediğim dil")}
      {!hazir && (
        <p className="sub">
          Bu dil çifti yakında geliyor.{" "}
          {hazirlar.length ? `Şimdilik ${DILLER[ana]?.ad} → ${hazirlar.join(", ")} hazır.` : ""}
        </p>
      )}
      <button
        className="btn"
        disabled={!hazir}
        onClick={() => {
          // Dil değişince öbür dilin ilerlemesi saklanır, geri dönünce aynen gelir.
          guncelle((k) => ({ ...kursDegistir(k, hedef), native: ana }));
          olayGonder("dil_secti", hedef);
          onDevam();
        }}
      >
        Devam et
      </button>
    </>
  );
}

function TestSorusu({
  n,
  dil,
  paket,
  onSonraki,
  onCik,
}: {
  n: number;
  dil: string;
  paket: PaketIskeleti;
  onSonraki: (dogru: boolean) => void;
  onCik: () => void;
}) {
  const s = SEVIYE_TESTI[n]!;
  const toplam = SEVIYE_TESTI.length;
  const [sira] = useState(() => (s.tur === "secim" ? karistir(s.secenekler.map((_, i) => i)) : []));
  const [secilen, setSecilen] = useState<number | null>(null);
  const [cevap, setCevap] = useState("");
  /** Konuşmada tanıyıcının verdiği olası metinler; hepsi denenir. */
  const [duyulan, setDuyulan] = useState<string[]>([]);
  /** Konuşma sorusunda yazmaya yalnız ses tanıma yoksa ya da iki kez ses alınamazsa izin verilir. */
  const [sesHatasi, setSesHatasi] = useState(0);
  const [sesVar] = useState(() => tanimaVarMi());
  const [geri, setGeri] = useState<{ ok?: boolean; t: string; m?: string } | null>(null);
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
  const sorununSirasi = SEVIYE_TESTI.slice(0, n).filter((x) => x.seviye === s.seviye).length + 1;
  // Yazma/konuşmada çiçeğin öbür yaprakları (cevap hariç) ipucu olarak çevrede durur; hedef yaprak boştur.
  const digerleri =
    paket.seviyeler[s.seviye]?.kaliplar
      .find((k) => k.kalip === s.kaynak.kalip)
      ?.ogeler.map((o) => o.kelime)
      .filter((k) => k !== s.kaynak.kelime)
      .slice(0, 7) ?? [];
  const yapraklar = secim
    ? secilen === null
      ? []
      : [{ yer: 0, etiket: s.secenekler[secilen]! }]
    : [
        ...digerleri.map((etiket, i) => ({ yer: i + 1, etiket })),
        ...(geri?.ok ? [{ yer: 0, etiket: s.kaynak.kelime }] : []),
      ];
  const kontrol = () => {
    if (bitti || s.tur === "secim") return;
    if (!cevap.trim()) return setGeri({ t: konusma && !yazilabilir ? "Önce 🎙️ Söyle'ye bas." : "Cümleni yaz." });
    const ok = testCevabiDogruMu(s, [cevap, ...duyulan], konusma);
    setGeri(ok ? { ok, t: s.cevaplar[0]!, m: "Doğru! +1 puan." } : { ok, t: s.cevaplar[0]!, m: "Doğru cevap" });
    bitir(ok, ok ? 1400 : 2600);
  };
  const soyleBasla = () => {
    const basladi = dinle(
      SES_DILLERI[dil] ?? dil,
      (alt) => {
        setDuyulan(alt);
        setCevap(alt[0] ?? "");
        setGeri({ t: "Duyduğum cümle kutuda. Doğruysa Kontrol et'e bas, değilse tekrar söyle." });
      },
      (kod) => {
        setSesHatasi((h) => h + 1);
        setGeri({
          t: sesHatasi + 1 >= 2 ? "Ses yine alınamadı. Bu soruda cümleni yazabilirsin." : tanimaHataMesaji(kod),
        });
      },
      () => setGeri({ t: "🎙️ Dinliyorum… şimdi söyle." }),
    );
    setGeri({ t: basladi ? "Mikrofon açılıyor…" : "Tarayıcın ses tanımayı desteklemiyor; cümleni yazabilirsin." });
  };

  return (
    <div className="testo">
      <div className="top">
        <button className="btn ghost" onClick={onCik} aria-label="Testten çık">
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
            {seviyeAdi} <i>•</i> Soru {sorununSirasi}/3
          </div>
          <h2 className="gtitle">{secim ? "Çiçeği doldur" : konusma ? "Sesli cümle kur" : "Cümle kur"}</h2>
          <p className="gsub">
            {secim
              ? "Merkezdeki kalıba uygun ifadeyi seç."
              : konusma
                ? "Merkezdeki ipucuyla başlayan İngilizce cümleyi sesli söyle."
                : "Merkezdeki ipucuyla başlayan İngilizce cümlenin tamamını yaz."}
          </p>
          <div className="tcard">
            <div>
              <small>HEDEF ANLAM (TÜRKÇE)</small>
              <p data-testid="test-hedef">{s.tr}</p>
            </div>
          </div>
        </div>

        <div className="o2-cicek">
          {kalip.length > 22 && (
            <p className="kalip-serit" lang={dil}>
              <small>KALIP</small>
              {kalip} <span className="bosluk">…</span>
            </p>
          )}
          <div className="flwr">
            <Cicek
              kalip={kalip}
              konu={`Seviye testi • ${seviyeAdi}`}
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
                  <p className="ft" lang={geri.ok === undefined ? undefined : dil}>
                    {geri.t}
                  </p>
                  {geri.m && <p className="fs">{geri.m}</p>}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="o2-alt meadow">
          {s.tur === "secim" ? (
            <div className={uzun ? "ccards" : "crowns"} role="group" aria-label="Seçenekler">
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
                          ? { ok, t: `${kalip} ${v}`, m: "Doğru! +1 puan." }
                          : { ok, t: `${kalip} ${s.secenekler[s.cevap]}`, m: "Doğru cevap" },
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
              <small>{konusma ? "KONUŞMA • CÜMLENİ SÖYLE" : "YAZMA • CÜMLENİ YAZ"}</small>
              <p>
                Başlangıç: <b lang={dil}>{kalip} …</b>
              </p>
              <input
                className="in"
                id="answer"
                lang={dil}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-label="Cümlen"
                readOnly={!yazilabilir}
                placeholder={yazilabilir ? `${kalip} …` : "🎙️ Söyle'ye bas"}
                value={cevap}
                onChange={(e) => {
                  setCevap(e.target.value);
                  setDuyulan([]);
                }}
                onKeyDown={(e) => e.key === "Enter" && kontrol()}
              />
              <div className="row">
                {konusma && (
                  <button className="btn pink" disabled={bitti} onClick={soyleBasla}>
                    🎙️ {cevap ? "Tekrar söyle" : "Söyle"}
                  </button>
                )}
                <button className="btn" disabled={bitti} onMouseDown={odagiKoru} onClick={kontrol}>
                  Kontrol et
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
      <h2 style={{ marginTop: 20 }}>{duzenle ? "Profilini düzenle" : "Tohumlarını sula"}</h2>
      <Logo boyut={110} />
      <p>Merhaba! Ben Pollangu. Senin adın ne?</p>
      {alan("u", "Kullanıcı adı", u, setU, { maxLength: 24, autoComplete: "nickname" })}
      {alan("a", "Yaş", a, setA, { type: "text", inputMode: "numeric", maxLength: 3 })}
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
        {duzenle ? "Kaydet" : "Hoş geldin!"}
      </button>
    </>
  );
}

function Bahce({
  paket,
  kayit,
  aktif,
  onSeviye,
}: {
  paket: PaketIskeleti;
  kayit: Kayit;
  aktif: number;
  onSeviye: (k: number) => void;
}) {
  const tamCicek = (sv: number) =>
    paket.seviyeler[sv]!.kaliplar.filter((p) => kalipBitenSayisi(kayit, sv, p) === p.ogeler.length).length;
  const cicek = paket.seviyeler.reduce((t, _, i) => t + tamCicek(i), 0);
  const cicekToplam = paket.seviyeler.reduce((t, s) => t + s.kaliplar.length, 0);
  return (
    <div className="gwrap">
      <div className="scard">
        <Image className="spp" src="/img/cicek-maskot.svg" unoptimized alt="" width={92} height={92} />
        <div className="eyebrow">YOUR STORY • SENİN BAHÇEN</div>
        <h2>Merhaba{kayit.profile ? `, ${kayit.profile.u}` : ""}! Tohumlarını sulamaya hazır mısın?</h2>
        <p>Her doğru seçim çiçeğinin yapraklarını açar ve seni Tohum aşamasından Orman seviyesine taşır.</p>
        <div className="stats">
          <div className="st t1">
            <small>TOPLAM XP</small>
            <b>{kayit.xp}</b>
          </div>
          <div className="st t2">
            <small>SULAMA SERİSİ</small>
            <b>{kayit.streak?.n ?? 0}</b>
          </div>
          <div className="st t3">
            <small>AÇILAN ÇİÇEK</small>
            <b>
              {cicek} / {cicekToplam}
            </b>
          </div>
        </div>
      </div>
      <div className="gwrap" data-testid="seviyeler" role="list">
        {paket.seviyeler.map((s, k) => {
          const acik = seviyeAcikMi(paket, kayit, k);
          const r = seviyeBitenSayisi(paket, kayit, k) / seviyeToplami(paket, k);
          const v = r < 0.34 ? 1 : r < 0.67 ? 2 : 3;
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
                src={`/img/stage-${ASAMA_GORSEL[k] ?? "forest"}-${acik ? v : 1}.webp`}
                alt=""
                width={62}
                height={62}
              />
              <div className="sbody">
                <div className="sname">
                  {s.ad}
                  <small> • {s.cef}</small>
                  {etkin && <span className="badge">AKTİF</span>}
                </div>
                <p>
                  {acik
                    ? (SEVIYE_ACIKLAMA[paket.hedefDil] ?? SEVIYE_ACIKLAMA.en!)[k]
                    : "Önceki seviyenin %70'i bitince açılır"}
                </p>
                {acik && (
                  <>
                    <div className="sbar">
                      <i style={{ width: `${r * 100}%` }} />
                    </div>
                    <span className="scnt">
                      {tamCicek(k)}/{s.kaliplar.length} Çiçek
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
  return (
    <div className="iki profil">
      <div className="iki-g">
        <button className="profil-avatar" onClick={onAvatar} data-testid="avatar-sec">
          <Avatar id={benimAvatarim(kayit)} boyut={120} etiket="Avatarın" />
          <span>Değiştir</span>
        </button>
        <h2>{p ? p.u : (hesap?.ad ?? "Misafir")}</h2>
        <p className="sub">
          {p && (p.a || p.j) ? [p.a && `${p.a} yaş`, p.j].filter(Boolean).join(" · ") : "Profilini oluştur"}
        </p>
        <div className="row">
          <span className="chip">
            {a.simge} {a.ad}
          </span>
          <span className="chip">{kayit.xp} XP</span>
          <span className="chip">
            {biten}/{toplam}
          </span>
          {kayit.streak?.n ? <span className="chip">🔥 {kayit.streak.n} gün</span> : null}
        </div>
        <div className="row">
          <button className="btn sm" onClick={onDuzenle}>
            {p ? "Profili düzenle" : "Profil oluştur"}
          </button>
          <button className="btn sm pink" onClick={onDil}>
            Dil değiştir
          </button>
        </div>
        <button className="kb-profil" onClick={onLig}>
          <span className="kb-profil-ikon" aria-hidden>
            🏔️
          </span>
          <span>
            <small>LEADERBOARD</small>
            <b>Lig ve sıralama</b>
          </span>
          <span className="kb-profil-say">
            <b>{kayit.lig?.g ? "Gizli" : "Açık"}</b>
            <small>görünürlük</small>
          </span>
        </button>
        <IstatistikKarti kayit={kayit} onAc={onIstatistik} />
        <DefterProfilKarti kayit={kayit} onAc={onDefter} />
        <RozetlerKarti kayit={kayit} onAc={onRozetler} />
        {hesap && <BildirimKarti uid={hesap.uid} />}
        <button className="kb-profil" onClick={onYenilikler} data-testid="yenilikler-ac">
          <span className="kb-profil-ikon" aria-hidden>
            ✨
          </span>
          <span>
            <small>WHAT&apos;S NEW</small>
            <b>Yenilikler</b>
          </span>
          <span className="kb-profil-say">
            <b>
              {sonYenilik()
                ? new Date(sonYenilik()!.id + "T12:00:00Z").toLocaleDateString("tr-TR", {
                    day: "numeric",
                    month: "short",
                  })
                : "–"}
            </b>
            <small>son</small>
          </span>
        </button>
        <button className="kb-profil" onClick={onKelimeler} data-testid="kelime-bahcem-ac">
          <span className="kb-profil-ikon" aria-hidden>
            🌱
          </span>
          <span>
            <small>MY VOCABULARY GARDEN</small>
            <b>Kelime Bahçem</b>
          </span>
          <span className="kb-profil-say">
            <b>{Object.keys(dilBahcesi(kayit.kelime ?? {}, paket.hedefDil)).length}</b>
            <small>kelime</small>
          </span>
        </button>
      </div>
      <div className="iki-m">
        <div className="opt note">
          {hesap ? (
            <span>
              <b>{hesap.eposta ?? hesap.ad} ile giriş yaptın</b>
              <small>
                {bulut === "hata"
                  ? "İlerlemen şu an hesabına kaydedilemiyor; bu tarayıcıda saklanıyor. Sayfayı yenileyip tekrar dene."
                  : bulut === "hazir"
                    ? "İlerlemen hesabına kaydediliyor. Başka bir cihazda giriş yapınca kaldığın yerden devam edersin."
                    : "Hesabındaki ilerleme yükleniyor…"}
              </small>
            </span>
          ) : (
            <span>
              <b>Misafir modundasın</b>
              <small>
                İlerlemen yalnız bu cihazda saklanır; cihaz verisini silersen kaybolur. Hesap oluşturursan bu cihazdaki
                ilerlemen hesabına taşınır ve her cihazda kaldığın yerden devam edersin.
              </small>
            </span>
          )}
        </div>
        {hesap ? (
          <CikisDugmesi className="btn mint" hazirla={cikisaHazirla} onCikti={onCikti} />
        ) : (
          <>
            <Link className="btn" href="/giris?devam=/app&kayit=1" data-testid="hesap-olustur">
              Hesap oluştur, ilerlemen kaybolmasın
            </Link>
            <Link className="btn mint" href="/giris?devam=/app">
              Hesabım var, giriş yap
            </Link>
            {/* Eski misafirler yedek koduyla cihaz taşıyabilsin diye küçük bağlantı olarak kalır. */}
            <p className="profil-yedek">
              <button
                type="button"
                onClick={() => {
                  const c = yedekKodu(kayit);
                  setKod(c);
                  navigator.clipboard?.writeText(c).then(
                    () => setGeri("Kod kopyalandı. Güvenli bir yere kaydet."),
                    () => setGeri("Kodu seçip kopyala."),
                  );
                }}
              >
                Yedek kodu al
              </button>
              {" · "}
              <button
                type="button"
                onClick={() => {
                  if (kod === null) {
                    setKod("");
                    return setGeri('Kodu yapıştırıp tekrar "Yedekten yükle"ye bas.');
                  }
                  const k = yedektenYukle(kod);
                  if (!k) return setGeri("Kod geçersiz. Eksiksiz yapıştırdığından emin ol.");
                  kayitYaz(k);
                  setKod(null);
                  setGeri("Yedek yüklendi.");
                }}
              >
                Yedekten yükle
              </button>
            </p>
            {kod !== null && (
              <textarea
                className="in"
                rows={3}
                aria-label="Yedek kodu"
                placeholder="Yedek kodunu buraya yapıştır"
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
          onClick={() => confirm("Tüm ilerleme bu cihazdan silinecek. Emin misin?") && onSifirla()}
        >
          İlerlemeyi sıfırla
        </button>
        {hesap && <HesapSilFormu hazirla={cikisaHazirla} dugmeSinifi="btn ghost" />}
        <p className="profil-yasal">
          <Link href="/gizlilik" data-testid="gizlilik-baglantisi">
            Gizlilik Politikası
          </Link>
          {" · "}
          <Link href="/hesap-sil">Hesap silme</Link>
        </p>
      </div>
    </div>
  );
}

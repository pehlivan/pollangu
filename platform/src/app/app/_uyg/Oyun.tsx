"use client";

import { arayuzDili, tx, yerel } from "@/lib/arayuz/dil";
import Image from "next/image";
import { IlerlemeKaydet } from "./IlerlemeKaydet";
import { use, useEffect, useRef, useState, type DragEvent } from "react";
import { grupBasligi, ilerlemeAnahtari, kalipGosterimi, tamCumle } from "@/lib/icerik/yardimci";
import type { PaketIskeleti, Seviye } from "@/lib/icerik/sema";
import { cevapDogruMu, yaprakCevabiDogruMu } from "@/lib/ogrenme/cevap";
import { kelimeFarki, tutmayanSayisi, type KelimeDurumu } from "@/lib/ogrenme/konusmaFarki";
import { kalipAcikMi, kalipBitenSayisi } from "@/lib/ogrenme/ilerleme";
import {
  cicekAnahtari,
  cicekDurumu,
  onerilenBeceri,
  TAM_BONUSU,
  yarimaUlasiyorMu,
  type CicekDurumu,
} from "@/lib/ogrenme/cicekPuani";
import type { Beceri, Kayit } from "@/lib/uygulama/kayit";
import { karistir, SES_DILLERI, yaprakSirasi } from "@/lib/uygulama/yardimci";
import {
  BECERI_ADI,
  BECERI_SIRASI,
  ILK_BECERI,
  SERI_UZUNLUGU,
  YANLIS_CEZASI,
  dogruXp,
  seriIlerlet,
} from "@/lib/uygulama/beceri";
import {
  beceriSay,
  cicekSonucu,
  dogruCevap,
  dersSonuRozetDenetle,
  guncelle,
  sinavCicekSonucu,
  sinavDogru,
  xpDus,
} from "./depo";
import {
  okumadaZorlanan,
  ydsAdimDurumu,
  ydsYazSirasi,
  YDS_YAZ_ZORUNLU,
  type SinavIlerlemesi,
  type YdsAdimi,
} from "@/lib/sinav/ilerleme";
import { gunNo } from "@/lib/ogrenme/gunluk";
import { notParcalari, sinavIgnesi, type YdsNotu } from "@/lib/sinav/yds";
import {
  beceriDolu,
  beceriEsigi,
  esikAsildiMi,
  siraliIlkBeceri,
  siraliKilitliBeceriler,
} from "@/lib/sinav/toeflIlerleme";
import type { PuanBecerisi } from "@/lib/ogrenme/cicekPuani";
import { ozellikAcik } from "@/lib/ayar/ozellikler";
import { AZAMI_ADIM_SN } from "@/lib/uygulama/istat";
import { odagiKoru } from "./klavye";
import {
  dinle,
  konusmaCalisti,
  konusmaHatasiKaydet,
  konusmaKullanilamaz,
  mikrofonuAcikTut,
  mikrofonuBirak,
  sesYokMesaji,
  soyle,
  YAVAS_HIZ,
  tanimaHataMesaji,
  tanimaVarMi,
} from "./ses";
import { seviyeYukle } from "./icerik";
import { CicekKelimeleri } from "./KelimeBahcem";
import { EkranKlavyesi, TurkceHarfSeridi, useEkranKlavyesiTercihi } from "./EkranKlavyesi";
import { klavyeDuzeni } from "@/lib/uygulama/ekranKlavyesi";
import {
  DINLENDI_YEDEK_MS,
  KAPANMA_MS,
  TANISMA_ATLA_ESIGI,
  okunusDuzeni,
  okunusModu,
  tanismaGoruldu,
  tanismaGorulduMu,
  tanismaVarMi,
  type OkunusDuzeni,
} from "@/lib/uygulama/tanisma";
import { Okunus } from "./Okunus";

/** Yazma/konuşmada bu kadar yanlıştan sonra doğru cümle gösterilir, yaprak XP'siz açılır. */
const DENEME_HAKKI = 2;
/** Konuşmada doğru cevap, mikrofon bırakıldıktan bu kadar sonra geri okunur (iPhone'da hemen okunursa duyulmuyor). */
const KONUSMA_ONAY_GECIKMESI_MS = 600;

const ALT_BASLIK: Record<Beceri, string> = {
  reading: "Yaprağı çiçeğe sürükle ya da dokun",
  listening: "Cümleyi dinle, doğru kelimeyi seç",
  writing: "Türkçesini görüp cümleyi tamamla",
  speaking: "Türkçesini görüp cümleyi sesli söyle",
};

/** xp: kazanılan (+) ya da kaybedilen (−) XP; bonus: 3'lü seri bonusu. */
/** okunus: tam cümlenin Türk harfleriyle okunuşu (Arapça), cümlenin altında gösterilir. */
type Geri = {
  ok: boolean;
  s: string;
  m: string;
  xp?: number;
  bonus?: number;
  okunus?: string;
  /** Konuşmada yanlış: beklenen cümlenin kelimeleri, tutmayanlar işaretli. */
  fark?: KelimeDurumu[];
  /** Sınav Flower'ı: aynı anlamın başka yapıyla söylenişi. */
  alt?: string;
  /** Dinleme'de doğru (YDS dışı): Türkçe anlam üstte büyük, hedef dildeki cümle altta küçük. */
  ters?: boolean;
  /** YDS'de yanlış: Vızı'nın kalıbın tuzağını hatırlatan tek cümlesi (bkz. `sinavIgnesi`). */
  igne?: string;
};

/**
 * Arka arkaya ilk denemede doğru sayısı. Çiçekten çiçeğe geçerken korunur (sayfa açık kaldıkça);
 * yanlış cevap sıfırlar. Günlük sulama serisinden (💧) ayrıdır.
 */
let cevapSerisi = 0;

/**
 * Sınav Flower'ı (YDS): aynı ders akışı, başka veri kaynağı. İlerleme yalnız sınav deposuna yazılır;
 * XP, ceza, cevap serisi, sulama serisi, istatistik (lig), rozet ve "son çiçek" değişmez.
 */
export type SinavDersi = {
  /** Üst etiket: "YDS • Flower 40 / 90". */
  etiket: string;
  ilerleme: Pick<SinavIlerlemesi, "p" | "d">;
  /**
   * TOEFL Flower'ı: Okuma, Yazma, Konuşma ve puansız Öğren; her becerinin 4 doğru yaprağı gerekir (4. doğrudan
   * sonra ara ekran: sıradaki beceri ya da devam; konuşma tanıma yoksa Konuşma aranmaz). Sonuçlar `kaydet` ile TOEFL ilerlemesine yazılır. Verilmezse YDS akışı.
   */
  toefl?: {
    kaydet: {
      dogru: (anahtar: string) => void;
      sonuc: (sv: number, kalip: Seviye["kaliplar"][number], i: number, b: Beceri, s: 0 | 1 | 2) => void;
    };
    /** Öğren adımının 8 cümlesi görüldü (Petek Defteri'ne kalıp notu eklenir). */
    onOgrenBitti: () => void;
    /** Bu Flower bitti mi (konuşma tanıma durumuna göre). */
    bittiMi: (konusmaYok: boolean) => boolean;
    /** Bitiş ekranındaki dönüş düğmesi. */
    geriAdi: string;
    /** Bitiş ekranı metinleri (IELTS; Türkçe, yalnız Türkçe konuşana açık bölüm). */
    metin?: { tamam: string; eksik: string };
    /**
     * Sıralı beceri kilidi (IELTS Academic): Okuma → Yazma → Konuşma; önceki becerilerde 4 doğru yaprak
     * olunca sıradaki açılır (`siraliKilitliBeceriler`). Yoksa beceriler serbest (TOEFL, IELTS GT).
     */
    sirali?: boolean;
  };
  /** Flower no (Yaz sırasının tohumu). */
  flowerNo: number;
  /** Tur bitti; Flower'ın bütün adımları tamamsa Soru Turu açılır. Flower bitti mi döner. */
  onTurBitti: () => boolean;
  /** Oku'da cümle ikinci denemede doğru: Flower'ın ana girdisi Zorlandıklarım'a girer. */
  onOkuZor?: () => void;
  /** Öğren adımıyla başla ("Flower'ı hatırla"). */
  ogrenIle?: boolean;
  /** Öğren adımında cümlenin altında gösterilen "Kalıbın kuralı". */
  not?: YdsNotu;
  onSoruTuru: () => void;
  onTekrar: () => void;
  onGeri: () => void;
};

type Props = {
  paket: PaketIskeleti;
  kayit: Kayit;
  sv: number;
  k: number;
  /** İlk (tohum) çiçeği: bitince tebrik ekranına geçilir. */
  ilk?: boolean;
  onIlkBitti: () => void;
  /**
   * İlk dakikalar (bayrak `ilkDakikalar`): verilirse ilk çiçeğin sonunda ayrı tebrik ekranına gidilmez; bitiş
   * ekranı "Sen bir tohumsun" başlığıyla XP'yi, yeni kelimeleri ve "Sonraki çiçek"i gösterir.
   */
  ilkSon?: { misafir: boolean; onProfil: () => void; onBahce: () => void };
  onCicek: (k: number) => void;
  onSeviye: () => void;
  onKelimeBahcem: () => void;
  /** Verilirse sınav Flower'ı olarak oynanır (bkz. `SinavDersi`). */
  sinav?: SinavDersi;
  /**
   * Gösterilecek adımlar (varsayılan: dört beceri). YDS: Öğren → Oku → Yaz; dinleme ve konuşma
   * olmayınca ses çalınmaz, mikrofon istenmez, tanışma gösterilmez.
   */
  adimlar?: readonly Adim[];
};

/** Ders adımı: dört beceriden biri ya da (yalnız sınavda) puansız "Öğren". */
export type Adim = Beceri | "ogren";
const YDS_ADIM_ADI: Record<YdsAdimi, string> = { ogren: "Öğren", reading: "Oku", writing: "Yaz" };

/** Seviye içeriğini bekler (Suspense), sonra oyunu açar. */
export function OyunYukleyici(p: Props) {
  const seviye = use(seviyeYukle(p.paket, p.sv));
  return <Oyun {...p} seviye={seviye} />;
}

/** Sınav Flower'ı: içerik hazır gelir (sınav verisi), ders aynı bileşenle oynanır. */
export function SinavOyunu(p: Props & { seviye: Seviye; sinav: SinavDersi }) {
  return <Oyun {...p} />;
}

function Oyun({
  paket,
  seviye,
  kayit,
  sv,
  k,
  ilk,
  onIlkBitti,
  ilkSon,
  onCicek,
  onSeviye,
  onKelimeBahcem,
  sinav,
  adimlar = BECERI_SIRASI,
}: Props & { seviye: Seviye }) {
  const kalip = seviye.kaliplar[k]!;
  const ogrenVar = adimlar.includes("ogren");
  const toefl = sinav?.toefl;
  const beceriAdimlari = adimlar.filter((a): a is Beceri => a !== "ogren");
  // Dinleme ya da konuşma yoksa (YDS) mikrofon ve tanışma yok; ses yalnız Oku adımında (okumaSesi).
  const sesli = beceriAdimlari.includes("listening") || beceriAdimlari.includes("speaking");
  // Puan ve tamamlanan yapraklar: sınavda sınav ilerlemesinden, yoksa dil kursundan.
  const ilerleme = sinav ? { xp: 0, done: sinav.ilerleme.d ?? {}, puan: sinav.ilerleme.p } : kayit;
  const ogeler = kalip.ogeler;
  const dil = paket.hedefDil;
  const ses = SES_DILLERI[dil] ?? dil;
  const uzun = ogeler.some((o) => o.kelime.length > 12);
  // Tanışmada yaprak yazısı daha uzun olabilir (harekeler sayılmaz); çok uzunsa numara gösterilir.
  const tanisUzun = ogeler.some((o) => o.kelime.replace(/\p{M}/gu, "").length > 24);
  const N = ogeler.length;

  const [slot] = useState(() => yaprakSirasi(N));
  const [idx, setIdx] = useState(0);
  const [acilan, setAcilan] = useState<number[]>([]);
  // "4 yaprak" kuralı: çiçeğe girerken eşiğe ulaşmamış ilk beceri seçili gelir (Dinleme → Konuşma).
  // Konuşma bu cihazda çalışmıyorsa Konuşma yaprağı yerine Yazma sayılır (bkz. cicekPuani.ts).
  const [konusmaYok, setKonusmaYok] = useState(konusmaKullanilamaz);
  const secenek = { konusmaYok };
  // Öğren adımlı derste (YDS) adımların durumu; yoksa null.
  const adimDurumu = ogrenVar && !toefl ? ydsAdimDurumu(ilerleme.puan, cicekAnahtari(sv, kalip), N) : null;
  const [mod, setMod] = useState<Beceri>(() => {
    if (adimDurumu) return beceriAdimlari.find((b) => !adimDurumu[b as YdsAdimi]) ?? beceriAdimlari[0]!;
    if (toefl?.sirali)
      return siraliIlkBeceri(ilerleme.puan, cicekAnahtari(sv, kalip), N, beceriAdimlari as PuanBecerisi[]);
    const m = onerilenBeceri(cicekDurumu(ilerleme.puan, sv, kalip, secenek)) ?? kayit.mode ?? ILK_BECERI;
    const b = m === "speaking" && konusmaYok ? "writing" : m;
    return beceriAdimlari.includes(b) ? b : beceriAdimlari[0]!;
  });
  // Yaprak sırası. YDS Yaz adımında önce Oku'da zorlanılanlar, sonra tohumlu karışık (ilerleme.ts).
  const yazSirasi = () =>
    ydsYazSirasi(ilerleme.puan, cicekAnahtari(sv, kalip), N, sinav?.flowerNo ?? k + 1, gunNo(new Date()));
  const [sira, setSira] = useState(() =>
    adimDurumu && mod === "writing" ? yazSirasi() : karistir(ogeler.map((_, i) => i)),
  );
  // YDS Yaz: ilk 3 cümle zorunlu; sonra ara ekran ("Soru Turu" ya da "Hepsini yaz").
  const yazZorunlu = Math.min(YDS_YAZ_ZORUNLU, N);
  const yazModu = !!adimDurumu && mod === "writing";
  const [yazHepsi, setYazHepsi] = useState(false);
  const [yazAra, setYazAra] = useState(false);
  // Bu turda Yaz'da doğru yazılan cümle sayısı (zorunlu 3 bununla sayılır).
  const [yazDogru, setYazDogru] = useState(0);
  // TOEFL: becerinin 4. doğrusundan sonra ara ekran; "Devam et" seçilirse bu turda bir daha çıkmaz.
  const [beceriAra, setBeceriAra] = useState(false);
  const [beceriDevam, setBeceriDevam] = useState(false);
  // Oku'da zorlanılan yapraklar (Yaz'da önce gelir, etiketlenir).
  const [zorlanilan] = useState(() => (adimDurumu ? okumadaZorlanan(ilerleme.puan, cicekAnahtari(sv, kalip), N) : []));
  // Okuma sesi: sesli derste her zaman; YDS'de yalnız Oku adımında (Listen, 🐢 ve doğru cevabın okunuşu).
  // Mikrofon ve tanışma yine yalnız sesli derste.
  const okumaSesi = sesli || mod === "reading";
  // Öğren adımı: 8 cümle sırayla gösterilir (puansız); hepsi görülünce Oku açılır.
  const [ogren, setOgren] = useState(() =>
    toefl
      ? !!sinav?.ogrenIle || !ilerleme.puan?.[cicekAnahtari(sv, kalip)]
      : !!adimDurumu && (!!sinav?.ogrenIle || !adimDurumu.ogren),
  );
  const [ogrenSira, setOgrenSira] = useState(0);
  // Bu turda verilen "tam açtı" bonusu (bitiş ekranında gösterilir).
  const [tamBonus, setTamBonus] = useState(0);
  const [geri, setGeri] = useState<Geri | null>(null);
  // Vızı'nın sınav iğnesi: yalnız YDS'de, yanlış cevaptan sonra (Öğren'deki kartın ilk tuzağı).
  const igne = sinav?.not && !toefl && ozellikAcik("viziIgnesi") ? sinavIgnesi(sinav.not) : undefined;
  const [deneme, setDeneme] = useState(0);
  const [kazanc, setKazanc] = useState(0);
  const [bitti, setBitti] = useState(false);
  const [ekKlavyeAcik, ekKlavyeSec] = useEkranKlavyesiTercihi();
  const [yanlis, setYanlis] = useState<number | null>(null);
  // Doğru cevaptan sonra cümle okunurken sıradaki cümle beklesin (üst üste binmesin).
  const [onayOkunuyor, setOnayOkunuyor] = useState(false);
  // Kelime Bahçem özeti için: çiçeğe başlarken bahçede olan kelimeler.
  const [oncekiKelimeler] = useState(() => new Set(Object.keys(kayit.kelime ?? {})));
  // Tanışma: yeni çiçeğe ilk girişte yapraklar dolu gelir, dokununca dinlenir (XP yok).
  // "ilk": ilk tanışma (bitince görüldü sayılır); "tekrar": göbeğe dokunarak açılan salt dinleme görünümü.
  const cAnahtar = cicekAnahtari(sv, kalip);
  const [tanisma, setTanisma] = useState<"ilk" | "tekrar" | null>(() =>
    sesli &&
    !sinav &&
    tanismaVarMi(dil) &&
    kalipBitenSayisi(ilerleme, sv, kalip) === 0 &&
    !ilerleme.puan?.[cAnahtar] &&
    !tanismaGorulduMu(dil, cAnahtar)
      ? "ilk"
      : null,
  );
  const [dinlenen, setDinlenen] = useState<number[]>([]);
  // Kalıbın kuralı (İngilizce → Türkçe kursu): yeni çiçekte ilk cevaba kadar açık, sonra "📘" ile açılır.
  // Kart, açıldığı andaki geri bildirim değişene (sıradaki cevaba) kadar görünür.
  const [kural, setKural] = useState<{ acik: boolean; geri: Geri | null }>(() => ({
    acik: !!kalip.not && kalipBitenSayisi(ilerleme, sv, kalip) === 0,
    geri: null,
  }));
  const kuralAcik = kural.acik && kural.geri === geri;
  const [secili, setSecili] = useState<number | null>(null);
  const [kapaniyor, setKapaniyor] = useState(false);
  // Uzun basınca okunuşu gösterilen chip / konuşma cümlesi (XP'ye dokunmaz).
  const [basili, setBasili] = useState<number | null>(null);
  const basmaZamani = useRef(0);
  const dinlenenler = useRef(new Set<number>());
  const kapanma = useRef(false);
  const uzunBasildi = useRef(false);
  const kilit = useRef(false);
  const girdi = useRef<HTMLInputElement>(null);
  const zamanlayicilar = useRef<number[]>([]);
  // Yönetici istatistiği için: son etkileşim anı ve bu çiçekte ilk cevabın sayılıp sayılmadığı.
  const sonAn = useRef(0);
  const basladi = useRef(false);
  const adimSn = () => {
    const simdi = Date.now();
    const sn = sonAn.current ? Math.min((simdi - sonAn.current) / 1000, AZAMI_ADIM_SN) : 0;
    sonAn.current = simdi;
    return sn;
  };
  useEffect(() => {
    sonAn.current = Date.now();
  }, []);

  const sonra = (f: () => void, ms: number) => zamanlayicilar.current.push(window.setTimeout(f, ms));
  // Konuşmada doğru cevabın gecikmeli geri okuması (sıradaki "Söyle" ya da çıkış iptal eder).
  const onayZamani = useRef(0);
  useEffect(
    () => () => {
      zamanlayicilar.current.forEach(clearTimeout);
      clearTimeout(onayZamani.current);
    },
    [],
  );

  // Son oynanan çiçeği hatırla ("Çiçek" sekmesi buradan devam eder).
  // Sınav Flower'ı dil kursunun "son çiçeği" sayılmaz.
  useEffect(() => {
    if (!sinav) guncelle((x) => ({ ...x, last: { lv: sv, k } }));
  }, [sv, k, sinav]);

  // iPhone: Konuşma bölümündeyken mikrofon akışı açık tutulur; yoksa bir ses okunduktan sonra
  // tanıma hiçbir şey duymuyor (bkz. ses.ts mikrofonuAcikTut). Başka cihazlarda bir şey yapmaz.
  useEffect(() => {
    if (mod !== "speaking" || tanisma || bitti) return;
    mikrofonuAcikTut();
    return mikrofonuBirak;
  }, [mod, tanisma, bitti]);

  const bitmedi = idx < N;
  const simdiki = ogeler[sira[Math.min(idx, N - 1)]!]!;
  const cumle = tamCumle(kalip, simdiki);
  // Bu yaprağın cümlesi okundu mu (elle dinletildiyse kendiliğinden bir daha okunmaz).
  const okunanIdx = useRef(-1);
  /** Cümleyi okur; cihazda bu dilin sesi yoksa sessiz kalmak yerine nedenini söyler. */
  const oku = (metin: string, hiz?: number) => {
    if (!soyle(metin, ses, undefined, hiz)) setGeri({ ok: false, s: "", m: sesYokMesaji(ses) });
  };
  const dinlet = () => {
    okunanIdx.current = idx;
    oku(cumle);
  };
  const yavasDinlet = () => {
    okunanIdx.current = idx;
    oku(cumle, YAVAS_HIZ);
  };

  /** Yaprağı açar. `ceza`: bu açılışa yol açan son yanlışta düşen XP (gösterilir). */
  const yaprakAc = (dogru: boolean, ceza = 0) => {
    const i = sira[idx]!;
    const o = ogeler[i]!;
    const tam = tamCumle(kalip, o);
    setAcilan((a) => [...a, i]);
    setIdx(idx + 1);
    setDeneme(0);
    kilit.current = false;
    // İlk denemede doğru: tam XP ve seri büyür; sonraki denemede doğru: yarım XP.
    // Sınav Flower'ı XP vermez, cevap serisine ve istatistiğe (lige) sayılmaz.
    const xp = dogru && !sinav ? dogruXp(mod, deneme) : 0;
    const { seri, bonus } = sinav ? { seri: cevapSerisi, bonus: 0 } : seriIlerlet(cevapSerisi, dogru && deneme === 0);
    cevapSerisi = seri;
    if (!sinav)
      beceriSay(
        sv,
        mod,
        {
          [dogru ? "dogru" : "atlanan"]: 1,
          saniye: adimSn(),
          baslanan: basladi.current ? 0 : 1,
          biten: idx + 1 >= N ? 1 : 0,
        },
        xp + bonus,
      );
    basladi.current = true;
    let beceriEsik = false;
    if (dogru) {
      // Çiçek puanı: ilk denemede doğru tam (2), sonra yarım (1). Tam açtıysa +20 bir kez (sınavda yok).
      let tb = 0;
      if (sinav) {
        // TOEFL: kayıttan önce bakılır (bu doğru, becerinin 4. dolu yaprağı mı).
        beceriEsik = !!toefl && !beceriDevam && esikAsildiMi(ilerleme.puan, cicekAnahtari(sv, kalip), N, mod, i);
        const kaydet = toefl?.kaydet ?? { dogru: sinavDogru, sonuc: sinavCicekSonucu };
        kaydet.dogru(ilerlemeAnahtari(sv, kalip, o));
        kaydet.sonuc(sv, kalip, i, mod, deneme === 0 ? 2 : 1);
        if (mod === "reading" && deneme > 0) sinav.onOkuZor?.();
      } else {
        // Ana Bahçe: becerinin 4. doğrusu mu (kayıttan önce bakılır); ilk çiçekte (tanıtım akışı) ara ekran yok.
        beceriEsik = !ilk && !beceriDevam && yarimaUlasiyorMu(ilerleme.puan, sv, kalip, mod, i);
        dogruCevap(ilerlemeAnahtari(sv, kalip, o), xp + bonus);
        tb = cicekSonucu(sv, kalip, i, mod, deneme === 0 ? 2 : 1, secenek, tam);
      }
      if (tb) {
        beceriSay(sv, mod, {}, tb);
        setTamBonus(tb);
      }
      setKazanc((g) => g + xp + bonus + tb);
      // Doğru cümle geri okunur (öğrenci doğru telaffuzu duyar). Konuşmada mikrofon bırakılınca okunur:
      // iPhone mikrofonu kapatırken hemen başlayan sesi çalmıyor. Sıradaki "Söyle" bekleyen okumayı iptal eder.
      if (kayit.auto !== false && okumaSesi) {
        setOnayOkunuyor(true);
        const oku = () => soyle(tam, ses, () => setOnayOkunuyor(false));
        if (mod === "speaking") onayZamani.current = window.setTimeout(oku, KONUSMA_ONAY_GECIKMESI_MS);
        else oku();
      }
      setGeri({
        ok: true,
        s: tam,
        m: o.ceviri,
        xp,
        bonus,
        okunus: o.okunus,
        alt: o.alternatif,
        ters: !sinav && mod === "listening",
      });
    } else
      setGeri({
        ok: false,
        s: tam,
        // Hangi cümlenin doğrusu olduğu yazılır: sıradaki cümle hemen gelir, cevap onunkiyle karışmasın.
        m: tx("“{ceviri}” cümlesinin doğrusu bu. Sıradaki cümleye geçelim.", { ceviri: o.ceviri }),
        xp: ceza ? -ceza : undefined,
        okunus: o.okunus,
        alt: o.alternatif,
        igne,
      });
    // YDS Yaz: 3 cümle doğru yazılınca ara ekran (2 yanlışla açılan sayılmaz); "Hepsini yaz" ile kalanlar
    // bitince doğrudan Soru Turu.
    const yeniYazDogru = yazModu && dogru ? yazDogru + 1 : yazDogru;
    if (yeniYazDogru !== yazDogru) setYazDogru(yeniYazDogru);
    if (sinav && yazModu && !yazHepsi && dogru && yeniYazDogru === yazZorunlu && idx + 1 < N)
      sonra(() => {
        sinav.onTurBitti();
        setYazAra(true);
      }, 1700);
    else if (beceriEsik && idx + 1 < N)
      sonra(() => {
        if (sinav) sinav.onTurBitti();
        else dersSonuRozetDenetle(paket, secenek, tam);
        setBeceriAra(true);
      }, 1700);
    else if (idx + 1 >= N)
      sonra(() => {
        if (sinav) {
          const flowerBitti = sinav.onTurBitti();
          if (yazModu && yazHepsi && flowerBitti) sinav.onSoruTuru();
          else setBitti(true);
          return;
        }
        dersSonuRozetDenetle(paket, secenek, tam);
        if (ilk) {
          guncelle((x) => ({ ...x, seeded: 1 }));
          if (ilkSon) setBitti(true);
          else onIlkBitti();
        } else setBitti(true);
      }, 1700);
  };

  /** Tanışmada yaprağa dokunuş: cümle okunur, alt kart açılır; ses bitince (ya da 1,5 sn sonra) dinlendi. */
  const yaprakDinle = (i: number) => {
    if (kapaniyor) return;
    setSecili(i);
    let oldu = false;
    const isaretle = () => {
      if (oldu || dinlenenler.current.has(i)) return;
      oldu = true;
      dinlenenler.current.add(i);
      setDinlenen([...dinlenenler.current]);
      // 8/8: Dinleme kendiliğinden başlar.
      if (tanisma === "ilk" && dinlenenler.current.size >= N) tanismaBitir();
    };
    if (kayit.auto !== false) soyle(tamCumle(kalip, ogeler[i]!), ses, isaretle);
    sonra(isaretle, DINLENDI_YEDEK_MS);
  };
  /** Tanışma biter: yapraklar kapanır, Dinleme baştan başlar. İlk tanışma görüldü sayılır. */
  const tanismaBitir = () => {
    if (kapanma.current) return;
    kapanma.current = true;
    setKapaniyor(true);
    sonra(() => {
      if (tanisma === "ilk") {
        tanismaGoruldu(dil, cAnahtar);
        okunanIdx.current = -1;
        setMod("listening");
      }
      kapanma.current = false;
      dinlenenler.current = new Set();
      setTanisma(null);
      setKapaniyor(false);
      setSecili(null);
      setDinlenen([]);
    }, KAPANMA_MS);
  };
  const gobekTikla = () => {
    if (tanisma === "tekrar") return tanismaBitir();
    if (tanisma === "ilk") {
      if (dinlenen.length >= TANISMA_ATLA_ESIGI) tanismaBitir();
      return;
    }
    if (!bitti) {
      dinlenenler.current = new Set();
      setSecili(null);
      setDinlenen([]);
      setTanisma("tekrar");
    }
  };

  /** Uzun basma (data-basili = yaprak sırası, -1 konuşma cümlesi): okunuşu gösterir; ardından gelen tıklama yaprak seçmez. */
  const basmaBasla = (e: React.PointerEvent<HTMLElement>) => {
    const i = Number(e.currentTarget.dataset.basili);
    uzunBasildi.current = false;
    clearTimeout(basmaZamani.current);
    basmaZamani.current = window.setTimeout(() => {
      uzunBasildi.current = true;
      setBasili(i);
    }, 450);
  };
  const basmaBitti = () => clearTimeout(basmaZamani.current);
  const basmaCikti = () => {
    clearTimeout(basmaZamani.current);
    setBasili(null);
  };

  const sec = (i: number) => {
    if (uzunBasildi.current) {
      uzunBasildi.current = false;
      setBasili(null);
      return;
    }
    if (kilit.current || !bitmedi || mod === "writing" || mod === "speaking") return;
    if (acilan.includes(i)) return;
    if (i === sira[idx]) yaprakAc(true);
    else {
      const ceza = yanlisCeza();
      setDeneme(deneme + 1);
      setGeri({ ok: false, s: "", m: tx("Bu değil, tekrar dene."), xp: ceza ? -ceza : undefined, igne });
      setYanlis(i);
      sonra(() => setYanlis(null), 400);
    }
  };

  /** Yanlış cevap: becerinin yarısı kadar XP düşer (lig puanı da), cevap serisi sıfırlanır. */
  const yanlisCeza = () => {
    // Sınav Flower'ında yanlış XP düşürmez (YDS'de de yanlış doğruyu götürmez).
    if (sinav) return 0;
    const ceza = YANLIS_CEZASI[mod];
    xpDus(ceza);
    beceriSay(sv, mod, { yanlis: 1, saniye: adimSn() }, -ceza);
    setKazanc((g) => g - ceza);
    cevapSerisi = 0;
    return ceza;
  };

  /** Yazma/konuşmada yanlış: ceza düşer; ikinci yanlışta doğru cümle gösterilir. */
  const yanlisCevap = (duyulan?: string) => {
    const ceza = yanlisCeza();
    if (deneme + 1 >= DENEME_HAKKI) {
      yaprakAc(false, ceza);
      return;
    }
    setDeneme(deneme + 1);
    const fark = duyulan !== undefined ? kelimeFarki(cumle, duyulan) : undefined;
    const kac = fark ? tutmayanSayisi(fark) : 0;
    setGeri({
      ok: false,
      s: "",
      m:
        duyulan === undefined
          ? tx("Neredeyse! Bir kez daha dene.")
          : duyulan
            ? tx("Duyduğum: “{duyulan}”. {b} tutmadı; 🐢 ile yavaş dinleyip bir kez daha söyle.", {
                duyulan,
                b: kac === 1 ? tx("İşaretli kelime") : tx("İşaretli kelimeler"),
              })
            : tx("Hiçbir şey duyamadım. 🐢 ile yavaş dinleyip bir kez daha söyle."),
      xp: ceza ? -ceza : undefined,
      fark,
      igne,
    });
  };

  const kontrol = () => {
    if (kilit.current) return;
    if (yaprakCevabiDogruMu(girdi.current?.value ?? "", kalip.kalip, simdiki.kelime, cumle)) {
      kilit.current = true;
      yaprakAc(true);
    } else {
      yanlisCevap();
      // Yanlışta klavye açık kalsın: dokunuş odağı düğmeye aldıysa kutuya geri ver.
      girdi.current?.focus();
    }
  };

  const konus = () => {
    if (kilit.current) return;
    if (onayZamani.current) {
      clearTimeout(onayZamani.current);
      onayZamani.current = 0;
      setOnayOkunuyor(false);
    }
    setGeri({ ok: true, s: "", m: tx("Mikrofon açılıyor…") });
    dinle(
      ses,
      (alt) => {
        konusmaCalisti();
        if (alt.some((a) => cevapDogruMu(a, cumle, 1))) {
          kilit.current = true;
          yaprakAc(true);
        } else {
          yanlisCevap(alt[0] ?? "");
        }
      },
      (kod) => {
        if (konusmaHatasiKaydet(kod)) setKonusmaYok(true);
        setGeri({ ok: false, s: "", m: tanimaHataMesaji(kod) });
      },
      () => setGeri({ ok: true, s: "", m: tx("🎙️ Dinliyorum… şimdi söyle.") }),
    );
  };

  const modSec = (m: Beceri) => {
    if (m === "speaking" && !tanimaVarMi()) {
      setGeri({
        ok: false,
        s: "",
        m: tx(
          "Bu tarayıcı konuşma tanımayı desteklemiyor. Konuşma yaprağın yerine Yazma sayılıyor; konuşmayı Chrome ya da Edge'de açabilirsin.",
        ),
      });
      return;
    }
    okunanIdx.current = -1;
    setMod(m);
    guncelle((x) => ({ ...x, mode: m }));
  };

  // Dinleme modunda her yeni yaprakta cümle kendiliğinden okunur; önceki doğru cevabın
  // okunuşu bitmeden başlamaz.
  useEffect(() => {
    if (tanisma || mod !== "listening" || !bitmedi || bitti || onayOkunuyor || okunanIdx.current === idx) return;
    const t = window.setTimeout(() => {
      okunanIdx.current = idx;
      if (!soyle(cumle, ses)) setGeri({ ok: false, s: "", m: sesYokMesaji(ses) });
    }, 350);
    return () => clearTimeout(t);
  }, [mod, idx, bitmedi, bitti, cumle, ses, onayOkunuyor, tanisma]);

  // Klavye: 1-9 yaprak seçer, R cümleyi tekrar dinletir.
  const klavye = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    klavye.current = (e) => {
      if (bitti || tanisma || /INPUT|TEXTAREA/.test((e.target as HTMLElement | null)?.tagName ?? "")) return;
      if (/^[1-9]$/.test(e.key)) sec(+e.key - 1);
      else if (e.key.toLowerCase() === "r" && okumaSesi) dinlet();
    };
  });
  useEffect(() => {
    const f = (e: KeyboardEvent) => klavye.current(e);
    document.addEventListener("keydown", f);
    return () => document.removeEventListener("keydown", f);
  }, []);

  /** Ara ya da bitiş ekranından başka bir beceriye geçiş: tur baştan, yeni karışık sırayla. */
  const beceriyeGec = (b: Beceri) => {
    setBeceriAra(false);
    setBeceriDevam(false);
    setBitti(false);
    setGeri(null);
    setIdx(0);
    setAcilan([]);
    setDeneme(0);
    setSira(karistir(ogeler.map((_, j) => j)));
    setOgren(false);
    modSec(b);
  };
  const araDevam = () => {
    setBeceriAra(false);
    setBeceriDevam(true);
    setGeri(null);
  };

  if (!sinav && beceriAra) {
    // Ana Bahçe: becerinin 4. doğrusu. Çiçek açtıysa sonraki çiçek; değilse 4'e ulaşmamış beceri önerilir
    // (önce bu beceriden sonrakiler). "Devam et" bu becerinin kalan cümlelerini açar.
    const durum = cicekDurumu(ilerleme.puan, sv, kalip, secenek);
    const sonraki = k + 1 < seviye.kaliplar.length && kalipAcikMi(paket, kayit, sv, k + 1, secenek);
    const eksikMi = (b: Beceri) =>
      !(b === "speaking" && konusmaYok) && !durum.beceriler.find((x) => x.beceri === b)?.yarim;
    const sonrakiler = beceriAdimlari.slice(beceriAdimlari.indexOf(mod) + 1);
    const eksik = (sonrakiler.find(eksikMi) ?? beceriAdimlari.find(eksikMi)) as Beceri | undefined;
    const kalan = N - acilan.length;
    return (
      <div className="gwrap kb-bitti">
        <div className="scard" data-testid="beceri-ara">
          <div className="bigcircle" style={{ margin: "0 auto 8px" }}>
            <Image
              src={`/img/kelime/${durum.acti ? "cicek-acti" : "tomurcuk"}.svg`}
              unoptimized
              alt=""
              width={150}
              height={180}
            />
          </div>
          <div className="eyebrow">{durum.acti ? tx("ÇİÇEK AÇTI! 🌸") : tx("ARA MOLA")}</div>
          <h2>{tx("{a}: {n} doğru! 🌸", { a: tx(BECERI_ADI[mod]), n: durum.acmaYaprak })}</h2>
          <p>
            {durum.acti
              ? tx("Çiçeğin açtı. İstersen sıradaki çiçeğe geç, istersen bu turu bitir.")
              : tx("Çiçeğin açması için her beceride {n} doğru yeter. İstersen sıradaki beceriye geç.", {
                  n: durum.acmaYaprak,
                })}
          </p>
          <Yapraklar durum={durum} />
          {durum.acti && sonraki && (
            <button className="btn" onClick={() => onCicek(k + 1)} data-testid="ara-sonraki-cicek">
              {tx("Sonraki çiçek →")}
            </button>
          )}
          {!durum.acti && eksik && (
            <button className="btn" onClick={() => beceriyeGec(eksik)} data-testid="ara-sonraki-beceri">
              {tx("{a} adımına geç →", { a: tx(BECERI_ADI[eksik]) })}
            </button>
          )}
          <button className="btn pink" onClick={araDevam} data-testid="ara-devam">
            {tx("Devam et ({n} cümle kaldı)", { n: kalan })}
          </button>
          <button className="btn ghost" onClick={onSeviye}>
            {tx("Bahçeye dön")}
          </button>
        </div>
      </div>
    );
  }

  if (toefl && sinav && (beceriAra || bitti)) {
    // TOEFL: becerinin 4. doğrusu (ara ekran) ya da tur sonu. Flower tamamsa Parça'ya dönülür; değilse
    // eksik beceri önerilir (önce bu beceriden sonrakiler). Ara ekranda "Devam et" bu becerinin kalanını açar.
    const tamam = toefl.bittiMi(konusmaYok);
    const d = beceriDolu(ilerleme.puan, cicekAnahtari(sv, kalip), N);
    const esik = beceriEsigi(N);
    const eksikMi = (b: Beceri) => !(b === "speaking" && konusmaYok) && d[b] < esik;
    const sonrakiler = beceriAdimlari.slice(beceriAdimlari.indexOf(mod) + 1);
    const eksik = sonrakiler.find(eksikMi) ?? beceriAdimlari.find(eksikMi);
    const kalan = N - acilan.length;
    return (
      <div className="gwrap kb-bitti">
        <div className="scard" data-testid={beceriAra ? "toefl-ara" : "toefl-flower-bitti"}>
          <div className="bigcircle" style={{ margin: "0 auto 8px" }}>
            <Image
              src={`/img/kelime/${tamam ? "cicek-acti" : "tomurcuk"}.svg`}
              unoptimized
              alt=""
              width={150}
              height={180}
            />
          </div>
          <div className="eyebrow">{tamam ? tx("FLOWER TAMAM! 🌸") : tx("ADIM BİTTİ")}</div>
          <h2>
            {beceriAra
              ? tx("{a}: {n} doğru! 🌸", { a: tx(BECERI_ADI[mod]), n: esik })
              : tx("{a} adımını bitirdin!", { a: tx(BECERI_ADI[mod]) })}
          </h2>
          <p>
            {tamam ? (
              <>
                <b lang={dil}>{kalipGosterimi(kalip.kalip)}</b>{" "}
                {toefl.metin?.tamam ??
                  tx("kalıbını Okuma, Yazma ve Konuşma ile çalıştın. Parça'da sıradaki adıma geçebilirsin.")}
              </>
            ) : toefl.metin ? (
              toefl.metin.eksik
            ) : (
              tx("Flower'ın bitmesi için Okuma, Yazma ve Konuşma'nın her birinde {n} doğru cümle yeter.", {
                n: esik,
              })
            )}
          </p>
          {!tamam && eksik && (
            <button className="btn" onClick={() => beceriyeGec(eksik)} data-testid="toefl-sonraki-beceri">
              {eksik === mod
                ? tx("{a} adımını tekrar dene", { a: tx(BECERI_ADI[eksik]) })
                : tx("{a} adımına geç →", { a: tx(BECERI_ADI[eksik]) })}
            </button>
          )}
          {tamam && (
            <button className="btn" onClick={sinav.onGeri} data-testid="toefl-flower-geri">
              {toefl.geriAdi}
            </button>
          )}
          {beceriAra && (
            <button className="btn pink" onClick={araDevam} data-testid="toefl-devam">
              {tx("Devam et ({n} cümle kaldı)", { n: kalan })}
            </button>
          )}
          {!beceriAra && tamam && (
            <button className="btn pink" onClick={() => beceriyeGec(mod)}>
              {tx("Tekrar çalış")}
            </button>
          )}
          {!tamam && (
            <button className="btn ghost" onClick={sinav.onGeri} data-testid="toefl-flower-geri">
              {toefl.geriAdi}
            </button>
          )}
        </div>
      </div>
    );
  }

  if (yazAra && sinav) {
    // YDS Yaz: 3 zorunlu cümle bitti. Flower tamamsa Soru Turu'na geç ya da kalanları yaz.
    const d = ydsAdimDurumu(ilerleme.puan, cicekAnahtari(sv, kalip), N);
    const tamam = Object.values(d).every(Boolean);
    const eksik = beceriAdimlari.find((b) => !d[b as YdsAdimi]);
    const kalan = N - acilan.length;
    return (
      <div className="gwrap kb-bitti">
        <div className="scard yaz-ara" data-testid="yds-yaz-bitti">
          <ol className="yaz-adimlar" aria-label={tx("Adımlar")}>
            <li className={d.ogren ? "tamam" : ""}>
              {tx("Öğren")}
              {d.ogren && " ✓"}
            </li>
            <li className={d.reading ? "tamam" : ""}>
              {tx("Oku")}
              {d.reading && " ✓"}
            </li>
            <li className="tamam">
              {tx("Yaz")} {yazZorunlu}/{yazZorunlu}
            </li>
          </ol>
          <Image
            src="/img/kovan/vizi-cheer.svg"
            alt={tx("Vızı tebrik ediyor")}
            width={120}
            height={120}
            unoptimized
            style={{ margin: "0 auto" }}
          />
          <h2>
            {yazZorunlu} {tx("cümleyi yazdın!")}
          </h2>
          {tamam ? (
            <button className="btn" onClick={sinav.onSoruTuru} data-testid="yds-yaz-soru-turu">
              {tx("Sonraki aşamaya geç: Soru Turu")}
            </button>
          ) : (
            // Eksik adım başka bir adımsa (ör. Oku) oraya; şu anki adımı (Yaz) önermez.
            eksik &&
            eksik !== mod && (
              <button className="btn" onClick={sinav.onTekrar} data-testid="yds-sonraki-adim">
                {tx("{a} adımına geç →", { a: YDS_ADIM_ADI[eksik as YdsAdimi] })}
              </button>
            )
          )}
          <button
            className="btn pink"
            onClick={() => {
              setYazHepsi(true);
              setYazAra(false);
              setGeri(null);
            }}
            data-testid="yds-yaz-hepsi"
          >
            {tx("Hepsini yaz (")}
            {kalan} {tx("cümle kaldı)")}
          </button>
          <p className="yaz-ara-not">{tx("Kalan cümleleri istediğin zaman bu Flower'dan yazabilirsin.")}</p>
        </div>
      </div>
    );
  }

  if (bitti && sinav) {
    // YDS: Flower'ın bütün adımları (Öğren, Oku, Yaz) tamamsa Soru Turu; değilse sıradaki adım.
    const d = ydsAdimDurumu(ilerleme.puan, cicekAnahtari(sv, kalip), N);
    const tamam = Object.values(d).every(Boolean);
    const eksik = beceriAdimlari.find((b) => !d[b as YdsAdimi]);
    const adimAdi = YDS_ADIM_ADI[mod as YdsAdimi] ?? BECERI_ADI[mod];
    return (
      <div className="gwrap kb-bitti">
        <div className="scard" data-testid="yds-flower-bitti">
          <div className="bigcircle" style={{ margin: "0 auto 8px" }}>
            <Image
              src={`/img/kelime/${tamam ? "cicek-acti" : "tomurcuk"}.svg`}
              unoptimized
              alt=""
              width={150}
              height={180}
            />
          </div>
          <div className="eyebrow">{tamam ? tx("FLOWER TAMAM! 🌸") : tx("ADIM BİTTİ")}</div>
          <h2>
            {adimAdi} {tx("adımını bitirdin!")}
          </h2>
          <p>
            {tamam ? (
              <>
                <b lang={dil}>{kalipGosterimi(kalip.kalip)}</b>{" "}
                {tx("kalıbını Öğren, Oku ve Yaz adımlarıyla geçtin. Şimdi sınavdaki hâlini dene: 3 soruluk Soru Turu.")}
              </>
            ) : (
              <>
                {tx("Flower'ın bitmesi için her yaprağın Öğren ve Oku adımlarından, en az")} {yazZorunlu}{" "}
                {tx("cümlenin de Yaz adımından geçmesi gerekir.")}
                {eksik && tx(" Sıradaki: {a}.", { a: YDS_ADIM_ADI[eksik as YdsAdimi] })}
              </>
            )}
          </p>
          {tamam ? (
            <button className="btn" onClick={sinav.onSoruTuru} data-testid="yds-soru-turuna-gec">
              {tx("Soru Turu'na geç →")}
            </button>
          ) : (
            <button className="btn" onClick={sinav.onTekrar} data-testid="yds-sonraki-adim">
              {eksik ? tx("{a} adımına geç →", { a: YDS_ADIM_ADI[eksik as YdsAdimi] }) : tx("Devam et →")}
            </button>
          )}
          {tamam && (
            <button className="btn pink" onClick={sinav.onTekrar}>
              {tx("Tekrar çalış")}
            </button>
          )}
          <button className="btn ghost" onClick={sinav.onGeri}>
            {tx("YDS Bahçesi'ne dön")}
          </button>
        </div>
      </div>
    );
  }

  if (bitti && ilk && ilkSon) {
    const durum = cicekDurumu(ilerleme.puan, sv, kalip, secenek);
    const sonraki = k + 1 < seviye.kaliplar.length && kalipAcikMi(paket, kayit, sv, k + 1, secenek);
    const tamam = kalipBitenSayisi(ilerleme, sv, kalip) === N;
    return (
      <div className="gwrap kb-bitti" data-testid="ilk-tebrik">
        <div className="scard">
          <h2>{tx("Tebrikler!")}</h2>
          <div className="bigcircle" style={{ margin: "0 auto 8px" }}>
            <Image src="/img/seviye/tohum.svg" alt="" width={180} height={180} unoptimized />
          </div>
          <h2>{tx("Sen bir tohumsun")}</h2>
          <div className="stats" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <div className="st t1">
              <small>{tx("KAZANILAN XP")}</small>
              <b data-testid="ilk-kazanc">{kazanc < 0 ? `−${-kazanc}` : `+${kazanc}`}</b>
            </div>
            <div className="st t2">
              <small>{tx("TOPLAM XP")}</small>
              <b>{kayit.xp}</b>
            </div>
          </div>
          {sonraki ? (
            <button className="btn" onClick={() => onCicek(k + 1)} data-testid="ilk-sonraki">
              {tx("Sonraki çiçek →")}
            </button>
          ) : (
            <button className="btn" onClick={() => onCicek(k)}>
              {tx("Tekrar oyna")}
            </button>
          )}
          {ilkSon.misafir && <IlerlemeKaydet />}
          <button className="btn ghost ince" onClick={ilkSon.onProfil} data-testid="ilk-profil">
            {tx("Profil oluştur")}
          </button>
          <button className="btn ghost" onClick={ilkSon.onBahce} data-testid="ilk-sonra">
            {tx("Sonra")}
          </button>
        </div>
        <CicekKelimeleri
          paket={paket}
          kayit={kayit}
          seviye={seviye}
          sv={sv}
          k={k}
          onceki={oncekiKelimeler}
          gecti={durum.acti || tamam}
          onKelimeBahcem={onKelimeBahcem}
        />
      </div>
    );
  }

  if (bitti) {
    const durum = cicekDurumu(ilerleme.puan, sv, kalip, secenek);
    const sonrakiVar = k + 1 < seviye.kaliplar.length;
    const sonraki = sonrakiVar && kalipAcikMi(paket, kayit, sv, k + 1, secenek);
    const tamam = kalipBitenSayisi(ilerleme, sv, kalip) === N;
    const oneriHam = onerilenBeceri(durum);
    const oneri = oneriHam === "speaking" && konusmaYok ? "writing" : oneriHam;
    return (
      <div className="gwrap kb-bitti">
        <div className="scard">
          <div className="bigcircle" style={{ margin: "0 auto 8px" }}>
            <Image
              src={`/img/kelime/${durum.acti ? "cicek-acti" : "tomurcuk"}.svg`}
              unoptimized
              alt=""
              width={150}
              height={180}
            />
          </div>
          <div className="eyebrow">
            {durum.tam ? tx("TAM AÇTI! 🌸✨") : durum.acti ? tx("ÇİÇEK AÇTI! 🌸") : tx("TUR BİTTİ")}
          </div>
          <h2>
            {durum.acti
              ? tx("You've completed this flower!")
              : tx("{beceri} turunu bitirdin!", { beceri: tx(BECERI_ADI[mod]) })}
          </h2>
          <p>
            <b lang={dil}>{kalipGosterimi(kalip.kalip)}</b>{" "}
            {tx("kalıbındaki {n} yaprağı {beceri} ile geçtin.", {
              n: N,
              beceri: tx(BECERI_ADI[mod]).toLocaleLowerCase(yerel()),
            })}
          </p>
          <div className="stats" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <div className="st t1">
              <small>{tx("KAZANILAN XP")}</small>
              <b>{kazanc < 0 ? `−${-kazanc}` : `+${kazanc}`}</b>
            </div>
            <div className="st t2">
              <small>{tx("TOPLAM XP")}</small>
              <b>{kayit.xp}</b>
            </div>
          </div>
          <Yapraklar durum={durum} />
          {tamBonus > 0 && (
            <div className="yp-mesaj ok" data-testid="tam-bonus">
              {tx("✨ Çiçek tam açtı: +")}
              {tamBonus} {tx("bonus XP!")}
            </div>
          )}
          {!durum.acti && <div className="yp-mesaj">{eksikMesaji(durum, sonrakiVar, konusmaYok)}</div>}
          {durum.acti && !durum.tam && (
            <div className="yp-mesaj">
              {tx("{xp} XP daha toplarsan çiçek tam açar: +{bonus} bonus.", {
                xp: durum.tamEsik - durum.toplam,
                bonus: TAM_BONUSU,
              })}
            </div>
          )}
          {sonraki && (
            <button className="btn" onClick={() => onCicek(k + 1)}>
              {tx("Sonraki çiçek →")}
            </button>
          )}
          {!sonraki && sonrakiVar && (
            <button className="btn kilitli" disabled data-testid="sonraki-kilitli">
              {tx("🔒 Sonraki çiçek")}
            </button>
          )}
          {oneri ? (
            <button className="btn pink" onClick={() => onCicek(k)} data-testid="beceri-devam">
              {tx("{beceri} ile devam et", { beceri: tx(BECERI_ADI[oneri]) })}
            </button>
          ) : (
            <button className="btn pink" onClick={() => onCicek(k)}>
              {tx("Tekrar oyna")}
            </button>
          )}
          <button className="btn ghost" onClick={onSeviye}>
            {tx("Bahçeye dön")}
          </button>
        </div>
        <CicekKelimeleri
          paket={paket}
          kayit={kayit}
          seviye={seviye}
          sv={sv}
          k={k}
          onceki={oncekiKelimeler}
          gecti={durum.acti || tamam}
          onKelimeBahcem={onKelimeBahcem}
        />
      </div>
    );
  }

  const durumSimdi = cicekDurumu(ilerleme.puan, sv, kalip, secenek);
  const siraliKilit = toefl?.sirali
    ? siraliKilitliBeceriler(ilerleme.puan, cicekAnahtari(sv, kalip), N, beceriAdimlari as PuanBecerisi[])
    : null;
  const sekmeler = adimlar.map((m, i) => ({
    m,
    ad: adimDurumu
      ? `${i + 1} · ${YDS_ADIM_ADI[m as YdsAdimi]}`
      : m === "ogren"
        ? tx("Öğren")
        : tx(BECERI_ADI[m as Beceri]),
    on: m === "ogren" ? ogren : !ogren && m === mod,
    tamam: adimDurumu
      ? adimDurumu[m as YdsAdimi]
      : toefl
        ? m !== "ogren" && beceriDolu(ilerleme.puan, cicekAnahtari(sv, kalip), N)[m] >= beceriEsigi(N)
        : !!durumSimdi.beceriler.find((b) => b.beceri === m)?.tamam,
    kilitli:
      (!!adimDurumu && m !== "ogren" && !adimDurumu.ogren) ||
      (!!siraliKilit && m !== "ogren" && siraliKilit.has(m as PuanBecerisi)),
  }));
  const adimSec = (m: Adim) => {
    if (m === "ogren") {
      setOgren(true);
      setOgrenSira(0);
      return;
    }
    setOgren(false);
    // YDS Yaz'a geçerken sıra yeniden kurulur: önce Oku'da zorlanılanlar.
    if (adimDurumu && m === "writing" && mod !== "writing") {
      setSira(yazSirasi());
      setIdx(0);
      setAcilan([]);
      setYazHepsi(false);
      setYazAra(false);
      setYazDogru(0);
      setGeri(null);
    }
    modSec(m);
  };
  const chipDuzeni = okunusDuzeni(dil, sv, k, "chip");
  const konusmaDuzeni = simdiki.okunus ? okunusDuzeni(dil, sv, k, "konusma") : "yok";
  const gizli = mod === "listening" && bitmedi;
  const birak = (e: DragEvent) => {
    e.preventDefault();
    sec(+e.dataTransfer.getData("text/plain"));
  };
  const uzunKalip = kalip.kalip.length > UZUN_KALIP;
  // Seçmeli beceri (Okuma, Dinleme): yapraklar altta sabit tepside; uzun kalıp tepsinin başlığında.
  const secmeli = !tanisma && bitmedi && (mod === "reading" || mod === "listening");
  const kalipSeridi = (
    <p className="kalip-serit" lang={dil}>
      <small>{tx("KALIP")}</small>
      {kalip.kalip.includes("…") ? (
        kalip.kalip
      ) : (
        <>
          {kalip.kalip} <span className="bosluk">…</span>
        </>
      )}
    </p>
  );
  // Arapça sağdan sola: cümle, yazma kutusu (kalıp sağda, yazılan solunda) ve yapraklar.
  const yon = dil === "ar" ? "rtl" : undefined;
  // Latin dışı alfabe (Arapça, Rusça): yazma kutusunun altında ekran klavyesi.
  const duzen = klavyeDuzeni(dil);
  const ekranKlavyesi = !!duzen && ekKlavyeAcik;
  const ekKlavyeDegistir = () => {
    ekKlavyeSec(!ekKlavyeAcik);
    // Telefonda sistem klavyesi ancak odak yeniden verilince açılır/kapanır.
    requestAnimationFrame(() => {
      girdi.current?.blur();
      girdi.current?.focus();
    });
  };

  return (
    <div className="oyun2">
      <div className="o2-ust">
        <div className="rbadge">
          {sinav
            ? sinav.etiket
            : tx("{ad} • Çiçek {b} / {length}", { ad: tx(seviye.ad), b: k + 1, length: seviye.kaliplar.length })}{" "}
          <i>•</i>{" "}
          {tanisma
            ? tx("{a} / {N} Yaprak Dinlendi", { a: dinlenen.length, N })
            : ogren
              ? tx("{a} / {N} Cümle", { a: Math.min(ogrenSira + 1, N), N })
              : yazModu && !yazHepsi && yazDogru < yazZorunlu
                ? tx("Yaz · {a} / {yazZorunlu} zorunlu cümle", { a: Math.min(yazDogru, yazZorunlu), yazZorunlu })
                : tx("{a} / {N} Yaprak Doldu", { a: acilan.length, N })}
        </div>
        <h1 className="gtitle">{tanisma ? tx("Çiçeği tanı") : tx("Fill the flower")}</h1>
        <p className="gsub">
          {tanisma
            ? tx("Yapraklara dokun, dinle")
            : ogren
              ? tx("Cümleleri sırayla gör, kalıbı tanı")
              : tx(ALT_BASLIK[mod])}
        </p>
        {yazModu && !ogren && idx === 0 && zorlanilan.length > 0 && (
          <p className="yaz-bilgi" data-testid="yaz-once-yanlis">
            {tx("Önce yanlış yaptıkların gelir")}
          </p>
        )}
        {!tanisma && !ogren && (
          <div className="tcard">
            <div>
              {yazModu && bitmedi && zorlanilan.includes(sira[idx]!) && (
                <p className="yaz-zor" data-testid="yaz-zorlandigin">
                  {tx("Oku'da zorlandığın cümle")}
                </p>
              )}
              {simdiki.karsi && bitmedi && (
                <p className="karsi-taraf" lang={dil} data-testid="karsi-taraf">
                  💬 {simdiki.karsi}
                </p>
              )}
              <small>{gizli ? tx("DİNLE") : tx("HEDEF ANLAM (TÜRKÇE)")}</small>
              <p className={simdiki.ceviri.length > 38 ? "sm" : ""} data-testid="hedef">
                {!bitmedi ? tx("Tüm yapraklar açıldı! 🌸") : gizli ? tx("Cümleyi dinle ve seç") : simdiki.ceviri}
              </p>
            </div>
            {okumaSesi && (
              <>
                <button className="lbtn" onClick={dinlet} aria-label={tx("Dinle")}>
                  <span className="bars">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="lbtn-yazi">{tx("Listen")}</span>
                </button>
                <button
                  className="lbtn yavas"
                  onClick={yavasDinlet}
                  aria-label={tx("Yavaş dinle")}
                  title={tx("Yavaş dinle")}
                >
                  🐢
                </button>
              </>
            )}
            {kalip.not && (
              <button
                type="button"
                className="lbtn kural-ac"
                aria-pressed={kuralAcik}
                aria-label={tx("Kalıbın kuralı")}
                title={tx("Kalıbın kuralı")}
                onClick={() => setKural({ acik: !kuralAcik, geri })}
              >
                📘
              </button>
            )}
          </div>
        )}
        {!tanisma && (
          <div
            className={`segm${adimlar.length === 3 ? " uc-adim" : adimlar.length === 5 ? " bes-adim" : ""}`}
            role="tablist"
          >
            {sekmeler.map(({ m, ad, on, tamam, kilitli }) => (
              <button
                key={m}
                className={on ? "on" : ""}
                role="tab"
                aria-selected={on}
                disabled={kilitli}
                title={
                  kilitli
                    ? siraliKilit
                      ? tx("Önceki beceride 4 doğru cevap bu adımı açar")
                      : tx("Önce Öğren adımındaki 8 cümleyi gör")
                    : undefined
                }
                data-testid={`flower-adim-${m}`}
                onClick={() => adimSec(m)}
              >
                {ad}
                {tamam && (
                  <span className="segm-tik" aria-label={tx("yaprak dolu")}>
                    ✓
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {ogren ? (
        <OgrenAdimi
          kalip={kalip}
          sira={ogrenSira}
          dil={dil}
          gorulmus={!!adimDurumu?.ogren}
          not={sinav?.not}
          sonrakiAd={toefl ? tx(BECERI_ADI[beceriAdimlari[0]!]) : undefined}
          onGor={(i) => {
            if (!toefl) sinavCicekSonucu(sv, kalip, i, "listening", 2);
          }}
          onSonraki={() => setOgrenSira((x) => x + 1)}
          onBitti={() => {
            toefl?.onOgrenBitti();
            setOgren(false);
            modSec(beceriAdimlari[0]!);
          }}
        />
      ) : (
        <>
          <div className="o2-cicek">
            {uzunKalip && !secmeli && kalipSeridi}
            <div className="flwr" onDragOver={(e) => e.preventDefault()} onDrop={birak}>
              <Cicek
                kalip={kalip.kalip}
                konu={grupBasligi(kalip.grup)}
                konuDil={paket.kaynakDil}
                dil={dil}
                n={N}
                hedef={tanisma ? -1 : bitmedi ? slot[idx]! : -1}
                yapraklar={
                  tanisma
                    ? ogeler.map((o, i) => ({
                        yer: i,
                        etiket: tanisUzun ? String(i + 1) : o.kelime,
                        okunus: tanisUzun ? undefined : o.kelimeOkunus,
                        duzen: chipDuzeni,
                        durum: secili === i ? "secili" : dinlenen.includes(i) ? "dinlendi" : undefined,
                        aria: [o.kelime, o.kelimeOkunus, o.ceviri].filter(Boolean).join(", "),
                      }))
                    : acilan.map((i, s) => ({ yer: slot[s]!, etiket: uzun ? String(i + 1) : ogeler[i]!.kelime }))
                }
                onYaprak={tanisma ? yaprakDinle : undefined}
                kapaniyor={kapaniyor}
                onGobek={bitti || !tanismaVarMi(dil) ? undefined : gobekTikla}
                gobekEtiket={
                  tanisma === "ilk" && dinlenen.length >= TANISMA_ATLA_ESIGI
                    ? tx("▶ Başla")
                    : tanisma === "tekrar"
                      ? tx("↩ Dön")
                      : undefined
                }
              />
            </div>
            <div className="fcard" aria-live="polite">
              {tanisma && secili !== null && <TanismaKarti kalip={kalip} o={ogeler[secili]!} dil={dil} yon={yon} />}
              {kalip.not && (tanisma || kuralAcik) && <KuralNotu not={kalip.not} />}
              {!tanisma && geri && (
                <div className={`fbox ${geri.ok ? "ok" : "no"}`}>
                  <div>
                    {geri.ters && (
                      <p className="ft" data-testid="geri-anlam">
                        {geri.m}
                      </p>
                    )}
                    <p className={geri.ters ? "fs" : "ft"} lang={dil} dir={yon} data-testid="geri-cumle">
                      {geri.s}
                    </p>
                    {geri.s && geri.okunus && okunusModu(dil) !== "yok" && (
                      <p className="fo">
                        <Okunus metin={geri.okunus} dil={dil} testId="okunus" />
                      </p>
                    )}
                    {geri.fark && (
                      <p className="konusma-fark" lang={dil} dir={yon} data-testid="konusma-fark">
                        {geri.fark.map((f, i) => (
                          <span key={i} className={f.tuttu ? undefined : "tutmadi"}>
                            {f.kelime}
                          </span>
                        ))}
                      </p>
                    )}
                    {!geri.ters && <p className="fs">{geri.m}</p>}
                    {!geri.ok && geri.igne && (
                      <p className="vizi-igne" data-testid="vizi-igne">
                        {/* eslint-disable-next-line @next/next/no-img-element -- küçük statik SVG */}
                        <img src="/img/kovan/vizi-exam.svg" alt={tx("Vızı")} width={28} height={28} />
                        <span>
                          <b>{tx("Vızı:")}</b> <NotMetni metin={geri.igne} />
                        </span>
                      </p>
                    )}
                    {geri.s && geri.alt && (
                      <p className="fs alt-soyleyis">
                        {tx("Başka söyleyiş:")} <span lang={dil}>{geri.alt}</span>
                      </p>
                    )}
                  </div>
                  <div className="xp-rozetler">
                    {geri.xp ? (
                      <span className={`xpp${geri.xp < 0 ? " eksi" : ""}`} data-testid="geri-xp">
                        {geri.xp > 0 ? `+${geri.xp}` : `−${-geri.xp}`} {tx("XP")}
                      </span>
                    ) : null}
                    {geri.bonus ? (
                      <span className="xpp bonus" title={tx("Arka arkaya {SERI_UZUNLUGU} doğru", { SERI_UZUNLUGU })}>
                        {tx("🔥 Seri +")}
                        {geri.bonus}
                      </span>
                    ) : null}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className={`o2-alt meadow${tanisma ? " tanis-gizli" : ""}`}>
            {!tanisma && bitmedi && mod === "writing" && (
              <div className="wpanel">
                <small>{tx("YAZMA BECERİSİ • YAPRAĞI YAZ")}</small>
                <div className="wpanel-ust">
                  <p>
                    {kalip.kalip.includes("…")
                      ? tx("Boşluklara gelenleri sırayla yaz (ya da tüm cümleyi).")
                      : tx("Kalıp hazır, yalnız devamını yaz.")}
                  </p>
                  {duzen && (
                    <button
                      type="button"
                      className={`ek-ac${ekranKlavyesi ? " secili" : ""}`}
                      aria-pressed={ekranKlavyesi}
                      onMouseDown={odagiKoru}
                      onClick={ekKlavyeDegistir}
                    >
                      {tx("⌨ Klavye")}
                    </button>
                  )}
                </div>
                {/* Kalıp kutunun başında sabit durur; tüm cümle yazılırsa da kabul edilir. */}
                <label className="yaz-kutu" dir={yon}>
                  <span className="yaz-kalip" lang={dil}>
                    {kalip.kalip}
                  </span>
                  <input
                    key={idx}
                    ref={girdi}
                    id="in"
                    className="in"
                    lang={dil}
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    autoFocus
                    aria-label={tx("Cümlenin devamını yaz: {a}", { a: kalipGosterimi(kalip.kalip) })}
                    placeholder="…"
                    // Ekran klavyesi açıkken telefonun kendi klavyesi açılmasın.
                    inputMode={ekranKlavyesi ? "none" : undefined}
                    onKeyDown={(e) => e.key === "Enter" && kontrol()}
                  />
                </label>
                {ekranKlavyesi && duzen && <EkranKlavyesi duzen={duzen} dil={dil} girdi={girdi} />}
                {dil === "tr" && <TurkceHarfSeridi girdi={girdi} />}
                <button className="btn" onMouseDown={odagiKoru} onClick={kontrol}>
                  {tx("Kontrol et")}
                </button>
              </div>
            )}
            {!tanisma && bitmedi && mod === "speaking" && (
              <div className="wpanel">
                <small>{tx("KONUŞMA BECERİSİ • CÜMLENİ SÖYLE")}</small>
                <p>{tx("Mikrofona dokun ve cümleyi sesli söyle.")}</p>
                {konusmaDuzeni !== "yok" && (
                  <OkunusluMetin
                    metin={cumle}
                    okunus={simdiki.okunus}
                    dil={dil}
                    yon={yon}
                    duzen={konusmaDuzeni}
                    acik={basili === -1}
                    className="konusma-cumle"
                    data-basili={-1}
                    onPointerDown={basmaBasla}
                    onPointerUp={basmaBitti}
                    onPointerLeave={basmaCikti}
                    onContextMenu={(e) => e.preventDefault()}
                  />
                )}
                {konusmaYok && (
                  <div className="yp-mesaj" data-testid="konusma-yok">
                    {tx(
                      "Mikrofon çalışmıyor gibi. Bu çiçekte Konuşma yaprağın yerine Yazma sayılıyor; konuşmayı Chrome ya da Edge'de açabilirsin.",
                    )}
                  </div>
                )}
                <button className="btn pink" onClick={konus}>
                  {tx("🎤 Söyle")}
                </button>
                {konusmaYok && (
                  <button className="btn mint" onClick={() => modSec("writing")}>
                    {tx("Yazma ile devam et")}
                  </button>
                )}
                <button className="btn ghost" onClick={() => yaprakAc(false)}>
                  {tx("Atla")}
                </button>
              </div>
            )}
            {secmeli && uzunKalip && kalipSeridi}
            {secmeli && (
              <div className={uzun ? "ccards" : "crowns"}>
                {ogeler.map((o, i) => {
                  const kullanildi = acilan.includes(i);
                  return (
                    <button
                      key={i}
                      disabled={kullanildi}
                      lang={dil}
                      draggable={!kullanildi}
                      onClick={() => sec(i)}
                      onDragStart={(e: DragEvent) => e.dataTransfer.setData("text/plain", String(i))}
                      className={`${uzun ? "ccard" : "crown-pin"}${kullanildi ? " used" : ""}${yanlis === i ? " wrong" : ""}`}
                      data-basili={i}
                      onPointerDown={chipDuzeni === "basili" && o.kelimeOkunus ? basmaBasla : undefined}
                      onPointerUp={basmaBitti}
                      onPointerLeave={basmaCikti}
                    >
                      <span className="cn">{i + 1}</span>
                      {o.kelimeOkunus && chipDuzeni !== "yok" ? (
                        <OkunusluMetin
                          metin={o.kelime}
                          okunus={o.kelimeOkunus}
                          dil={dil}
                          duzen={chipDuzeni}
                          acik={basili === i}
                          className="cw"
                        />
                      ) : (
                        <span className="cw">{o.kelime}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Öğren adımı (YDS): Flower'ın cümleleri sırayla; kalıp vurgulu, Türkçesi, varsa "Aynı anlam" ve
 * diyalogda karşı tarafın cümlesi. Ses, mikrofon ve puanlı cevap yok; görülen cümle kaydedilir.
 */
function OgrenAdimi(p: {
  kalip: Seviye["kaliplar"][number];
  sira: number;
  dil: string;
  gorulmus: boolean;
  not?: YdsNotu;
  /** Öğren'den sonraki adımın adı (verilmezse "Oku"). */
  sonrakiAd?: string;
  onGor: (i: number) => void;
  onSonraki: () => void;
  onBitti: () => void;
}) {
  const N = p.kalip.ogeler.length;
  const i = Math.min(p.sira, N - 1);
  const o = p.kalip.ogeler[i]!;
  // Görülen cümle bir kez kaydedilir (onGor her çizimde yeni olabilir; yalnız cümle değişince çalışır).
  const { onGor } = p;
  useEffect(() => onGor(i), [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const son = i + 1 >= N;
  const kalipMetni = p.kalip.kalip.replace(/\s*…\s*$/, "");
  const tam = tamCumle(p.kalip, o);
  const bas = tam.startsWith(kalipMetni) ? kalipMetni : "";
  return (
    <div className="o2-cicek ogren-adimi" data-testid="ogren-adimi">
      <div className="ogren-kart">
        <div className="ogren-ust">
          <small>{tx("CÜMLE")}</small>
          <b>
            {i + 1} / {N}
          </b>
        </div>
        {o.karsi && (
          <p className="karsi-taraf" lang={p.dil} data-testid="karsi-taraf">
            💬 {o.karsi}
          </p>
        )}
        <p className="ogren-cumle" lang={p.dil} data-testid="ogren-cumle">
          {bas && <mark>{bas}</mark>}
          {tam.slice(bas.length)}
        </p>
        <p className="ogren-tr" data-testid="ogren-tr">
          {o.ceviri}
        </p>
        {o.alternatif && (
          <p className="ogren-alt">
            <small>{tx("AYNI ANLAM")}</small> <span lang={p.dil}>{o.alternatif}</span>
          </p>
        )}
        {son ? (
          <button className="btn" onClick={p.onBitti} data-testid="ogren-bitti">
            {p.sonrakiAd ? tx("{a} adımına geç →", { a: p.sonrakiAd }) : tx("Oku adımına geç →")}
          </button>
        ) : (
          <button className="btn" onClick={p.onSonraki} data-testid="ogren-sonraki">
            {tx("Sıradaki cümle →")}
          </button>
        )}
      </div>
      {p.not && <KalipKurali not={p.not} />}
    </div>
  );
}

/** Not metni: `*…*` arası İngilizce (lang="en", İ/I kuralı) ve vurgulu. */
export function NotMetni({ metin }: { metin: string }) {
  return (
    <>
      {notParcalari(metin).map((p, i) =>
        p.en ? (
          <em key={i} lang="en">
            {p.metin}
          </em>
        ) : (
          p.metin
        ),
      )}
    </>
  );
}

/** Kalıbın kısa kuralı (İngilizce → Türkçe kursu): çiçeği tanırken yaprakların altında. */
function KuralNotu({ not }: { not: string }) {
  return (
    <section className="kural-kart kural-notu" data-testid="kural-notu" aria-label={tx("Kalıbın kuralı")}>
      <h3>{tx("📘 Kalıbın kuralı")}</h3>
      <p className="kural-ana">
        <NotMetni metin={not} />
      </p>
    </section>
  );
}

/** YDS Öğren adımı: kalıbın kuralı, yapısı, tuzakları ve sınavda nasıl sorulduğu. */
function KalipKurali({ not }: { not: YdsNotu }) {
  return (
    <section className="kural-kart" data-testid="kalip-kurali" aria-label={tx("Kalıbın kuralı")}>
      <h3>{tx("📘 Kalıbın kuralı")}</h3>
      <p className="kural-ana">
        <NotMetni metin={not.kural} />
      </p>
      <div className="kural-yapi">
        <small>{tx("YAPI")}</small>
        {not.yapi.split(/\s+\|\s+/).map((y, i) => (
          <code key={i} lang="en">
            {y}
          </code>
        ))}
      </div>
      <div className="kural-dikkat">
        <small>{tx("⚠️ DİKKAT")}</small>
        <ul>
          {not.dikkat.map((d, i) => (
            <li key={i}>
              <NotMetni metin={d} />
            </li>
          ))}
        </ul>
      </div>
      <div className="kural-sinav">
        <small>{tx("🎯 SINAVDA")}</small>
        <p>
          <NotMetni metin={not.sinavda} />
        </p>
      </div>
    </section>
  );
}

/** Bu uzunluğun üstündeki kalıp çiçeğin göbeğine sığmaz: tamamı çiçeğin üstünde şerit olarak yazılır. */
const UZUN_KALIP = 22;

/** Göbekteki konu başlığı en çok iki satır: daha uzunu kelime sınırında kısaltılır. */
const KONU_SINIRI = 34;

/** Göbeğe sığacak kısa biçim: ilk kelimeler + "…". */
function kisalt(metin: string, sinir: number) {
  if (metin.length <= sinir) return metin;
  const kes = metin.slice(0, sinir);
  return `${kes.slice(0, Math.max(kes.lastIndexOf(" "), 8)).trim()}…`;
}

/** Çiçekteki bir yaprak: yer (0-7), yazı; tanışmada okunuş, durum ve ekran okuyucu etiketi de. */
type CicekYapragi = {
  yer: number;
  etiket: string;
  okunus?: string;
  duzen?: OkunusDuzeni;
  durum?: "secili" | "dinlendi";
  aria?: string;
};

/** Marka rehberindeki çiçek: üst üste binen pembe taç yapraklar, krem göbek. */
export function Cicek(p: {
  kalip: string;
  konu: string;
  /** Konu başlığının dili (öğrencinin ana dili; büyük harf o dilin kuralıyla). */
  konuDil?: string;
  dil: string;
  n: number;
  hedef: number;
  yapraklar: CicekYapragi[];
  /** Verilirse yapraklar dokunulabilir (tanışma). */
  onYaprak?: (yer: number) => void;
  kapaniyor?: boolean;
  onGobek?: () => void;
  /** Göbekte konu yerine gösterilen eylem ("▶ Başla"). */
  gobekEtiket?: string;
}) {
  const yerde = new Map(p.yapraklar.map((y) => [y.yer, y]));
  const goster = kisalt(p.kalip, UZUN_KALIP);
  // Harekeler (Arapça) yer kaplamaz: boyut harf sayısına göre.
  const uz = goster.replace(/\p{M}/gu, "").length;
  const boy = uz <= 6 ? 13 : uz <= 10 ? 10 : uz <= 15 ? 8 : 6.4;
  const aci = (s: number) => (360 / p.n) * s - 90;
  const gobekIci = (
    <>
      <span lang={p.dil} className="core-t" style={{ fontSize: `${boy}cqw` }}>
        {goster}
      </span>
      {/* Konu başlığı öğrencinin ana dilindedir: büyük harf o dilin kuralıyla (Türkçede i → İ, İngilizcede I). */}
      {p.gobekEtiket ? (
        <span lang={arayuzDili()} className="core-basla">
          {p.gobekEtiket}
        </span>
      ) : (
        <span lang={p.konuDil ?? "tr"} className="core-s">
          {kisalt(p.konu, KONU_SINIRI)}
        </span>
      )}
    </>
  );
  return (
    <div
      className={`cicek2${p.onYaprak ? " tanis" : ""}${p.kapaniyor ? " kapaniyor" : ""}`}
      role={p.onYaprak ? "group" : "img"}
      aria-label={p.kalip}
    >
      {Array.from({ length: p.n }, (_, s) => {
        const y = yerde.get(s);
        const durum = y !== undefined ? "dolu" : s === p.hedef ? "hedef" : "bos";
        return (
          <span
            key={s}
            className={`tac2 ${durum}${s % 2 ? " cift" : ""}${y?.durum ? ` ${y.durum}` : ""}`}
            style={{ "--a": `${aci(s)}deg` } as React.CSSProperties}
          />
        );
      })}
      {Array.from({ length: p.n }, (_, s) => {
        const y = yerde.get(s);
        if (y === undefined && s !== p.hedef) return null;
        const etiket = y?.etiket;
        const sinif = `tac2-yazi${etiket === undefined ? " soru" : ""}${etiket && etiket.length > 9 ? " kucuk" : ""}${y?.durum ? ` ${y.durum}` : ""}`;
        const stil = { "--a": `${aci(s)}deg` } as React.CSSProperties;
        const ic =
          y?.okunus && y.duzen && y.duzen !== "yok" ? (
            <OkunusluMetin metin={y.etiket} okunus={y.okunus} dil={p.dil} duzen={y.duzen} />
          ) : (
            <span lang={p.dil}>{etiket ?? "?"}</span>
          );
        if (p.onYaprak && y)
          return (
            <button
              key={s}
              type="button"
              className={sinif}
              style={stil}
              aria-label={y.aria ?? y.etiket}
              aria-pressed={y.durum === "secili"}
              onClick={() => p.onYaprak!(s)}
              data-testid="tanis-yaprak"
            >
              {ic}
            </button>
          );
        return (
          <span key={s} lang={p.dil} className={sinif} style={stil}>
            {ic}
          </span>
        );
      })}
      {p.onGobek ? (
        <button
          type="button"
          className="gobek2 dokun"
          onClick={p.onGobek}
          aria-label={p.gobekEtiket ? p.gobekEtiket.replace(/^\W+/u, "") : tx("Çiçeği tanı")}
          data-testid="gobek"
        >
          {gobekIci}
        </button>
      ) : (
        <span className="gobek2">{gobekIci}</span>
      )}
    </div>
  );
}

/**
 * Yazı ve okunuşu birlikte gösterir. onde: okunuş büyük, yazı küçük; esit: ikisi aynı boy;
 * basili: yazı, okunuş yalnız `acik` iken (uzun basınca); yazi/yok: yalnız yazı.
 */
function OkunusluMetin({
  metin,
  okunus,
  dil,
  duzen,
  acik,
  yon,
  className,
  ...olaylar
}: {
  metin: string;
  okunus?: string;
  dil: string;
  duzen: OkunusDuzeni;
  acik?: boolean;
  yon?: "rtl";
  className?: string;
} & React.HTMLAttributes<HTMLSpanElement>) {
  const okunusVar = !!okunus && (duzen === "onde" || duzen === "esit" || (duzen === "basili" && acik));
  const yazi = (
    <span className="om-yazi" lang={dil} dir={yon ?? "auto"}>
      {metin}
    </span>
  );
  return (
    <span className={`okunuslu ${duzen}${className ? ` ${className}` : ""}`} {...olaylar}>
      {okunusVar && duzen === "onde" && <Okunus metin={okunus!} dil={dil} className="om-okunus" />}
      {yazi}
      {okunusVar && duzen !== "onde" && <Okunus metin={okunus!} dil={dil} className="om-okunus" />}
    </span>
  );
}

/** Tanışmada alt kart: tam cümle, okunuşu, Türkçe anlamı ve (ilk yaprakta) harf damlası. */
function TanismaKarti({
  kalip,
  o,
  dil,
  yon,
}: {
  kalip: Seviye["kaliplar"][number];
  o: Seviye["kaliplar"][number]["ogeler"][number];
  dil: string;
  yon?: "rtl";
}) {
  const damla = kalip.harfDamlasi ?? [];
  return (
    <div className="fbox tanis-kart" data-testid="tanis-kart">
      <div>
        <p className="ft" lang={dil} dir={yon}>
          {tamCumle(kalip, o)}
        </p>
        {o.okunus && okunusModu(dil) !== "yok" && (
          <p className="fo">
            <Okunus metin={o.okunus} dil={dil} testId="okunus" />
          </p>
        )}
        <p className="fs">{o.ceviri}</p>
        {damla.length > 0 && (
          <p className="harf-damlasi" data-testid="harf-damlasi">
            {damla.map((d, i) => (
              <span key={d.harf}>
                {i > 0 && " · "}
                <b lang={dil} dir="ltr">
                  {d.harf}
                </b>{" "}
                = {d.okunus}
              </span>
            ))}
          </p>
        )}
      </div>
    </div>
  );
}

/** Çiçeğin açması için eksik becerileri anlatan kısa mesaj: "… her beceride 4 doğru yeter. Eksik: Dinleme 1/4." */
function eksikMesaji(d: CicekDurumu, sonrakiVar: boolean, konusmaYok: boolean): string {
  const sonu = sonrakiVar ? tx(" Sonra sıradaki çiçek açılır.") : "";
  const konusma = konusmaYok
    ? tx(" Konuşma yaprağın yerine Yazma sayılıyor; konuşmayı Chrome ya da Edge'de açabilirsin.")
    : "";
  const eksik = d.beceriler
    .filter((b) => !b.yarim)
    .map((b) => `${tx(BECERI_ADI[b.beceri])} ${b.dogru}/${d.acmaYaprak}`)
    .join(", ");
  return tx("Çiçeğin açması için her beceride {n} doğru yeter. Eksik: {eksik}.{sonu}{konusma}", {
    n: d.acmaYaprak,
    eksik,
    sonu,
    konusma,
  });
}

/** Dört beceri yaprağı: her biri puan / en fazla; altta çiçeğin toplamı, açma ve tam açma çizgileriyle. */
export function Yapraklar({ durum, kucuk }: { durum: CicekDurumu; kucuk?: boolean }) {
  return (
    <div className={`yapraklar${kucuk ? " kucuk" : ""}`} data-testid="yapraklar">
      {durum.beceriler.map((b) => (
        <div key={b.beceri} className={`yp${b.tamam ? " tamam" : ""}`}>
          <span className="yp-ad">
            {b.tamam ? "✓ " : ""}
            {tx(BECERI_ADI[b.beceri])}
            {b.yerine && (
              <small className="yp-yerine" title={tx("Mikrofon çalışmadığı için Yazma sayıldı")}>
                {" "}
                {tx("(Yazma)")}
              </small>
            )}
          </span>
          <span className="yp-cubuk" aria-hidden>
            <i style={{ width: `${(b.puan / b.enFazla) * 100}%` }} />
            {/* Açma çizgisi: becerinin yarısı (8 cümlede 4 doğru). */}
            <em className={b.yarim ? "gecti" : ""} style={{ left: "50%" }} />
          </span>
          <span className="yp-sayi">
            {b.puan}/{b.enFazla}
          </span>
        </div>
      ))}
      <div className={`yp yp-toplam${durum.acti ? " tamam" : ""}`}>
        <span className="yp-ad">{tx("Çiçek")}</span>
        <span className="yp-cubuk" aria-hidden>
          <i style={{ width: `${(durum.toplam / durum.enFazla) * 100}%` }} />
          <em className="tam" style={{ left: `${(durum.tamEsik / durum.enFazla) * 100}%` }} />
        </span>
        <span className="yp-sayi">
          {durum.toplam}/{durum.enFazla}
        </span>
      </div>
    </div>
  );
}

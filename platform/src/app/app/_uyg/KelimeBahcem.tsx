"use client";

import { arayuzDili, tx, yerel } from "@/lib/arayuz/dil";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import type { PaketIskeleti, Seviye } from "@/lib/icerik/sema";
import { grupBasligi, tamCumle } from "@/lib/icerik/yardimci";
import { gunNo } from "@/lib/ogrenme/gunluk";
import type { Kayit } from "@/lib/uygulama/kayit";
import { DILLER, SES_DILLERI } from "@/lib/uygulama/yardimci";
import {
  ALT_FILTRELER,
  DURUM_ADI,
  DURUMLAR,
  altFiltrede,
  aramayaUyar,
  bahceKelimeleri,
  kategoriSayilari,
  tekrarZamani,
  yeniOnce,
  YENI_GUN,
  zorMu,
  type AltFiltre,
  type BahceKelimesi,
} from "@/lib/kelime/bahce";
import {
  anlam,
  cicekKimligiCoz,
  KATEGORI_ADI,
  KATEGORILER,
  kategoride,
  TUR_ADI,
  type Kategori,
  type KelimeSozlugu,
  type SozlukKelimesi,
} from "@/lib/kelime/sozluk";
import {
  KAYNAK_ADI,
  KAYNAKLAR,
  kaynaktakiler,
  kelimeDogruMu,
  oturumSec,
  hedefBelirtme,
  soruAdi,
  SORU_TURLERI,
  soruUret,
  type Kaynak,
  type Ornek,
  type Soru,
  type SoruTuru,
} from "@/lib/kelime/tekrar";
import { guncelle, kelimeCevapla, kelimeIsaretle } from "./depo";
import { seviyeYukle, sozlukYukle } from "./icerik";
import { odagiKoru } from "./klavye";
import { soyle } from "./ses";

/** Sözlüğü bir kez indirir; hazır değilken `null`, hata olursa `false`. */
export function useSozluk(paket: PaketIskeleti): KelimeSozlugu | null | false {
  const [s, setS] = useState<KelimeSozlugu | null | false>(null);
  useEffect(() => {
    let iptal = false;
    sozlukYukle(paket).then(
      (v) => !iptal && setS(v),
      () => !iptal && setS(false),
    );
    return () => {
      iptal = true;
    };
  }, [paket]);
  return s;
}

/** Gereken seviyelerin içeriğini (cümleler + çeviriler) indirir. */
function useSeviyeler(paket: PaketIskeleti, gereken: number[]): Map<number, Seviye> {
  const anahtar = [...new Set(gereken)].sort().join(",");
  const [seviyeler, setSeviyeler] = useState<Map<number, Seviye>>(new Map());
  useEffect(() => {
    let iptal = false;
    const lv = anahtar ? anahtar.split(",").map(Number) : [];
    Promise.all(lv.map((i) => seviyeYukle(paket, i).then((s) => [i, s] as const))).then(
      (l) => !iptal && setSeviyeler(new Map(l)),
      () => {},
    );
    return () => {
      iptal = true;
    };
  }, [paket, anahtar]);
  return seviyeler;
}

/** Kelimenin bir çiçekteki örnek cümlesi. Çeviri yalnız ana dil içerik dili ise gösterilir. */
function ornekBul(
  sozluk: KelimeSozlugu,
  seviyeler: Map<number, Seviye>,
  id: string,
  cicek: string,
  ceviriVar: boolean,
): Ornek | undefined {
  const yer = cicekKimligiCoz(cicek);
  const kayit = sozluk.cicekler[cicek]?.find(([k]) => k === id);
  const yaprak = kayit?.[1];
  const s = yer && seviyeler.get(yer.lv);
  const kalip = s?.kaliplar[yer!.k];
  const oge = kalip?.ogeler[yaprak ?? -1];
  if (!s || !kalip || !oge) return undefined;
  return {
    en: tamCumle(kalip, oge),
    tr: ceviriVar ? oge.ceviri : undefined,
    cicek,
    baslik: tx("{ad} · Çiçek {b}: {kalip}", { ad: s.ad, b: yer!.k + 1, kalip: kalip.kalip }),
    yuzey: kayit?.[2],
  };
}

const ilkCicek = (k: BahceKelimesi) => Object.entries(k.g.c).sort((a, b) => a[1] - b[1])[0]?.[0] ?? "";

/** Çiçeğin adı (seviye iskeletinden, çevirisiz). */
function cicekAdi(paket: PaketIskeleti, cicek: string): string {
  const yer = cicekKimligiCoz(cicek);
  const s = yer && paket.seviyeler[yer.lv];
  const p = s?.kaliplar[yer!.k];
  return s && p ? `${p.kalip} · ${grupBasligi(p.grup)}` : "";
}

const tarih = (gun: number) =>
  new Date(gun * 864e5).toLocaleDateString(yerel(), {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

const turEtiketi = (s: SozlukKelimesi) =>
  s.t.map((t) => (arayuzDili() === "en" ? TUR_ADI[t][0] : `${TUR_ADI[t][0]} — ${TUR_ADI[t][1]}`)).join(", ");

function Dinle({ metin, dil, kucuk }: { metin: string; dil: string; kucuk?: boolean }) {
  return (
    <button
      type="button"
      className={`kb-dinle${kucuk ? " sm" : ""}`}
      aria-label={`${metin} dinle`}
      onClick={(e) => {
        e.stopPropagation();
        soyle(metin, SES_DILLERI[dil] ?? dil);
      }}
    >
      🔊
    </button>
  );
}

/** Ana dil bilinmiyorsa anlamları tahmin etmek yerine sorar. */
function AnaDilSor() {
  return (
    <div className="kb-anadil" role="group" aria-label={tx("Ana dilini seç")}>
      <b>{tx("Kelime anlamlarını hangi dilde görmek istersin?")}</b>
      <small>{tx("Ana dilini seç. Anlamlar ve çeviriler bu dilde gösterilir.")}</small>
      <div>
        {Object.entries(DILLER)
          .filter(([k]) => k !== "en")
          .map(([k, d]) => (
            <button key={k} className="chip" onClick={() => guncelle((x) => ({ ...x, native: k }))}>
              {d.ad}
            </button>
          ))}
      </div>
    </div>
  );
}

/** Anlam satırı: bilinmiyorsa açıkça söyler, tahmin göstermez. */
function Anlam({ s, anaDil, kisa }: { s: SozlukKelimesi; anaDil?: string; kisa?: boolean }) {
  const m = anlam(s, anaDil);
  if (m) return <span className="kb-anlam">{m}</span>;
  const dilAdi = anaDil && anaDil !== "tr" ? (DILLER[anaDil]?.ad ?? anaDil) : null;
  return (
    <span className="kb-anlam yok">
      {kisa
        ? tx("Anlam eklenmedi")
        : dilAdi
          ? tx("{dilAdi} anlamı henüz yok", { dilAdi })
          : tx("Anlam henüz eklenmedi")}
    </span>
  );
}

// --- Kelime Bahçem ekranı ---------------------------------------------------------------------------

export function KelimeBahcem({
  paket,
  kayit,
  onTekrar,
  onGeri,
  onBahce,
}: {
  paket: PaketIskeleti;
  kayit: Kayit;
  onTekrar: () => void;
  onGeri: () => void;
  onBahce: () => void;
}) {
  const sozluk = useSozluk(paket);
  const [kategori, setKategori] = useState<Kategori>("all");
  const [alt, setAlt] = useState<AltFiltre>("hepsi");
  const [arama, setArama] = useState("");
  const [secili, setSecili] = useState<string | null>(null);
  const bugun = gunNo(new Date());
  const anaDil = kayit.native;
  const dil = paket.hedefDil;

  const liste = useMemo(
    () => (sozluk ? bahceKelimeleri(kayit.kelime ?? {}, sozluk).sort(yeniOnce) : []),
    [sozluk, kayit.kelime],
  );
  const sayilar = useMemo(() => kategoriSayilari(liste), [liste]);
  const gorunen = liste.filter(
    (k) => kategoride(k.s, kategori, !!k.g.f) && altFiltrede(k.g, alt, bugun) && aramayaUyar(k, arama, anaDil),
  );
  const yeni = liste.filter((k) => bugun - k.g.i < YENI_GUN).length;
  const bekleyen = liste.filter((k) => tekrarZamani(k.g, bugun)).length;
  const seciliKelime = liste.find((k) => k.id === secili);

  return (
    <div className="kb" data-testid="kelime-bahcem">
      <div className="kb-ust">
        <button className="kb-geri" onClick={onGeri} aria-label={tx("Profile dön")}>
          ←
        </button>
        <div className="kb-baslik">
          <small>{tx("MY VOCABULARY GARDEN")}</small>
          <h2>{tx("Kelime Bahçem")}</h2>
        </div>
        <div className="kb-ozet">
          <span className="kb-say">
            <b data-testid="kelime-toplam">{liste.length}</b>
            <small>{tx("kelime")}</small>
          </span>
          <span className="kb-say">
            <b>{yeni}</b>
            <small>{tx("yeni")}</small>
          </span>
          <span className="kb-say">
            <b>{bekleyen}</b>
            <small>{tx("tekrar")}</small>
          </span>
        </div>
        <button className="btn sm pink kb-tekrar" onClick={onTekrar} disabled={!liste.length}>
          {tx("🔁 Tekrar et")}
        </button>
      </div>

      {!anaDil && <AnaDilSor />}

      {sozluk === false ? (
        <p className="kb-bos">{tx("Kelimeler yüklenemedi. Bağlantını kontrol edip sayfayı yenile.")}</p>
      ) : sozluk === null ? (
        <p className="kb-bos">{tx("Kelimeler hazırlanıyor…")}</p>
      ) : !liste.length ? (
        <div className="kb-bos">
          <span className="kb-tohum" aria-hidden>
            🌱
          </span>
          <b>{tx("Bahçen ilk kelimelerini bekliyor")}</b>
          <small>
            {tx("Bir çiçeğin 8 yaprağını tamamla; o çiçekte öğrendiğin kelimeler burada kendiliğinden büyür.")}
          </small>
          <button className="btn sm" onClick={onBahce}>
            {tx("Çiçeklere git")}
          </button>
        </div>
      ) : (
        <>
          <div className="kb-arac">
            <input
              className="in kb-ara"
              type="search"
              placeholder={tx("Kelime ya da anlam ara")}
              aria-label={tx("Kelime ara")}
              value={arama}
              onChange={(e) => setArama(e.target.value)}
            />
            <select
              className="kb-sec"
              aria-label={tx("Duruma göre süz")}
              value={alt}
              onChange={(e) => setAlt(e.target.value as AltFiltre)}
            >
              {ALT_FILTRELER.map((f) => (
                <option key={f} value={f}>
                  {tx(ALT_FILTRE_ADI[f])}
                </option>
              ))}
            </select>
          </div>
          <div className="kb-kat" role="tablist" aria-label={tx("Kelime türleri")}>
            {KATEGORILER.map((c) => (
              <button
                key={c}
                role="tab"
                aria-selected={c === kategori}
                className={c === kategori ? "on" : ""}
                onClick={() => setKategori(c)}
              >
                {c === "favorite" ? "★ " : ""}
                {KATEGORI_ADI[c][0]}
                <i data-testid={`say-${c}`}>{sayilar[c]}</i>
              </button>
            ))}
          </div>
          <div className="kb-liste" data-testid="kelime-listesi">
            {gorunen.length ? (
              gorunen.map((k) => (
                <div
                  key={k.id}
                  role="button"
                  tabIndex={0}
                  className={`kb-kart${k.g.d ? ` d-${k.g.d}` : ""}`}
                  onClick={() => setSecili(k.id)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setSecili(k.id))}
                >
                  <span className="kb-k-ust">
                    <b lang={dil}>{k.s.w}</b>
                    <button
                      className={`kb-yildiz${k.g.f ? " on" : ""}`}
                      aria-label={k.g.f ? tx("Favorilerden çıkar") : tx("Favorilere ekle")}
                      aria-pressed={!!k.g.f}
                      onClick={(e) => {
                        e.stopPropagation();
                        kelimeIsaretle(k.id, { f: !k.g.f });
                      }}
                    >
                      {k.g.f ? "★" : "☆"}
                    </button>
                  </span>
                  <span className="kb-turler">
                    {k.s.t.map((t) => (
                      <i key={t} className={`t-${t}`}>
                        {tx(TUR_ADI[t][1])}
                      </i>
                    ))}
                    {bugun - k.g.i < YENI_GUN && <i className="t-yeni">{tx("Yeni")}</i>}
                    {zorMu(k.g) && <i className="t-zor">{tx("Zorlandın")}</i>}
                  </span>
                  <Anlam s={k.s} anaDil={anaDil} kisa />
                  <small className="kb-cicek">🌸 {cicekAdi(paket, ilkCicek(k))}</small>
                </div>
              ))
            ) : (
              <p className="kb-bos">
                {tx("Bu süzgece uyan kelime yok.")}
                {alt === "zor" && (
                  <>
                    <br />
                    {tx(ZOR_ACIKLAMA)}
                  </>
                )}
              </p>
            )}
          </div>
        </>
      )}
      {seciliKelime && sozluk && (
        <KelimeDetay paket={paket} sozluk={sozluk} k={seciliKelime} anaDil={anaDil} onKapat={() => setSecili(null)} />
      )}
    </div>
  );
}

/** Zorlandıklarım'ın nasıl dolduğu: süzgeç boşken ve kelime kartında gösterilir. */
const ZOR_ACIKLAMA = "Tekrarda yanlış bildiğin kelimeler Zorlandıklarım'a girer; art arda 2 kez doğru bilince çıkar.";

const ALT_FILTRE_ADI: Record<AltFiltre, string> = {
  hepsi: "Tüm durumlar",
  yeni: "Yeni öğrendiklerim",
  tekrar: "Tekrar zamanı gelenler",
  zor: "Zorlandıklarım",
  o: "Learning — Öğreniyorum",
  b: "Learned — Öğrendim",
  t: "Needs Practice — Tekrar etmeliyim",
};

/** Kelime kartının ayrıntısı: 8 bilgi + çiçek bağlamları + durum ve favori. */
export function KelimeDetay({
  paket,
  sozluk,
  k,
  anaDil,
  onKapat,
  salt,
}: {
  paket: PaketIskeleti;
  sozluk: KelimeSozlugu;
  k: BahceKelimesi;
  anaDil?: string;
  onKapat: () => void;
  /** Çiçek özeti gibi yerlerde durum/favori düğmeleri gizlenir. */
  salt?: boolean;
}) {
  const dil = paket.hedefDil;
  const cicekler = Object.entries(k.g.c).sort((a, b) => a[1] - b[1]);
  const seviyeler = useSeviyeler(
    paket,
    cicekler.map(([c]) => cicekKimligiCoz(c)?.lv ?? 0),
  );
  const ceviriVar = anaDil === paket.kaynakDil;
  const kapat = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    kapat.current?.focus();
    const f = (e: KeyboardEvent) => e.key === "Escape" && onKapat();
    document.addEventListener("keydown", f);
    return () => document.removeEventListener("keydown", f);
  }, [onKapat]);

  return (
    <div className="uyg-modal kb-modal" onClick={(e) => e.target === e.currentTarget && onKapat()}>
      <div className="mc kb-detay" role="dialog" aria-modal="true" aria-label={tx("{w} kelime kartı", { w: k.s.w })}>
        <button ref={kapat} className="kb-kapat" onClick={onKapat} aria-label={tx("Kapat")}>
          ×
        </button>
        <small className="kb-etiket">{tx("WORD")}</small>
        <div className="kb-d-kelime">
          <h2 lang={dil}>{k.s.w}</h2>
          <Dinle metin={k.s.w} dil={dil} />
        </div>
        <dl className="kb-alanlar">
          <dt>{tx("Tür")}</dt>
          <dd>{turEtiketi(k.s)}</dd>
          <dt>{anaDil ? (DILLER[anaDil]?.ad ?? anaDil) : tx("Anlam")}</dt>
          <dd>
            <Anlam s={k.s} anaDil={anaDil} />
          </dd>
          <dt>{TURK_HARFLI_OKUNUS.has(dil) ? tx("Okunuş") : tx("Telaffuz")}</dt>
          <dd>
            {k.s.ipa ? (
              <Okunus ipa={k.s.ipa} dil={dil} />
            ) : (
              <span className="yok">{tx("Kayıt yok, dinleyebilirsin")}</span>
            )}
          </dd>
          <dt>{tx("Öğrenildi")}</dt>
          <dd>{tarih(k.g.i)}</dd>
        </dl>
        <div className="kb-ornekler">
          {cicekler.map(([c, gun], i) => {
            const o = ornekBul(sozluk, seviyeler, k.id, c, ceviriVar);
            return (
              <div key={c} className="kb-ornek">
                <small>
                  🌸 {cicekAdi(paket, c)} · {i === 0 ? tx("ilk karşılaşma") : tx("tekrar karşılaşma")} {tarih(gun)}
                </small>
                {o ? (
                  <>
                    <p lang={dil}>
                      <b>{tx("Example:")}</b> {o.en} <Dinle metin={o.en} dil={dil} kucuk />
                    </p>
                    {o.tr ? (
                      <p>
                        <b>{tx("Türkçesi:")}</b> {o.tr}
                      </p>
                    ) : anaDil && anaDil !== paket.kaynakDil ? (
                      <p className="yok">
                        {tx("Bu cümlenin {dil} çevirisi henüz yok.", { dil: tx(DILLER[anaDil]?.ad ?? anaDil) })}
                      </p>
                    ) : null}
                  </>
                ) : (
                  <p className="yok">{tx("Örnek yükleniyor…")}</p>
                )}
              </div>
            );
          })}
        </div>
        {!salt && (
          <>
            <div className="kb-durum" role="radiogroup" aria-label={tx("Durum")}>
              {DURUMLAR.map((d) => (
                <button
                  key={d}
                  role="radio"
                  aria-checked={(k.g.d ?? "o") === d}
                  className={(k.g.d ?? "o") === d ? `on d-${d}` : ""}
                  onClick={() => kelimeIsaretle(k.id, { d })}
                >
                  {tx(DURUM_ADI[d][1])}
                  <small>{DURUM_ADI[d][0]}</small>
                </button>
              ))}
            </div>
            <div className="kb-d-alt">
              <button
                className={`btn sm${k.g.f ? " pink" : " mint"}`}
                onClick={() => kelimeIsaretle(k.id, { f: !k.g.f })}
              >
                {k.g.f ? tx("★ Favorilerde") : tx("☆ Favorilere ekle")}
              </button>
              {k.g.r && (
                <small>
                  {tx("Tekrar:")} {k.g.r.d} {tx("doğru ·")} {k.g.r.y} {tx("yanlış")}
                </small>
              )}
            </div>
            {zorMu(k.g) && (
              <p className="kb-zor-not" data-testid="zor-not">
                <b>{tx("Zorlandıklarım'da")}</b> {tx(ZOR_ACIKLAMA)}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// --- Çiçek tamamlama özeti ---------------------------------------------------------------------------

/** İlk çiçek açılışında bir kez gösterilen kısa tanıtım (cihaz başına). */
const TANITIM_ANAHTARI = "pl-kelime-tanitim";

function tanitimGorulduMu(): boolean {
  try {
    return localStorage.getItem(TANITIM_ANAHTARI) === "1";
  } catch {
    return true;
  }
}

/**
 * Çiçek bitince: o çiçeğin kelimeleri. Çiçek açtıysa (ya da 8 yaprağı tamamsa) kelimeler bahçeye
 * geçmiştir, yeni girenler pembe; henüz açmadıysa bahçede olmayanlar kesik çizgili ("açınca geçecek").
 */
export function CicekKelimeleri({
  paket,
  kayit,
  seviye,
  sv,
  k,
  onceki,
  gecti,
  onKelimeBahcem,
}: {
  paket: PaketIskeleti;
  kayit: Kayit;
  seviye: Seviye;
  sv: number;
  k: number;
  /** Çiçeğe başlamadan önce bahçede olan kelimeler. */
  onceki: Set<string>;
  /** Çiçek açtı mı ya da 8 yaprağı tamam mı (kelimeler bahçeye geçer). */
  gecti: boolean;
  onKelimeBahcem: () => void;
}) {
  const sozluk = useSozluk(paket);
  const [secili, setSecili] = useState<string | null>(null);
  // Ekran çiçek bitince açılır (istemcide); tanıtım yalnız ilk açan çiçekte, cihaz başına bir kez.
  const [tanitim, setTanitim] = useState(() => gecti && !tanitimGorulduMu());
  const cicek = `${sv}-${k}`;
  const dil = paket.hedefDil;
  if (!sozluk) return <div className="kb-ozetkart">{sozluk === null ? tx("Kelimeler hazırlanıyor…") : null}</div>;
  const kelimeler = (sozluk.cicekler[cicek] ?? []).filter(([id]) => sozluk.kelimeler[id]);
  const bahcede = (id: string) => !!kayit.kelime?.[id];
  const yeniler = gecti ? kelimeler.filter(([id]) => !onceki.has(id)) : kelimeler.filter(([id]) => !bahcede(id));
  const zaten = kelimeler.length - yeniler.length;
  const sec = secili ? sozluk.kelimeler[secili] : undefined;
  const kalip = seviye.kaliplar[k]!;
  const giris = secili ? kayit.kelime?.[secili] : undefined;
  const tanitimKapat = () => {
    setTanitim(false);
    try {
      localStorage.setItem(TANITIM_ANAHTARI, "1");
    } catch {
      /* yok sayılır */
    }
  };
  return (
    <div className="kb-ozetsutun">
      {tanitim && (
        <div className="kb-tanitim" role="status" data-testid="kelime-tanitim">
          <Image src="/img/cicek-maskot.svg" unoptimized alt="" width={48} height={48} />
          <div>
            <small>{tx("YENİ")}</small>
            <p>{tx("Açtığın her çiçeğin kelimeleri Kelime Bahçem'e geçer. Orada tekrar edip taze tutarsın.")}</p>
          </div>
          <button type="button" onClick={tanitimKapat}>
            {tx("Anladım")}
          </button>
        </div>
      )}
      <div className="kb-ozetkart" data-testid="cicek-kelimeleri">
        <small className="kb-etiket">{tx("WORDS IN THIS FLOWER")}</small>
        <div className="kb-ozet-ust">
          <Image
            src={gecti ? "/img/kelime/kelime-bahcem.svg" : "/img/kelime/tomurcuk.svg"}
            unoptimized
            alt=""
            width={52}
            height={52}
          />
          <div>
            <p className="kb-ozet-baslik">
              {gecti && yeniler.length > 0 ? (
                <span data-testid="yeni-kelime">{tx("+{n} yeni kelime bahçene geçti", { n: yeniler.length })}</span>
              ) : !gecti && yeniler.length > 0 ? (
                <span data-testid="gelecek-kelime">
                  {tx("Çiçek açınca {n} yeni kelime bahçene geçecek", { n: yeniler.length })}
                </span>
              ) : (
                // Kelimeler daha önce (başka bir çiçekle ya da beceriyle) geçtiyse "0 yeni" demek yanıltır.
                <span data-testid="kelime-zaten">
                  {tx("Bu çiçekteki {n} kelime zaten Kelime Bahçem'de.", { n: kelimeler.length })}
                </span>
              )}
            </p>
            {yeniler.length > 0 && (
              <small className="kb-ozet-alt">
                {gecti
                  ? tx("Bu çiçekteki {n} kelimenin hepsi artık Kelime Bahçem'de.", { n: kelimeler.length })
                  : zaten > 0
                    ? tx("{n} kelime zaten bahçende. Çiçek açınca kalanlar da geçer.", { n: zaten })
                    : tx("Çiçek açınca hepsi Kelime Bahçem'e geçer.")}
              </small>
            )}
          </div>
        </div>
        <div className="kb-cips">
          {kelimeler.map(([id]) => {
            const yeni = gecti ? !onceki.has(id) : !bahcede(id);
            return (
              <button
                key={id}
                className={`kb-cip${yeni ? (gecti ? " yeni" : " gelecek") : ""}${secili === id ? " on" : ""}`}
                lang={dil}
                onClick={() => setSecili(secili === id ? null : id)}
              >
                {sozluk.kelimeler[id]!.w}
              </button>
            );
          })}
        </div>
        {yeniler.length > 0 && (
          <p className="kb-aciklama">
            {gecti ? (
              <>
                <i className="kb-cip yeni">{tx("pembe")}</i> {tx("bu çiçekle bahçene yeni geçenler")}
              </>
            ) : (
              <>
                <i className="kb-cip gelecek">{tx("kesik çizgili")}</i> {tx("çiçek açınca bahçene geçecek")}
              </>
            )}
          </p>
        )}
        {sec && secili && (
          <div className="kb-mini">
            <div className="kb-d-kelime">
              <b lang={dil}>{sec.w}</b>
              <Dinle metin={sec.w} dil={dil} kucuk />
              {sec.ipa && (
                <small>
                  <Okunus ipa={sec.ipa} dil={dil} />
                </small>
              )}
            </div>
            <small>{turEtiketi(sec)}</small>
            <Anlam s={sec} anaDil={kayit.native} />
            {(() => {
              const j = sozluk.cicekler[cicek]?.find(([x]) => x === secili)?.[1] ?? 0;
              const o = kalip.ogeler[j]!;
              return (
                <p lang={dil}>
                  {tamCumle(kalip, o)}
                  {kayit.native === paket.kaynakDil && <span lang={paket.kaynakDil}> — {o.ceviri}</span>}
                </p>
              );
            })()}
            {giris && bahcede(secili) && (
              <button className="kb-link" onClick={() => kelimeIsaretle(secili, { f: !giris.f })}>
                {giris.f ? tx("★ Favorilerde") : tx("☆ Favorilere ekle")}
              </button>
            )}
          </div>
        )}
        <div className="kb-ozet-alt-satir">
          <p className="kb-not">
            {gecti
              ? tx("Tekrar ederek kelimelerini taze tut.")
              : tx("Bahçendeki kelimeleri şimdiden tekrar edebilirsin.")}
          </p>
          <button className="btn sm mint" onClick={onKelimeBahcem}>
            {tx("Kelime Bahçem'e git")}
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Tekrar ------------------------------------------------------------------------------------------

type Sonuc = { id: string; dogru: boolean };

export function KelimeTekrar({
  paket,
  kayit,
  hemen,
  onBitti,
}: {
  paket: PaketIskeleti;
  kayit: Kayit;
  /** Bugün'deki "Kelimelerini tazele" kartından: tekrar zamanı gelenlerle kurulum ekranı atlanır. */
  hemen?: boolean;
  onBitti: () => void;
}) {
  const sozluk = useSozluk(paket);
  const bugun = gunNo(new Date());
  const [tur, setTur] = useState<SoruTuru>("kart");
  const [kaynak, setKaynak] = useState<Kaynak>("tekrar");
  const [oturum, setOturum] = useState<BahceKelimesi[] | null>(null);
  const [n, setN] = useState(0);
  const [sonuclar, setSonuclar] = useState<Sonuc[]>([]);

  const liste = useMemo(() => (sozluk ? bahceKelimeleri(kayit.kelime ?? {}, sozluk) : []), [sozluk, kayit.kelime]);
  const anaDil = kayit.native;
  const ceviriVar = anaDil === paket.kaynakDil;
  // Oturumdaki ve şık havuzundaki kelimelerin örnek cümleleri için gereken seviyeler.
  const havuz = useMemo(() => liste.slice(0, 400), [liste]);
  const gerekenSeviyeler = oturum ? [...oturum, ...havuz].map((k) => cicekKimligiCoz(ilkCicek(k))?.lv ?? 0) : [];
  const seviyeler = useSeviyeler(paket, gerekenSeviyeler);
  const ornekler = useMemo(() => {
    const m = new Map<string, Ornek>();
    if (!sozluk || !oturum) return m;
    for (const k of [...oturum, ...havuz]) {
      const o = ornekBul(sozluk, seviyeler, k.id, ilkCicek(k), ceviriVar);
      if (o) m.set(k.id, o);
    }
    return m;
  }, [sozluk, oturum, havuz, seviyeler, ceviriVar]);
  const hazir = gerekenSeviyeler.every((lv) => seviyeler.has(lv));
  // Soru her kelime için bir kez üretilir (cevap sırasında şıklar değişmesin).
  const [oturumNo, setOturumNo] = useState(0);
  const [soruKaydi, setSoruKaydi] = useState<{ anahtar: string; soru: Soru } | null>(null);
  const anahtar = oturum && hazir && n < oturum.length ? `${oturumNo}-${n}` : null;
  if (anahtar && soruKaydi?.anahtar !== anahtar)
    setSoruKaydi({ anahtar, soru: soruUret(tur, oturum![n]!, havuz, ornekler, anaDil) });
  const soru = anahtar && soruKaydi?.anahtar === anahtar ? soruKaydi.soru : null;
  const [hemenBasladi, setHemenBasladi] = useState(false);
  if (hemen && !hemenBasladi && sozluk && !oturum) {
    setHemenBasladi(true);
    if (kaynaktakiler(liste, "tekrar", bugun).length) {
      setOturumNo((x) => x + 1);
      setOturum(oturumSec(liste, "tekrar", bugun));
    }
  }

  if (!sozluk)
    return <p className="sub">{sozluk === null ? tx("Kelimeler hazırlanıyor…") : tx("Kelimeler yüklenemedi.")}</p>;

  if (!oturum)
    return (
      <div className="kb kb-kurulum" data-testid="kelime-tekrar">
        <div className="kb-ust">
          <button className="kb-geri" onClick={onBitti} aria-label={tx("Kelime Bahçem'e dön")}>
            ←
          </button>
          <div className="kb-baslik">
            <small>{tx("WORD PRACTICE")}</small>
            <h2>{tx("Kelime tekrarı")}</h2>
          </div>
        </div>
        {!anaDil && <AnaDilSor />}
        <div className="kb-turlar" role="radiogroup" aria-label={tx("Tekrar biçimi")}>
          {SORU_TURLERI.map((t) => (
            <button
              key={t}
              role="radio"
              aria-checked={t === tur}
              className={t === tur ? "on" : ""}
              onClick={() => setTur(t)}
            >
              <b>{tx(soruAdi(t, paket.hedefDil)[0])}</b>
              <small>{tx(soruAdi(t, paket.hedefDil)[1])}</small>
            </button>
          ))}
        </div>
        <div className="kb-kaynak" role="radiogroup" aria-label={tx("Hangi kelimeler")}>
          {KAYNAKLAR.map((c) => {
            const say = kaynaktakiler(liste, c, bugun).length;
            return (
              <button
                key={c}
                role="radio"
                aria-checked={c === kaynak}
                className={c === kaynak ? "on" : ""}
                disabled={!say}
                onClick={() => setKaynak(c)}
              >
                {tx(KAYNAK_ADI[c])} <i>{say}</i>
              </button>
            );
          })}
        </div>
        <button
          className="btn"
          disabled={!kaynaktakiler(liste, kaynak, bugun).length}
          onClick={() => {
            setSonuclar([]);
            setN(0);
            setOturumNo((x) => x + 1);
            setOturum(oturumSec(liste, kaynak, bugun));
          }}
        >
          {tx("Başla")}
        </button>
        <p className="kb-not">
          {tx("Tekrar XP ve çiçek ilerlemeni değiştirmez; yalnız kelimenin bir sonraki tekrar gününü ayarlar.")}
        </p>
      </div>
    );

  if (n >= oturum.length) {
    const dogru = sonuclar.filter((s) => s.dogru).length;
    const yanlislar = sonuclar.filter((s) => !s.dogru).map((s) => liste.find((k) => k.id === s.id)!);
    return (
      <div className="kb kb-son" data-testid="tekrar-sonuc">
        <small className="kb-etiket">{tx("PRACTICE COMPLETE")}</small>
        <h2>
          {dogru} / {sonuclar.length} {tx("doğru")}
        </h2>
        {yanlislar.length > 0 ? (
          <>
            <p className="kb-not">{tx("Bu kelimeler yarın tekrar karşına çıkacak:")}</p>
            <div className="kb-cips">
              {yanlislar.map((k) => (
                <span key={k.id} className="kb-cip" lang={paket.hedefDil}>
                  {k.s.w}
                </span>
              ))}
            </div>
          </>
        ) : (
          <p className="kb-not">{tx("Harika! Doğru bildiğin kelimelerin tekrar aralığı uzadı.")}</p>
        )}
        <button className="btn" onClick={() => setOturum(null)}>
          {tx("Yeni tekrar")}
        </button>
        <button className="btn ghost" onClick={onBitti}>
          {tx("Kelime Bahçem'e dön")}
        </button>
      </div>
    );
  }

  const cevap = (dogru: boolean) => {
    const k = oturum[n]!;
    kelimeCevapla(k.id, dogru);
    setSonuclar((s) => [...s, { id: k.id, dogru }]);
  };

  return (
    <div className="kb kb-soru" data-testid="tekrar-soru">
      <div className="kb-ilerleme">
        <button className="kb-geri" onClick={() => setOturum(null)} aria-label={tx("Tekrarı bitir")}>
          ×
        </button>
        <span>
          <i style={{ width: `${(n / oturum.length) * 100}%` }} />
        </span>
        <small>
          {n + 1} / {oturum.length}
        </small>
      </div>
      {soru ? (
        <SoruKarti
          key={`${n}-${soru.k.id}`}
          soru={soru}
          dil={paket.hedefDil}
          anaDil={anaDil}
          onCevap={cevap}
          onSonraki={() => setN(n + 1)}
        />
      ) : (
        <p className="sub">{tx("Hazırlanıyor…")}</p>
      )}
    </div>
  );
}

function SoruKarti({
  soru,
  dil,
  anaDil,
  onCevap,
  onSonraki,
}: {
  soru: Soru;
  dil: string;
  anaDil?: string;
  onCevap: (dogru: boolean) => void;
  onSonraki: () => void;
}) {
  const [cevaplandi, setCevaplandi] = useState<null | { dogru: boolean; secim?: string }>(null);
  const [acik, setAcik] = useState(false);
  const girdi = useRef<HTMLInputElement>(null);
  const k = soru.k;
  const bitir = (dogru: boolean, secim?: string) => {
    if (cevaplandi) return;
    setCevaplandi({ dogru, secim });
    onCevap(dogru);
    if (dogru) soyle(k.s.w, SES_DILLERI[dil] ?? dil);
  };
  const cevapBilgisi = (
    <div className={`kb-cevap ${cevaplandi?.dogru ? "ok" : "no"}`}>
      <b lang={dil}>{k.s.w}</b> <Dinle metin={k.s.w} dil={dil} kucuk /> · <Anlam s={k.s} anaDil={anaDil} />
      {soru.ornek && (
        <p lang={dil}>
          {soru.ornek.en}
          {soru.ornek.tr && <span lang="tr"> — {soru.ornek.tr}</span>}
        </p>
      )}
    </div>
  );

  let govde: React.ReactNode;
  if (soru.tur === "kart") {
    govde = (
      <>
        <small className="kb-etiket">{acik ? tx("MEANING") : tx("DO YOU KNOW THIS WORD?")}</small>
        <button
          className={`kb-flash${acik ? " acik" : ""}`}
          onClick={() => setAcik(true)}
          aria-label={tx("Kartı çevir")}
        >
          <span className="kb-flash-on" lang={dil}>
            {k.s.w}
            {k.s.ipa && (
              <small>
                <Okunus ipa={k.s.ipa} dil={dil} />
              </small>
            )}
          </span>
          {acik ? (
            <span className="kb-flash-arka">
              <small>{turEtiketi(k.s)}</small>
              <Anlam s={k.s} anaDil={anaDil} />
              {soru.ornek && (
                <span className="kb-flash-ornek">
                  <span lang={dil}>{soru.ornek.en}</span>
                  {soru.ornek.tr && <span lang="tr">{soru.ornek.tr}</span>}
                </span>
              )}
            </span>
          ) : (
            <span className="kb-flash-ipucu">{tx("Çevirmek için dokun")}</span>
          )}
        </button>
        <Dinle metin={k.s.w} dil={dil} />
        {acik && !cevaplandi && (
          <div className="kb-iki">
            <button className="btn sm ghost" onClick={() => bitir(false)}>
              {tx("Bilemedim")}
            </button>
            <button className="btn sm" onClick={() => bitir(true)}>
              {tx("Bildim")}
            </button>
          </div>
        )}
      </>
    );
  } else if (soru.tur === "anlam" || soru.tur === "secmeli") {
    const baslik =
      soru.tur === "secmeli"
        ? "CHOOSE THE MISSING WORD"
        : soru.ipucu === "kelime"
          ? "WHAT DOES IT MEAN?"
          : "WHICH TRANSLATION MATCHES?";
    govde = (
      <>
        <small className="kb-etiket">{baslik}</small>
        {soru.tur === "secmeli" ? (
          <p className="kb-soru-metin" lang={dil}>
            {soru.bosluklu}
            {soru.ornek.tr && <small lang="tr">{soru.ornek.tr}</small>}
          </p>
        ) : soru.ipucu === "kelime" ? (
          <p className="kb-soru-kelime" lang={dil}>
            {k.s.w} <Dinle metin={k.s.w} dil={dil} kucuk />
          </p>
        ) : (
          <p className="kb-soru-metin" lang={dil}>
            {vurgula(soru.ornek!.en, k)} <Dinle metin={soru.ornek!.en} dil={dil} kucuk />
          </p>
        )}
        <div className="kb-siklar">
          {soru.secenekler.map((s) => (
            <button
              key={s}
              lang={soru.tur === "secmeli" ? dil : undefined}
              disabled={!!cevaplandi}
              className={
                cevaplandi && s === soru.dogru ? "ok" : cevaplandi?.secim === s && !cevaplandi.dogru ? "no" : ""
              }
              onClick={() => bitir(s === soru.dogru, s)}
            >
              {s}
            </button>
          ))}
        </div>
      </>
    );
  } else {
    const kontrol = () => bitir(kelimeDogruMu(girdi.current?.value ?? "", soru.kabul));
    govde = (
      <>
        <small className="kb-etiket">{tx("WRITE IT IN ENGLISH")}</small>
        {soru.anlam ? (
          <p className="kb-soru-kelime">{soru.anlam}</p>
        ) : (
          <p className="kb-soru-metin" lang={dil}>
            {soru.bosluklu}
            {soru.ornek?.tr && <small lang="tr">{soru.ornek.tr}</small>}
          </p>
        )}
        <input
          ref={girdi}
          id="in"
          className="in"
          lang={dil}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          autoFocus
          disabled={!!cevaplandi}
          aria-label={tx(`${hedefBelirtme(dil)} yaz`)}
          onKeyDown={(e) => e.key === "Enter" && kontrol()}
        />
        {!cevaplandi && (
          <div className="kb-iki">
            <button className="btn sm ghost" onClick={() => bitir(false)}>
              {tx("Bilmiyorum")}
            </button>
            <button className="btn sm" onMouseDown={odagiKoru} onClick={kontrol}>
              {tx("Kontrol et")}
            </button>
          </div>
        )}
      </>
    );
  }
  return (
    <div className="kb-sorukart">
      {govde}
      {cevaplandi && (
        <>
          {cevapBilgisi}
          <button className="btn" autoFocus onClick={onSonraki}>
            {tx("Devam →")}
          </button>
        </>
      )}
    </div>
  );
}

/** Örnek cümlede kelimeyi kalın gösterir. */
function vurgula(cumle: string, k: BahceKelimesi) {
  const re = new RegExp(`\\b(${k.s.w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\w*)`, "i");
  const m = re.exec(cumle);
  if (!m) return cumle;
  return (
    <>
      {cumle.slice(0, m.index)}
      <b>{m[0]}</b>
      {cumle.slice(m.index + m[0].length)}
    </>
  );
}

/**
 * Telaffuz: IPA "/…/" içinde; Arapça ve Rusçada listedeki Türk harfleriyle okunuş ("ibtisâma",
 * "rabOta": büyük harf vurgulu ses), soldan sağa.
 */
const TURK_HARFLI_OKUNUS = new Set(["ar", "ru"]);
function Okunus({ ipa, dil }: { ipa: string; dil: string }) {
  return TURK_HARFLI_OKUNUS.has(dil) ? <span lang="tr">{ipa}</span> : <span lang={dil}>/{ipa}/</span>;
}

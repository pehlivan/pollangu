"use client";

import Image from "next/image";
import { use, useEffect, useRef, useState } from "react";
import type { Kayit } from "@/lib/uygulama/kayit";
import type { PaketIskeleti, Seviye } from "@/lib/icerik/sema";
import { SES_DILLERI } from "@/lib/uygulama/yardimci";
import { cicekAnahtari } from "@/lib/ogrenme/cicekPuani";
import { gunNo } from "@/lib/ogrenme/gunluk";
import { ozellikAcik } from "@/lib/ayar/ozellikler";
import { SinavOyunu } from "./Oyun";
import { toeflFlowerId } from "@/lib/sinav/toeflDefter";
import { toeflCicekSonucu, toeflDogru, toeflGuncelle, toeflParca, toeflZorluk } from "./depo";
import { dinle, konusmaKullanilamaz, sesiDurdur, sesVarMi, soyle, tanimaVarMi, YAVAS_HIZ } from "./ses";
import {
  bosluklar,
  cumleDogruMu,
  cumlelereBol,
  harfDogruMu,
  kalipVurgula,
  kelimeSayisi,
  konusmaSatirlari,
  TOEFL_PARCA_TURU_KUTU,
  TOEFL_PROGRAM_SAYISI,
  TOEFL_SIKLAR,
  toeflSeviyesi,
  toeflYukle,
  type ToeflParca,
  type ToeflSik,
  type ToeflSoru,
  type ToeflVerisi,
} from "@/lib/sinav/toefl";
import {
  adimAcikMi,
  cevapDizisiYaz,
  cevaplanan,
  dogruSayisi,
  parcaAdimlari,
  siradakiAdim,
  siradakiParca,
  SORU_TURU_UZUNLUK,
  TAHMIN_OKUMA_ESIGI,
  TAHMIN_URETIM_ESIGI,
  TOEFL_ADIM_ADI,
  TOEFL_ADIMLARI,
  TOEFL_SEVIYESI,
  toeflFlowerBittiMi,
  toeflTahmini,
  turlarBittiMi,
  type ToeflAdimi,
  type ToeflIlerlemesi,
} from "@/lib/sinav/toeflIlerleme";
import { geriBildirimIste, type GeriBildirimCevabi } from "./toeflGeriBildirim";
import { bildirBaglantisi } from "@/lib/sinav/toeflGeriBildirim";

/*
 * TOEFL Bahçesi. Kovan › Sınavlar altında, YDS gibi ayrı bir yan yol: ilerlemesi `kayit.sinav.toefl`'da
 * durur; seviye, "Açılan çiçek", sulama serisi, XP, lig ve Kelime Bahçem değişmez. Parça merkezli:
 * Oku → 3 Flower → Dinle → Görev → Soru Turu (+ Parça Turu). Veri yalnız bu ekranlar açılınca yüklenir.
 * Arayüz yalnız Türkçe (Kovan ana dili İngilizce olana gösterilmez).
 */

const SES = SES_DILLERI.en ?? "en-US";
const ilerlemesi = (k: Kayit): ToeflIlerlemesi => k.sinav?.toefl ?? {};
const bugunNo = () => gunNo(new Date());

type Gezinti = {
  onGeri: () => void;
};

/* ------------------------------------------------------------------ Ana ekran */

export function ToeflBahcesi(p: { kayit: Kayit; onGeri: () => void; onParca: (no: number) => void }) {
  const v = use(toeflYukle());
  const s = ilerlemesi(p.kayit);
  const sira = siradakiParca(s, v);
  const durum = sira ? parcaAdimlari(s, sira) : null;
  const tamam = v.parcalar.filter((x) => s.g?.[x.no]?.t).length;
  const kalan = TOEFL_PROGRAM_SAYISI - v.parcalar.length;
  return (
    <div className="sb-ekran tf-ekran" data-testid="toefl-bahcesi">
      <button className="gback" onClick={p.onGeri}>
        ‹ Sınavlar
      </button>
      <div className="kv-bant">
        <div>
          <h2>TOEFL Bahçesi</h2>
          <p>Kalıplarla dört beceri</p>
        </div>
        <Image src="/img/kovan/vizi-exam.svg" alt="Vızı" width={96} height={96} unoptimized />
      </div>
      <p className="sb-kucuk tf-not">
        {tamam}/{v.parcalar.length} Parça tamamlandı. Ayrı ilerleme: seviyen, serin ve XP değişmez.
      </p>

      {sira && durum ? (
        <div className="sb-kutu" data-testid="toefl-siradaki">
          <h3>Sıradaki Parça</h3>
          <p className="sb-flower-ad">
            <b>Parça {sira.no}</b> · {sira.baslik}
          </p>
          <p className="sb-kucuk">
            {sira.tur === "Kampüs" ? "Kampüs hayatı" : "Akademik"} · {sira.alan}
          </p>
          <AdimSeridi durum={durum} />
          <button className="btn" onClick={() => p.onParca(sira.no)} data-testid="toefl-devam">
            {siradakiAdim(durum) === "oku" && !s.g?.[sira.no] ? "Başla" : "Devam et"}
          </button>
        </div>
      ) : (
        <div className="sb-kutu">
          <p>
            İlk 10 Parça&apos;nın hepsi bitti. Yeni Parça&apos;lar yolda; istediğin Parça&apos;yı tekrar çalışabilirsin.
            🌻
          </p>
        </div>
      )}

      <TahminKarti s={s} v={v} />

      <div className="sb-kutu">
        <h3>Parça&apos;lar</h3>
        <ol className="sb-liste">
          {v.parcalar.map((x) => {
            const d = parcaAdimlari(s, x);
            const bitti = !!s.g?.[x.no]?.t;
            const yarim = !bitti && Object.values(d).some(Boolean);
            return (
              <li key={x.no}>
                <button className="sb-satir" onClick={() => p.onParca(x.no)} data-testid={`toefl-parca-${x.no}`}>
                  <span className={`sb-durum${bitti ? " tamam" : yarim ? " yarim" : ""}`} aria-hidden>
                    {bitti ? "✓" : x.no}
                  </span>
                  <span className="sb-satir-ic">
                    <b>{x.baslik}</b>
                    <small>
                      {x.tur === "Kampüs" ? "Kampüs" : "Akademik"} · {x.alan}
                    </small>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        {kalan > 0 && <p className="sb-kucuk tf-yakinda">{kalan} Parça daha yakında</p>}
      </div>
    </div>
  );
}

function AdimSeridi({ durum, aktif }: { durum: Record<ToeflAdimi, boolean>; aktif?: ToeflAdimi | null }) {
  return (
    <ol className="tf-adimlar" aria-label="Adımlar">
      {TOEFL_ADIMLARI.map((a) => (
        <li key={a} className={durum[a] ? "tamam" : a === aktif ? "aktif" : ""}>
          {TOEFL_ADIM_ADI[a]}
          {durum[a] && " ✓"}
        </li>
      ))}
    </ol>
  );
}

const bantMetni = (b: number) => (Number.isInteger(b) ? String(b) : b.toFixed(1).replace(".", ","));

function TahminKarti({ s, v }: { s: ToeflIlerlemesi; v: ToeflVerisi }) {
  const t = toeflTahmini(s, v);
  const satirlar = [
    ["Okuma", t.okuma],
    ["Dinleme", t.dinleme],
    ["Yazma", t.yazma],
    ["Konuşma", t.konusma],
  ] as const;
  const hepsi = satirlar.every(([, x]) => x);
  return (
    <div className="sb-kutu" data-testid="toefl-tahmin">
      <h3>Tahmini seviye</h3>
      {hepsi ? (
        <>
          <ul className="tf-tahmin">
            {satirlar.map(([ad, x]) => (
              <li key={ad}>
                <span>{ad}</span>
                <b>{bantMetni(x!.bant)}</b>
                <small>{x!.cefr}</small>
              </li>
            ))}
          </ul>
          <p className="sb-kucuk">Pollangu tahminidir, resmi puan değildir (1–6 bant ve yaklaşık CEFR).</p>
        </>
      ) : (
        <p className="sb-kucuk" data-testid="toefl-tahmin-yok">
          Birkaç Parça çalışınca tahminini gösteririz. Okuma ve Dinleme&apos;de en az {TAHMIN_OKUMA_ESIGI}&apos;şer
          cevap, Yazma ve Konuşma&apos;da en az {TAHMIN_URETIM_ESIGI}&apos;şer geri bildirim gerekir.
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Parça ekranı */

export function ToeflParcaEkrani(
  p: Gezinti & { kayit: Kayit; no: number; onAdim: (a: ToeflAdimi) => void; onFlower: (no: number) => void },
) {
  const v = use(toeflYukle());
  const parca = v.parcalar[p.no - 1]!;
  const s = ilerlemesi(p.kayit);
  const durum = parcaAdimlari(s, parca);
  const sira = siradakiAdim(durum);
  const g = s.g?.[p.no] ?? {};
  const alt: Record<ToeflAdimi, string> = {
    oku: `${parca.oku.tur} · ${parca.oku.sorular.length} soru${g.o ? ` · ${dogruSayisi(g.o, parca.oku.sorular)} doğru` : ""}`,
    flower: `${parca.flowers.filter((f) => s.b?.[f.no] !== undefined).length}/3 Flower`,
    dinle: `${parca.dinle.tur} · ${parca.dinle.sorular.length} soru${g.l ? ` · ${dogruSayisi(g.l, parca.dinle.sorular)} doğru` : ""}`,
    gorev: `Konuş (4 soru) ve Yaz (${parca.gorev.yaz.tur})`,
    tur: `9 soru + Parça Turu${g.t ? " · tamam" : ""}`,
  };
  return (
    <div className="sb-ekran tf-ekran" data-testid="toefl-parca">
      <button className="gback" onClick={p.onGeri}>
        ‹ TOEFL Bahçesi
      </button>
      <div className="scard sb-ust">
        <div className="eyebrow">
          PARÇA {parca.no} · {parca.tur === "Kampüs" ? "KAMPÜS" : "AKADEMİK"}
        </div>
        <h2>{parca.baslik}</h2>
        <p className="sb-kucuk">
          {parca.alan} · {parca.seviye}
        </p>
      </div>
      <ol className="tf-parca-adimlari">
        {TOEFL_ADIMLARI.map((a, i) => {
          const acik = adimAcikMi(durum, a);
          return (
            <li key={a} className={durum[a] ? "tamam" : a === sira ? "aktif" : acik ? "" : "kilitli"}>
              <div className="tf-adim-ust">
                <span className="sb-durum" aria-hidden>
                  {durum[a] ? "✓" : i + 1}
                </span>
                <span className="sb-satir-ic">
                  <b>{TOEFL_ADIM_ADI[a]}</b>
                  <small>{alt[a]}</small>
                </span>
                {a !== "flower" && (
                  <button
                    className={a === sira ? "btn tf-adim-btn" : "btn ghost tf-adim-btn"}
                    disabled={!acik}
                    onClick={() => p.onAdim(a)}
                    data-testid={`toefl-adim-${a}`}
                  >
                    {durum[a] ? "Tekrar" : acik ? "Başla" : "🔒"}
                  </button>
                )}
              </div>
              {a === "flower" && (
                <ul className="tf-flowerlar">
                  {parca.flowers.map((f) => {
                    const bitti = s.b?.[f.no] !== undefined;
                    return (
                      <li key={f.no}>
                        <button
                          className="sb-satir"
                          disabled={!acik}
                          onClick={() => p.onFlower(f.no)}
                          data-testid={`toefl-flower-${f.no}`}
                        >
                          <span className={`sb-durum${bitti ? " tamam" : ""}`} aria-hidden>
                            {bitti ? "✓" : "🌸"}
                          </span>
                          <span className="sb-satir-ic">
                            <b lang="en">{f.kalip} …</b>
                            <small>{f.anlam}</small>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ------------------------------------------------------------------ Ortak: tek soru */

function SoruKarti({ q, secim, onSec }: { q: ToeflSoru; secim: ToeflSik | null; onSec: (s: ToeflSik) => void }) {
  return (
    <>
      <small className="sb-kucuk">{q.tip}</small>
      <p className="sb-soru" lang="en" data-testid="toefl-soru">
        {q.soru}
      </p>
      <ul className="sb-siklar">
        {TOEFL_SIKLAR.map((h, i) => {
          const durum = !secim ? "" : h === q.dogru ? " dogru" : h === secim ? " yanlis" : " soluk";
          return (
            <li key={h}>
              <button
                className={`sb-sik${durum}`}
                onClick={() => onSec(h)}
                disabled={!!secim}
                aria-pressed={secim === h}
                data-sik={h}
              >
                <b>{h}</b>
                <span lang="en">{q.secenekler[i]}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** Metin: paragraflar; `vurgu` verilirse Parça'nın kalıpları işaretlenir. */
function Metin({ satirlar, vurgu, konusma }: { satirlar: string[]; vurgu?: string[]; konusma?: boolean }) {
  const parcalar = konusma ? konusmaSatirlari(satirlar) : satirlar.map((m) => ({ kim: "", metin: m }));
  return (
    <div className="tf-metin" lang="en" data-testid="toefl-metin">
      {parcalar.map((x, i) => (
        <p key={i}>
          {x.kim && <b className="tf-kim">{x.kim}: </b>}
          {vurgu
            ? kalipVurgula(x.metin, vurgu).map((y, j) =>
                y.kalip ? (
                  <mark key={j} className="tf-kalip">
                    {y.metin}
                  </mark>
                ) : (
                  y.metin
                ),
              )
            : x.metin}
        </p>
      ))}
    </div>
  );
}

/** Oku / Dinle soruları: sırayla, seçimden sonra yeşil/kırmızı; yanlış puan düşürmez. */
function SoruAkisi({
  sorular,
  alan,
  no,
  onBitti,
}: {
  sorular: ToeflSoru[];
  alan: "o" | "l";
  no: number;
  onBitti: (dogru: number) => void;
}) {
  const [i, setI] = useState(0);
  const [secim, setSecim] = useState<ToeflSik | null>(null);
  const [dogru, setDogru] = useState(0);
  const q = sorular[i]!;
  const sec = (h: ToeflSik) => {
    if (secim) return;
    setSecim(h);
    if (h === q.dogru) setDogru((d) => d + 1);
    toeflParca(no, (g) => ({ ...g, [alan]: cevapDizisiYaz(g[alan], sorular.length, i, h) }));
  };
  const devam = () => {
    if (i + 1 >= sorular.length) return onBitti(dogru);
    setSecim(null);
    setI(i + 1);
  };
  return (
    <div className="sb-kutu" data-testid={alan === "o" ? "toefl-oku-sorular" : "toefl-dinle-sorular"}>
      <div className="sb-tur-ust">
        <span>{alan === "o" ? "Okuma soruları" : "Dinleme soruları"}</span>
        <b>
          {i + 1}/{sorular.length}
        </b>
      </div>
      <SoruKarti q={q} secim={secim} onSec={sec} />
      {secim && (
        <div className={`sb-aciklama ${secim === q.dogru ? "ok" : "no"}`} aria-live="polite">
          <b>{secim === q.dogru ? "Doğru! 🌸" : `Doğru cevap: ${q.dogru}`}</b>
          <button className="btn" onClick={devam} data-testid="toefl-devam-soru">
            {i + 1 < sorular.length ? "Sonraki soru →" : "Sonucu gör"}
          </button>
        </div>
      )}
    </div>
  );
}

function SonucKarti({
  baslik,
  dogru,
  toplam,
  children,
}: {
  baslik: string;
  dogru: number;
  toplam: number;
  children?: React.ReactNode;
}) {
  return (
    <div className="sb-kutu" data-testid="toefl-sonuc">
      <div className="eyebrow">{baslik}</div>
      <h2 data-testid="toefl-sonuc-ozet">
        {dogru}/{toplam}
      </h2>
      <p className="sb-kucuk">
        {dogru === toplam ? "Hepsi doğru! 🌸" : "Yanlışlar puan düşürmez; tahminine ve tekrar listene katkı verir."}
      </p>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ Oku */

export function ToeflOku(p: Gezinti & { no: number; onParca: () => void }) {
  const v = use(toeflYukle());
  const parca = v.parcalar[p.no - 1]!;
  const [asama, setAsama] = useState<"oku" | "soru" | "bitti">("oku");
  const [dogru, setDogru] = useState(0);
  const kaliplar = parca.flowers.map((f) => f.kalip);
  return (
    <div className="sb-ekran tf-ekran" data-testid="toefl-oku">
      <button className="gback" onClick={p.onGeri}>
        ‹ Parça {parca.no}
      </button>
      <div className="sb-kutu">
        <div className="eyebrow">OKU · {parca.oku.tur.toLocaleUpperCase("tr")}</div>
        <h3 lang="en">{parca.baslik}</h3>
        {/* İlk okumada kalıplar işaretlenmez; sorulardan sonra metinde gösterilir. */}
        <Metin satirlar={parca.oku.metin} vurgu={asama === "bitti" ? kaliplar : undefined} />
        <p className="sb-kucuk">{parca.oku.kelime_sayisi} kelime</p>
      </div>
      {asama === "oku" && (
        <button className="btn" onClick={() => setAsama("soru")} data-testid="toefl-sorulara-gec">
          Sorulara geç ({parca.oku.sorular.length} soru)
        </button>
      )}
      {asama === "soru" && (
        <SoruAkisi
          sorular={parca.oku.sorular}
          alan="o"
          no={parca.no}
          onBitti={(d) => {
            setDogru(d);
            setAsama("bitti");
            window.scrollTo(0, 0);
          }}
        />
      )}
      {asama === "bitti" && (
        <SonucKarti baslik="OKUMA BİTTİ" dogru={dogru} toplam={parca.oku.sorular.length}>
          <p className="sb-kucuk">
            Metinde işaretli 3 kalıp bu Parça&apos;nın Flower&apos;ları: <span lang="en">{kaliplar.join(" · ")}</span>
          </p>
          <button className="btn" onClick={p.onParca} data-testid="toefl-parcaya-don">
            Flower&apos;lara geç →
          </button>
        </SonucKarti>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Flower */

const seviyeOnbellegi = new WeakMap<ToeflVerisi, { seviye: Seviye; paket: PaketIskeleti }>();
function toeflDersi(v: ToeflVerisi) {
  let d = seviyeOnbellegi.get(v);
  if (!d) {
    const seviye = toeflSeviyesi(v);
    d = { seviye, paket: { kaynakDil: "tr", hedefDil: "en", seviyeler: [seviye] } };
    seviyeOnbellegi.set(v, d);
  }
  return d;
}

/** TOEFL Flower'ı: Öğren (kalıbın kuralı) + Okuma, Yazma, Konuşma; sonuçlar yalnız TOEFL ilerlemesine. */
export function ToeflFlower(p: {
  kayit: Kayit;
  no: number;
  ogren?: boolean;
  onTekrar: () => void;
  onGeri: () => void;
}) {
  const v = use(toeflYukle());
  const { seviye, paket } = toeflDersi(v);
  const kalip = seviye.kaliplar[p.no - 1]!;
  const parcaNo = Math.ceil(p.no / 3);
  const anahtar = cicekAnahtari(TOEFL_SEVIYESI, kalip);
  const n = kalip.ogeler.length;
  const yok = () => {};
  const bittiMi = (konusmaYok: boolean) => toeflFlowerBittiMi(ilerlemesi(p.kayit).p, anahtar, n, konusmaYok);
  return (
    <SinavOyunu
      paket={paket}
      seviye={seviye}
      kayit={p.kayit}
      sv={TOEFL_SEVIYESI}
      k={p.no - 1}
      onIlkBitti={yok}
      onCicek={yok}
      onSeviye={p.onGeri}
      onKelimeBahcem={yok}
      adimlar={["ogren", "reading", "writing", "speaking"]}
      sinav={{
        etiket: `TOEFL • Parça ${parcaNo} • Flower ${((p.no - 1) % 3) + 1} / 3`,
        ilerleme: ilerlemesi(p.kayit),
        flowerNo: p.no,
        onTurBitti: () => {
          // En güncel kayıtla karar verilir; Flower bittiyse `b` bir kez yazılır.
          let bitti = false;
          toeflGuncelle((s) => {
            bitti = toeflFlowerBittiMi(s.p, anahtar, n, konusmaKullanilamaz());
            return bitti && s.b?.[p.no] === undefined ? { ...s, b: { ...s.b, [p.no]: bugunNo() } } : s;
          });
          return bitti;
        },
        onOkuZor: () => toeflZorluk([toeflFlowerId(p.no)], "o"),
        ogrenIle: p.ogren,
        not: v.notlar.get(p.no),
        onSoruTuru: p.onGeri,
        onTekrar: p.onTekrar,
        onGeri: p.onGeri,
        toefl: {
          kaydet: { dogru: toeflDogru, sonuc: toeflCicekSonucu },
          onOgrenBitti: yok,
          bittiMi,
          geriAdi: `Parça ${parcaNo}'e dön`,
        },
      }}
    />
  );
}

/* ------------------------------------------------------------------ Dinle */

/** Cümle cümle sesli okuma; duraklatınca kaldığı cümleden sürer. Konuşmacı adı okunmaz, ekranda gösterilir. */
function Oynatici({ satirlar, konusmaci, onBitti }: { satirlar: string[]; konusmaci: string; onBitti: () => void }) {
  const [cumleler] = useState(() =>
    konusmaSatirlari(satirlar).flatMap((x) => cumlelereBol(x.metin).map((c) => ({ kim: x.kim, metin: c }))),
  );
  const [i, setI] = useState(0);
  const [caliyor, setCaliyor] = useState(false);
  const [yavas, setYavas] = useState(false);
  const [bitti, setBitti] = useState(false);
  const oturum = useRef(0);
  useEffect(
    () => () => {
      oturum.current++;
      sesiDurdur();
    },
    [],
  );
  const oku = (j: number, hiz: boolean) => {
    const o = ++oturum.current;
    const adim = (k: number) => {
      if (o !== oturum.current) return;
      if (k >= cumleler.length) {
        setCaliyor(false);
        setI(0);
        setBitti(true);
        onBitti();
        return;
      }
      setI(k);
      soyle(cumleler[k]!.metin, SES, () => adim(k + 1), hiz ? YAVAS_HIZ : undefined);
    };
    setCaliyor(true);
    adim(j);
  };
  const durdur = () => {
    oturum.current++;
    sesiDurdur();
    setCaliyor(false);
  };
  const kim = cumleler[i]?.kim;
  return (
    <div className="tf-oynatici" data-testid="toefl-oynatici">
      <p className="tf-konusan" aria-live="polite">
        🎧 {caliyor ? kim || konusmaci : bitti ? "Dinleme bitti" : konusmaci}
      </p>
      <div className="tf-ilerleme" aria-hidden>
        <i style={{ width: `${Math.round(((bitti ? cumleler.length : i) / cumleler.length) * 100)}%` }} />
      </div>
      <div className="tf-oynatici-dugmeler">
        {caliyor ? (
          <button className="btn" onClick={durdur} data-testid="toefl-duraklat">
            ⏸ Duraklat
          </button>
        ) : (
          <button className="btn" onClick={() => oku(i, yavas)} data-testid="toefl-oynat">
            ▶ {i > 0 ? "Sürdür" : bitti ? "Yeniden dinle" : "Dinle"}
          </button>
        )}
        <button
          className="btn ghost"
          onClick={() => {
            setBitti(false);
            oku(0, yavas);
          }}
          aria-label="Baştan başlat"
        >
          ⟲ Baştan
        </button>
        <button
          className={`btn ghost${yavas ? " on" : ""}`}
          aria-pressed={yavas}
          onClick={() => {
            const y = !yavas;
            setYavas(y);
            if (caliyor) oku(i, y);
          }}
          title="Yavaş dinle"
        >
          🐢
        </button>
      </div>
    </div>
  );
}

export function ToeflDinle(p: Gezinti & { no: number; onParca: () => void }) {
  const v = use(toeflYukle());
  const parca = v.parcalar[p.no - 1]!;
  const [ses] = useState(() => sesVarMi(SES));
  const [dinlendi, setDinlendi] = useState(false);
  const [asama, setAsama] = useState<"dinle" | "soru" | "bitti">("dinle");
  const [dogru, setDogru] = useState(0);
  const [goster, setGoster] = useState(!ses);
  const konusma = parca.dinle.metin.some((m) => /^[A-Z][A-Za-z .]{1,24}:\s/.test(m));
  return (
    <div className="sb-ekran tf-ekran" data-testid="toefl-dinle">
      <button className="gback" onClick={p.onGeri}>
        ‹ Parça {parca.no}
      </button>
      <div className="sb-kutu">
        <div className="eyebrow">DİNLE · {parca.dinle.tur.toLocaleUpperCase("tr")}</div>
        <p className="sb-kucuk">{parca.dinle.konusmaci}</p>
        {ses ? (
          asama === "dinle" && (
            <Oynatici
              satirlar={parca.dinle.metin}
              konusmaci={parca.dinle.konusmaci}
              onBitti={() => setDinlendi(true)}
            />
          )
        ) : (
          <p className="sb-kucuk tf-uyari" data-testid="toefl-ses-yok">
            Bu cihazda İngilizce okuma sesi yok; metni okuyarak çalış.
          </p>
        )}
        {goster && (
          <Metin
            satirlar={parca.dinle.metin}
            konusma={konusma}
            vurgu={asama === "bitti" ? parca.flowers.map((f) => f.kalip) : undefined}
          />
        )}
      </div>
      {asama === "dinle" && (
        <>
          <button className="btn" onClick={() => setAsama("soru")} data-testid="toefl-sorulara-gec">
            Sorulara geç ({parca.dinle.sorular.length} soru)
          </button>
          {ses && !dinlendi && <p className="sb-kucuk">Önce dinlemeni öneririz; sorular dinledikten sonra gelir.</p>}
        </>
      )}
      {asama === "soru" && (
        <SoruAkisi
          sorular={parca.dinle.sorular}
          alan="l"
          no={parca.no}
          onBitti={(d) => {
            sesiDurdur();
            setDogru(d);
            setAsama("bitti");
            window.scrollTo(0, 0);
          }}
        />
      )}
      {asama === "bitti" && (
        <SonucKarti baslik="DİNLEME BİTTİ" dogru={dogru} toplam={parca.dinle.sorular.length}>
          {!goster && (
            <button className="btn ghost" onClick={() => setGoster(true)} data-testid="toefl-metni-goster">
              Metni göster
            </button>
          )}
          <button className="btn" onClick={p.onParca} data-testid="toefl-parcaya-don">
            Görev&apos;e geç →
          </button>
        </SonucKarti>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Görev */

const KONUS_SURE = 45;
const YAZ_SURE = { "Akademik tartışma": 10 * 60, "E-posta": 7 * 60 } as const;
const YAZ_HEDEF = 100;
const YAZ_EN_AZ = 20;

const OZ_DENETIM = [
  "Bu Parça'nın kalıplarından en az birini kullandım.",
  "Ana fikrimi ilk cümlelerde açıkça söyledim.",
  "Fikrimi bir örnek ya da sebeple destekledim.",
  "Cümlelerimi bağlaçlarla (because, however, for example) bağladım.",
];

function GeriBildirimKarti({ c, konusma, baglam }: { c: GeriBildirimCevabi; konusma?: boolean; baglam: string }) {
  if (!c.tamam)
    return (
      <div className="sb-aciklama no" data-testid="toefl-geri-bildirim-yok" aria-live="polite">
        <b>
          {c.neden === "limit"
            ? `Bugünkü ${konusma ? "konuşma" : "yazma"} geri bildirim hakkın bitti (günde 3). Yarın yeniden dene.`
            : "Geri bildirim şu an alınamıyor. Biraz sonra yeniden dene."}
        </b>
        <p>Model cevaba bak ve aşağıdaki listeyle kendini kontrol et:</p>
        <ul className="tf-liste">
          {OZ_DENETIM.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </div>
    );
  const s = c.sonuc;
  return (
    <div className="sb-aciklama ok tf-geri-bildirim" data-testid="toefl-geri-bildirim" aria-live="polite">
      <p className="tf-yz-etiket" data-testid="toefl-yz-etiketi">
        <span aria-hidden>✨</span> Bu geri bildirimi yapay zekâ yazdı. Bir tahmindir, resmi puan değildir.
      </p>
      <b>
        Tahmini bant: {bantMetni(s.bant_alt)}–{bantMetni(s.bant_ust)}
      </b>
      <p>{s.gorus}</p>
      <p>
        <small>DESTEK</small> {s.destek}
      </p>
      {s.akicilik && (
        <p>
          <small>AKICILIK</small> {s.akicilik}
        </p>
      )}
      <p>
        <small>UZUNLUK</small> {s.uzunluk}
      </p>
      <ul className="tf-liste">
        {s.kaliplar.map((k) => (
          <li key={k.kalip}>
            {k.kullanildi ? "✓" : "○"} <span lang="en">{k.kalip}</span>
            {k.oneri && (
              <>
                {" "}
                · <span lang="en">{k.oneri}</span>
              </>
            )}
          </li>
        ))}
      </ul>
      {s.dil.length > 0 && (
        <ul className="tf-liste">
          {s.dil.map((d, i) => (
            <li key={i}>
              <s lang="en">{d.yanlis}</s> → <b lang="en">{d.dogru}</b>
            </li>
          ))}
        </ul>
      )}
      <p className="sb-kucuk tf-bildir">
        Uygunsuz ya da yanlış bir şey mi gördün?{" "}
        <a href={bildirBaglantisi(s, baglam)} data-testid="toefl-bildir">
          Bildir
        </a>
      </p>
    </div>
  );
}

function IpucuKarti({ parca }: { parca: ToeflParca }) {
  return (
    <div className="sb-kutu tf-ipucu" data-testid="toefl-ipucu">
      <h3>💡 Bu kalıplarla başla</h3>
      <ul className="tf-liste" lang="en">
        {parca.flowers.map((f) => (
          <li key={f.no}>{f.kalip} …</li>
        ))}
      </ul>
      <p className="sb-kucuk">Önce cevabını tek cümlede söyle, sonra bir sebep ve bir örnek ekle.</p>
    </div>
  );
}

export function ToeflGorev(p: Gezinti & { kayit: Kayit; no: number; girisli: boolean; onParca: () => void }) {
  const v = use(toeflYukle());
  const parca = v.parcalar[p.no - 1]!;
  const g = ilerlemesi(p.kayit).g?.[p.no] ?? {};
  const [sekme, setSekme] = useState<"konus" | "yaz">(g.k && !g.y ? "yaz" : "konus");
  const geriBildirim = ozellikAcik("toeflGeriBildirim") && p.girisli;
  return (
    <div className="sb-ekran tf-ekran" data-testid="toefl-gorev">
      <button className="gback" onClick={p.onGeri}>
        ‹ Parça {parca.no}
      </button>
      <div className="segm" role="tablist">
        <button
          className={sekme === "konus" ? "on" : ""}
          role="tab"
          aria-selected={sekme === "konus"}
          onClick={() => setSekme("konus")}
        >
          Konuş{g.k ? " ✓" : ""}
        </button>
        <button
          className={sekme === "yaz" ? "on" : ""}
          role="tab"
          aria-selected={sekme === "yaz"}
          onClick={() => setSekme("yaz")}
          data-testid="toefl-sekme-yaz"
        >
          Yaz{g.y ? " ✓" : ""}
        </button>
      </div>
      {/* İki sekme de açık kalır (yalnız gizlenir): sekme değişince soru sırası, duyulan ve yazılan metin kaybolmaz. */}
      <div hidden={sekme !== "konus"}>
        <GorevKonus
          parca={parca}
          geriBildirim={geriBildirim}
          aktif={sekme === "konus"}
          onBitti={() => setSekme("yaz")}
        />
      </div>
      <div hidden={sekme !== "yaz"}>
        <GorevYaz parca={parca} geriBildirim={geriBildirim} onBitti={p.onParca} />
      </div>
      {!geriBildirim && <IpucuKarti parca={parca} />}
    </div>
  );
}

/** Konuşma görevinde kalınan soru, cihazda Parça başına (Görev'den çıkıp dönünce oradan sürer). */
const KONUS_SIRA = "pl-toefl-konus";
const konusSirasi = (no: number): number => {
  try {
    const n = (JSON.parse(localStorage.getItem(KONUS_SIRA) ?? "{}") as Record<string, number>)[no];
    return Number.isInteger(n) && n! >= 0 ? n! : 0;
  } catch {
    return 0;
  }
};
const konusSirasiYaz = (no: number, i: number | null) => {
  try {
    const m = JSON.parse(localStorage.getItem(KONUS_SIRA) ?? "{}") as Record<string, number>;
    if (i === null) delete m[no];
    else m[no] = i;
    localStorage.setItem(KONUS_SIRA, JSON.stringify(m));
  } catch {}
};

function GorevKonus({
  parca,
  geriBildirim,
  aktif,
  onBitti,
}: {
  parca: ToeflParca;
  geriBildirim: boolean;
  aktif: boolean;
  onBitti: () => void;
}) {
  const [i, setI] = useState(() => Math.min(konusSirasi(parca.no), parca.gorev.konus.length - 1));
  const [kalan, setKalan] = useState(KONUS_SURE);
  const [kayit, setKayit] = useState(false);
  const [metin, setMetin] = useState("");
  const [yazili, setYazili] = useState(() => !tanimaVarMi() || konusmaKullanilamaz());
  const [bitti, setBitti] = useState(false);
  const [cevap, setCevap] = useState<GeriBildirimCevabi | null>(null);
  const [bekliyor, setBekliyor] = useState(false);
  const oturum = useRef(0);
  const soru = parca.gorev.konus[i]!;
  // Soru okunur (yalnız sekme açıkken); sekmeden çıkınca okuma ve dinleme durur, süren kayıt biter.
  useEffect(() => {
    if (!aktif) return;
    const o = oturum;
    soyle(soru, SES);
    return () => {
      o.current++;
      sesiDurdur();
      setKayit((k) => {
        if (k) setBitti(true);
        return false;
      });
    };
  }, [soru, aktif]);
  useEffect(() => {
    if (!kayit) return;
    const t = window.setTimeout(() => {
      if (kalan > 1) return setKalan(kalan - 1);
      // Süre doldu: dinleme kapanır, duyulan metin gösterilir.
      oturum.current++;
      setKalan(0);
      setKayit(false);
      setBitti(true);
    }, 1000);
    return () => clearTimeout(t);
  }, [kayit, kalan]);
  // Tanıma tek seferde bir cümle duyar; süre bitene kadar art arda yeniden başlatılır, duyulanlar eklenir.
  const dinlemeyeBasla = () => {
    const o = ++oturum.current;
    const tur = () => {
      if (o !== oturum.current) return;
      const basladi = dinle(
        SES,
        (alt) => {
          if (o !== oturum.current) return;
          setMetin((m) => (m ? `${m} ${alt[0] ?? ""}` : (alt[0] ?? "")).trim());
          tur();
        },
        (kod) => {
          if (o !== oturum.current) return;
          if (kod === "no-speech" || kod === "aborted") return tur();
          // Kalıcı hata (izin yok, mikrofon yok): yazılı cevaba geçilir.
          oturum.current++;
          setKayit(false);
          setYazili(true);
        },
      );
      if (!basladi) {
        setKayit(false);
        setYazili(true);
      }
    };
    tur();
  };
  const basla = () => {
    sesiDurdur();
    setMetin("");
    setCevap(null);
    setBitti(false);
    setKalan(KONUS_SURE);
    setKayit(true);
    if (!yazili) dinlemeyeBasla();
  };
  const bitir = () => {
    oturum.current++;
    setKayit(false);
    setBitti(true);
  };
  const sonraki = () => {
    if (i + 1 >= parca.gorev.konus.length) {
      toeflParca(parca.no, (g) => ({ ...g, k: g.k ?? bugunNo() }));
      konusSirasiYaz(parca.no, null);
      onBitti();
      return;
    }
    konusSirasiYaz(parca.no, i + 1);
    setI(i + 1);
    setMetin("");
    setCevap(null);
    setBitti(false);
    setKalan(KONUS_SURE);
  };
  const iste = async () => {
    setBekliyor(true);
    const c = await geriBildirimIste({ parca: parca.no, gorev: "konus", soru: i, metin });
    setCevap(c);
    setBekliyor(false);
    if (c.tamam) toeflParca(parca.no, (g) => ({ ...g, v: [c.sonuc.bant_alt, c.sonuc.bant_ust] }));
  };
  return (
    <>
      <div className="sb-kutu" data-testid="toefl-konus">
        <div className="sb-tur-ust">
          <span>Konuşma görevi</span>
          <b>
            {i + 1}/{parca.gorev.konus.length}
          </b>
        </div>
        <p className="sb-soru" lang="en">
          {soru}
        </p>
        <button className="btn ghost tf-kucuk-btn" onClick={() => soyle(soru, SES)}>
          🔊 Soruyu dinle
        </button>
        <p className={`tf-sure${kayit && kalan <= 10 ? " az" : ""}`} aria-live="off" data-testid="toefl-sure">
          ⏱ {kalan} sn
        </p>
        {yazili && (
          <p className="sb-kucuk tf-uyari">
            Konuşma tanıma bu cihazda çalışmıyor; cevabını yazarak ver (süre yine 45 saniye, ses kaydedilmez).
          </p>
        )}
        {!kayit && !bitti && (
          <button className="btn pink" onClick={basla} data-testid="toefl-konus-basla">
            {yazili ? "✍️ Başla" : "🎤 Konuşmaya başla"}
          </button>
        )}
        {(kayit || bitti) &&
          (yazili ? (
            <textarea
              className="tf-yazi"
              lang="en"
              value={metin}
              onChange={(e) => setMetin(e.target.value)}
              rows={4}
              autoCapitalize="sentences"
              spellCheck={false}
              aria-label="Cevabın"
              data-testid="toefl-konus-yazi"
            />
          ) : (
            <p className="tf-duyulan" lang="en" data-testid="toefl-duyulan">
              {metin || (kayit ? "Dinliyorum…" : "Bir şey duyulmadı.")}
            </p>
          ))}
        {kayit && (
          <button className="btn" onClick={bitir} data-testid="toefl-konus-bitir">
            ⏹ Bitir
          </button>
        )}
        {bitti && (
          <>
            {geriBildirim && kelimeSayisi(metin) >= 5 && !cevap && (
              <button className="btn ghost" onClick={iste} disabled={bekliyor} data-testid="toefl-geri-bildirim-al">
                {bekliyor ? "Geri bildirim hazırlanıyor…" : "Geri bildirim al"}
              </button>
            )}
            {cevap && <GeriBildirimKarti c={cevap} konusma baglam={`Parça ${parca.no} · Konuşma`} />}
            <button className="btn ghost" onClick={basla}>
              Yeniden dene
            </button>
            <button className="btn" onClick={sonraki} data-testid="toefl-konus-sonraki">
              {i + 1 < parca.gorev.konus.length ? "Sonraki soru →" : "Yazma görevine geç →"}
            </button>
          </>
        )}
      </div>
    </>
  );
}

/** Konuşmacının adı ("Maya: I think…" → "Maya"); yoksa yedek. */
const konusmaciAdi = (metin: string, yedek: string) => {
  const m = /^([A-Z][\p{L}.' -]{0,24}):/u.exec(metin);
  return m ? m[1]!.replace(/^(Dr|Prof)\.\s*/, "").trim() : yedek;
};

/** Görev türüne göre Türkçe yönerge: ne yazılacak, neye değinilecek, kaç kelime, kaç dakika. */
function YazYonergesi({ y }: { y: ToeflParca["gorev"]["yaz"] }) {
  const dk = YAZ_SURE[y.tur] / 60;
  if (y.tur === "Akademik tartışma") {
    const a = konusmaciAdi(y.ogrenci1, "1. öğrenci");
    const b = konusmaciAdi(y.ogrenci2, "2. öğrenci");
    return (
      <div className="tf-yonerge" data-testid="toefl-yonerge">
        <b>Ne yazacaksın?</b>
        <p>
          Profesörün sorusuna <b>kendi görüşünle</b> cevap veriyorsun; bir karşılaştırma yazısı değil, tartışmaya
          katılan bir mesaj.
        </p>
        <ul>
          <li>İlk cümlede tarafını açıkça söyle (katılıyorum / katılmıyorum ya da hangi durumda hangisi).</li>
          <li>
            {a} ya da {b} ile aynı fikirde olabilirsin, ama onların söylediğini tekrarlama:{" "}
            <b>kendi yeni bir nedenini</b> ekle.
          </li>
          <li>Nedenini bir örnekle (kendi deneyimin, bildiğin bir durum) destekle.</li>
        </ul>
        <p className="sb-kucuk">
          Hedef: en az {YAZ_HEDEF} kelime · gerçek sınavda {dk} dakika.
        </p>
      </div>
    );
  }
  return (
    <div className="tf-yonerge" data-testid="toefl-yonerge">
      <b>Ne yazacaksın?</b>
      <p>
        Yukarıdaki duruma uygun, kibar bir <b>e-posta</b> yazıyorsun.
      </p>
      <ul>
        <li>Selamlamayla başla (Dear …,).</li>
        <li>
          Listedeki <b>{y.maddeler.length} maddenin her birine</b> en az bir iki cümleyle değin; hiçbirini atlama.
        </li>
        <li>Teşekkür ve kapanışla bitir (Best regards, + adın).</li>
      </ul>
      <p className="sb-kucuk">
        Hedef: en az {YAZ_HEDEF} kelime · gerçek sınavda {dk} dakika.
      </p>
    </div>
  );
}

function GorevYaz({ parca, geriBildirim, onBitti }: { parca: ToeflParca; geriBildirim: boolean; onBitti: () => void }) {
  const y = parca.gorev.yaz;
  const [metin, setMetin] = useState("");
  const [sureAcik, setSureAcik] = useState(false);
  const [kalan, setKalan] = useState<number>(YAZ_SURE[y.tur]);
  const [model, setModel] = useState(false);
  const [cevap, setCevap] = useState<GeriBildirimCevabi | null>(null);
  const [bekliyor, setBekliyor] = useState(false);
  const kelime = kelimeSayisi(metin);
  useEffect(() => {
    if (!sureAcik || kalan <= 0) return;
    const t = window.setTimeout(() => setKalan((k) => k - 1), 1000);
    return () => clearTimeout(t);
  }, [sureAcik, kalan]);
  const iste = async () => {
    setBekliyor(true);
    const c = await geriBildirimIste({ parca: parca.no, gorev: "yaz", metin });
    setCevap(c);
    setBekliyor(false);
    if (c.tamam) toeflParca(parca.no, (g) => ({ ...g, w: [c.sonuc.bant_alt, c.sonuc.bant_ust] }));
  };
  const dk = `${Math.floor(kalan / 60)}:${String(kalan % 60).padStart(2, "0")}`;
  return (
    <>
      <div className="sb-kutu" data-testid="toefl-yaz">
        <div className="eyebrow">YAZ · {y.tur.toLocaleUpperCase("tr")}</div>
        {y.tur === "Akademik tartışma" ? (
          <div className="tf-tartisma" lang="en">
            <p>
              <b>Professor:</b> {y.profesor}
            </p>
            <p>
              <b>Student 1:</b> {y.ogrenci1}
            </p>
            <p>
              <b>Student 2:</b> {y.ogrenci2}
            </p>
          </div>
        ) : (
          <div className="tf-tartisma" lang="en">
            <p>{y.durum}</p>
            <ul className="tf-liste">
              {y.maddeler.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        )}
        <YazYonergesi y={y} />
        <textarea
          className="tf-yazi"
          lang="en"
          value={metin}
          onChange={(e) => setMetin(e.target.value)}
          rows={9}
          maxLength={2000}
          spellCheck={false}
          aria-label="Cevabın"
          data-testid="toefl-yaz-yazi"
        />
        <div className="tf-yaz-alt">
          <span className={kelime >= YAZ_HEDEF ? "tamam" : ""} data-testid="toefl-kelime">
            {kelime} kelime · hedef {YAZ_HEDEF}+
          </span>
          {sureAcik ? (
            <span className={`tf-sure${kalan === 0 ? " az" : ""}`}>
              {kalan === 0 ? "Süre doldu, yazmaya devam edebilirsin" : `⏱ ${dk}`}
            </span>
          ) : (
            <button className="sb-hatirla" onClick={() => setSureAcik(true)}>
              ⏱ {YAZ_SURE[y.tur] / 60} dk süre tut
            </button>
          )}
        </div>
        {geriBildirim && !cevap && (
          <button
            className="btn ghost"
            onClick={iste}
            disabled={bekliyor || kelime < YAZ_EN_AZ}
            data-testid="toefl-geri-bildirim-al"
          >
            {bekliyor
              ? "Geri bildirim hazırlanıyor…"
              : kelime < YAZ_EN_AZ
                ? `Geri bildirim için en az ${YAZ_EN_AZ} kelime`
                : "Geri bildirim al"}
          </button>
        )}
        {cevap && <GeriBildirimKarti c={cevap} baglam={`Parça ${parca.no} · Yazma`} />}
        {kelime >= YAZ_EN_AZ && !model && (
          <button className="btn ghost" onClick={() => setModel(true)} data-testid="toefl-model-goster">
            Model cevabı gör
          </button>
        )}
        {model && (
          <div className="tf-model" lang="en" data-testid="toefl-model">
            <small>MODEL CEVAP ({parca.gorev.model_kelime} kelime)</small>
            {y.model.split(/\n+/).map((m, i) => (
              <p key={i}>{m}</p>
            ))}
          </div>
        )}
        <button
          className="btn"
          disabled={kelime < YAZ_EN_AZ}
          onClick={() => {
            toeflParca(parca.no, (g) => ({ ...g, y: g.y ?? bugunNo() }));
            onBitti();
          }}
          data-testid="toefl-yaz-bitir"
        >
          {kelime < YAZ_EN_AZ ? `Bitirmek için en az ${YAZ_EN_AZ} kelime` : "Görevi bitir →"}
        </button>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ Soru Turu + Parça Turu */

type TurSorusu = { tip: "harf" | "cumle" | "sec"; flower: number; j: number };

function HarfKutulari({
  metin,
  cevaplar,
  kontrol,
  degerler,
  onDegis,
}: {
  metin: string;
  cevaplar: string[];
  kontrol: boolean;
  degerler: string[];
  onDegis: (i: number, v: string) => void;
}) {
  const b = bosluklar(metin);
  const parcalar: React.ReactNode[] = [];
  let son = 0;
  b.forEach((x, i) => {
    parcalar.push(metin.slice(son, x.bas + x.on.length));
    const dogru = harfDogruMu(x.on, degerler[i] ?? "", cevaplar[i]!);
    parcalar.push(
      <input
        key={i}
        className={`tf-harf${kontrol ? (dogru ? " dogru" : " yanlis") : ""}`}
        value={degerler[i] ?? ""}
        onChange={(e) => onDegis(i, e.target.value)}
        maxLength={x.bos + 2}
        size={Math.max(2, x.bos)}
        disabled={kontrol}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-label={`${i + 1}. kutu (${x.bos} harf)`}
        placeholder={"_".repeat(x.bos)}
        data-testid={`toefl-harf-${i}`}
      />,
    );
    if (kontrol && !dogru)
      parcalar.push(
        <small key={`d${i}`} className="tf-harf-dogru">
          ({cevaplar[i]})
        </small>,
      );
    son = x.son;
  });
  parcalar.push(metin.slice(son));
  return (
    <p className="tf-harf-metin" lang="en">
      {parcalar}
    </p>
  );
}

export function ToeflSoruTuru(p: Gezinti & { kayit: Kayit; no: number; onBahce: () => void }) {
  const v = use(toeflYukle());
  const parca = v.parcalar[p.no - 1]!;
  const sorular: TurSorusu[] = parca.soru_turu.flatMap((_, j) =>
    (["harf", "cumle", "sec"] as const).map((tip) => ({ tip, flower: parca.flowers[j]!.no, j })),
  );
  const [i, setI] = useState(0);
  const [sonuclar, setSonuclar] = useState<boolean[]>([]);
  const [asama, setAsama] = useState<"soru" | "parca" | "ozet">("soru");
  const [parcaSonuc, setParcaSonuc] = useState(0);
  const bitir = (dogru: boolean) => {
    const yeni = [...sonuclar, dogru];
    setSonuclar(yeni);
    toeflParca(parca.no, (g) => ({ ...g, s: cevapDizisiYaz(g.s, SORU_TURU_UZUNLUK, i, dogru ? "1" : "0") }));
    if (!dogru) toeflZorluk([toeflFlowerId(sorular[i]!.flower)], "s");
  };
  const devam = () => {
    window.scrollTo(0, 0);
    if (i + 1 >= sorular.length) setAsama("parca");
    else setI(i + 1);
  };

  if (asama === "ozet") {
    const d = sonuclar.filter(Boolean).length;
    const sonraki = v.parcalar[p.no] ?? null;
    return (
      <div className="sb-ekran tf-ekran" data-testid="toefl-parca-tamam">
        <div className="scard">
          <Image
            className="sb-vizi-tek"
            src="/img/kovan/vizi-cheer.svg"
            alt="Vızı seviniyor"
            width={110}
            height={110}
            unoptimized
          />
          <div className="eyebrow">PARÇA {parca.no} TAMAMLANDI</div>
          <h2 data-testid="toefl-tur-ozet">
            Soru Turu {d}/{sorular.length} · Parça Turu {parcaSonuc}/{TOEFL_PARCA_TURU_KUTU}
          </h2>
          <p>Okudun, dinledin, konuştun, yazdın. Bu Parça&apos;nın 3 kalıbı artık seninle. 🌸</p>
          {sonraki && (
            <button className="btn" onClick={p.onBahce} data-testid="toefl-siradaki-parca">
              TOEFL Bahçesi&apos;ne dön
            </button>
          )}
          {!sonraki && (
            <button className="btn" onClick={p.onBahce}>
              TOEFL Bahçesi&apos;ne dön
            </button>
          )}
        </div>
      </div>
    );
  }

  if (asama === "parca")
    return (
      <div className="sb-ekran tf-ekran" data-testid="toefl-parca-turu">
        <button className="gback" onClick={p.onGeri}>
          ‹ Parça {parca.no}
        </button>
        <div className="sb-kutu tf-ozet-kutu">
          Soru Turu: {sonuclar.filter(Boolean).length}/{sorular.length}
        </div>
        <ParcaTuru
          parca={parca}
          onBitti={(dogrular) => {
            setParcaSonuc(dogrular.filter(Boolean).length);
            toeflParca(parca.no, (g) => {
              const yeni = { ...g, r: dogrular.map((x) => (x ? "1" : "0")).join("") };
              return turlarBittiMi(yeni) ? { ...yeni, t: yeni.t ?? bugunNo() } : yeni;
            });
            setAsama("ozet");
            window.scrollTo(0, 0);
          }}
        />
      </div>
    );

  const q = sorular[i]!;
  const veri = parca.soru_turu[q.j]!;
  return (
    <div className="sb-ekran tf-ekran" data-testid="toefl-soru-turu">
      <button className="gback" onClick={p.onGeri}>
        ‹ Parça {parca.no}
      </button>
      <div className="sb-kutu">
        <div className="sb-tur-ust">
          <span>Soru Turu · Flower {q.j + 1}</span>
          <b>
            {i + 1}/{sorular.length}
          </b>
        </div>
        {q.tip === "harf" && (
          <HarfSorusu
            key={i}
            metin={veri.harf_tamamla.metin}
            cevaplar={veri.harf_tamamla.cevaplar}
            onSonuc={bitir}
            onDevam={devam}
          />
        )}
        {q.tip === "cumle" && <CumleSorusu key={i} veri={veri.cumle_kur} onSonuc={bitir} onDevam={devam} />}
        {q.tip === "sec" && <SesliSoru key={i} veri={veri.cevabi_sec} onSonuc={bitir} onDevam={devam} />}
      </div>
    </div>
  );
}

function HarfSorusu(p: { metin: string; cevaplar: string[]; onSonuc: (d: boolean) => void; onDevam: () => void }) {
  const [degerler, setDegerler] = useState<string[]>([]);
  const [kontrol, setKontrol] = useState(false);
  const b = bosluklar(p.metin);
  const dogru = b.every((x, i) => harfDogruMu(x.on, degerler[i] ?? "", p.cevaplar[i]!));
  return (
    <>
      <small className="sb-kucuk">Harf Tamamla: eksik harfleri yaz</small>
      <HarfKutulari
        metin={p.metin}
        cevaplar={p.cevaplar}
        kontrol={kontrol}
        degerler={degerler}
        onDegis={(i, v) => setDegerler((d) => Object.assign([...d], { [i]: v }))}
      />
      {!kontrol ? (
        <button
          className="btn"
          onClick={() => {
            setKontrol(true);
            p.onSonuc(dogru);
          }}
          data-testid="toefl-kontrol"
        >
          Kontrol et
        </button>
      ) : (
        <Sonuc dogru={dogru} onDevam={p.onDevam} />
      )}
    </>
  );
}

function Sonuc({ dogru, onDevam, metin }: { dogru: boolean; onDevam: () => void; metin?: string }) {
  return (
    <div className={`sb-aciklama ${dogru ? "ok" : "no"}`} aria-live="polite">
      <b>{dogru ? "Doğru! 🌸" : "Bu sefer olmadı."}</b>
      {metin && <p lang="en">{metin}</p>}
      <button className="btn" onClick={onDevam} data-testid="toefl-devam-soru">
        Devam →
      </button>
    </div>
  );
}

function CumleSorusu(p: {
  veri: ToeflParca["soru_turu"][number]["cumle_kur"];
  onSonuc: (d: boolean) => void;
  onDevam: () => void;
}) {
  // Parçalar karışık gelir (veride zaten karışık); dokunulan sıraya eklenir, yeniden dokununca geri döner.
  const [secilen, setSecilen] = useState<number[]>([]);
  const [kontrol, setKontrol] = useState(false);
  const dogru = cumleDogruMu(
    secilen.map((i) => p.veri.parcalar[i]!),
    p.veri.cevap,
  );
  return (
    <>
      <small className="sb-kucuk">Cümle Kur: parçalara sırayla dokun</small>
      <p className="sb-soru" lang="en">
        {p.veri.soru}
      </p>
      <div className="tf-cumle" lang="en" data-testid="toefl-cumle">
        {secilen.length ? (
          secilen.map((i) => (
            <button
              key={i}
              className="tf-parcacik secili"
              disabled={kontrol}
              onClick={() => setSecilen((s) => s.filter((x) => x !== i))}
            >
              {p.veri.parcalar[i]}
            </button>
          ))
        ) : (
          <span className="sb-kucuk">Cümle burada kurulur</span>
        )}
      </div>
      <div className="tf-parcaciklar" lang="en">
        {p.veri.parcalar.map((m, i) =>
          secilen.includes(i) ? null : (
            <button
              key={i}
              className="tf-parcacik"
              disabled={kontrol}
              onClick={() => setSecilen((s) => [...s, i])}
              data-testid={`toefl-parcacik-${i}`}
            >
              {m}
            </button>
          ),
        )}
      </div>
      {!kontrol ? (
        <button
          className="btn"
          disabled={secilen.length < p.veri.parcalar.length}
          onClick={() => {
            setKontrol(true);
            p.onSonuc(dogru);
          }}
          data-testid="toefl-kontrol"
        >
          Kontrol et
        </button>
      ) : (
        <Sonuc dogru={dogru} onDevam={p.onDevam} metin={dogru ? undefined : p.veri.cevap} />
      )}
    </>
  );
}

function SesliSoru(p: {
  veri: ToeflParca["soru_turu"][number]["cevabi_sec"];
  onSonuc: (d: boolean) => void;
  onDevam: () => void;
}) {
  const [ses] = useState(() => sesVarMi(SES));
  const [secim, setSecim] = useState<ToeflSik | null>(null);
  useEffect(() => {
    if (ses) soyle(p.veri.sesli_soru, SES);
    return () => sesiDurdur();
  }, [ses, p.veri.sesli_soru]);
  return (
    <>
      <small className="sb-kucuk">Cevabı Seç: duyduğun cümleye en uygun cevap</small>
      {ses ? (
        <div className="tf-sesli">
          <span aria-hidden>🔊</span>
          <button
            className="btn ghost tf-kucuk-btn"
            onClick={() => soyle(p.veri.sesli_soru, SES)}
            data-testid="toefl-tekrar-dinle"
          >
            Tekrar dinle
          </button>
        </div>
      ) : (
        <p className="sb-soru" lang="en" data-testid="toefl-sesli-yazili">
          {p.veri.sesli_soru}
        </p>
      )}
      {secim && ses && (
        <p className="sb-kucuk" lang="en">
          “{p.veri.sesli_soru}”
        </p>
      )}
      <ul className="sb-siklar">
        {TOEFL_SIKLAR.map((h, i) => {
          const durum = !secim ? "" : h === p.veri.dogru ? " dogru" : h === secim ? " yanlis" : " soluk";
          return (
            <li key={h}>
              <button
                className={`sb-sik${durum}`}
                disabled={!!secim}
                onClick={() => {
                  setSecim(h);
                  p.onSonuc(h === p.veri.dogru);
                }}
                data-sik={h}
              >
                <b>{h}</b>
                <span lang="en">{p.veri.secenekler[i]}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {secim && <Sonuc dogru={secim === p.veri.dogru} onDevam={p.onDevam} />}
    </>
  );
}

function ParcaTuru({ parca, onBitti }: { parca: ToeflParca; onBitti: (dogrular: boolean[]) => void }) {
  const [degerler, setDegerler] = useState<string[]>([]);
  const [kontrol, setKontrol] = useState(false);
  const b = bosluklar(parca.parca_turu.metin);
  const dogrular = b.map((x, i) => harfDogruMu(x.on, degerler[i] ?? "", parca.parca_turu.cevaplar[i]!));
  return (
    <div className="sb-kutu">
      <div className="eyebrow">PARÇA TURU · 10 KUTU</div>
      <p className="sb-kucuk">Metindeki eksik harfleri tamamla.</p>
      <p className="tf-harf-metin" lang="en">
        {parca.parca_turu.acik_cumle}
      </p>
      <HarfKutulari
        metin={parca.parca_turu.metin}
        cevaplar={parca.parca_turu.cevaplar}
        kontrol={kontrol}
        degerler={degerler}
        onDegis={(i, v) => setDegerler((d) => Object.assign([...d], { [i]: v }))}
      />
      {!kontrol ? (
        <button className="btn" onClick={() => setKontrol(true)} data-testid="toefl-kontrol">
          Kontrol et
        </button>
      ) : (
        <>
          <p className="sb-kucuk" data-testid="toefl-parca-turu-sonuc">
            {dogrular.filter(Boolean).length}/{TOEFL_PARCA_TURU_KUTU} doğru
          </p>
          <button className="btn" onClick={() => onBitti(dogrular)} data-testid="toefl-parca-turu-bitir">
            Parça&apos;yı tamamla →
          </button>
        </>
      )}
    </div>
  );
}

/** Oku / Dinle'de verilen cevap sayısı (Profil/özet için dışa açık). */
export const toeflCevapSayisi = (s: ToeflIlerlemesi) =>
  Object.values(s.g ?? {}).reduce((t, g) => t + cevaplanan(g.o) + cevaplanan(g.l), 0);

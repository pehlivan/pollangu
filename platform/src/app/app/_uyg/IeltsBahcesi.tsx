"use client";

import Image from "next/image";
import { Suspense, use, useEffect, useRef, useState } from "react";
import type { Kayit } from "@/lib/uygulama/kayit";
import type { PaketIskeleti, Seviye } from "@/lib/icerik/sema";
import { SES_DILLERI } from "@/lib/uygulama/yardimci";
import { cicekAnahtari } from "@/lib/ogrenme/cicekPuani";
import { gunNo } from "@/lib/ogrenme/gunluk";
import { trGunu } from "@/lib/olcum/olcum";
import { ozellikAcik } from "@/lib/ayar/ozellikler";
import { SinavOyunu } from "./Oyun";
import { ieltsCevapId, ieltsFlowerId } from "@/lib/sinav/ieltsDefter";
import { ieltsCicekSonucu, ieltsDogru, ieltsGuncelle, ieltsSahne, ieltsTurSec, ieltsZorluk } from "./depo";
import { akademikYukle } from "@/lib/sinav/ieltsAcademic";
import { birKez } from "@/lib/olcum/istemci";
import { AkademikAna, IeltsTurSekmeleri, IeltsTurSorusu } from "./IeltsAcademic";
import { dinle, konusmaKullanilamaz, sesiDurdur, sesVarMi, sesYokMesaji, soyle, tanimaVarMi, YAVAS_HIZ } from "./ses";
import { bosluklar, cumleDogruMu, harfDogruMu, kalipVurgula, kelimeSayisi } from "@/lib/sinav/toefl";
import { cevapDizisiYaz, cevaplanan } from "@/lib/sinav/toeflIlerleme";
import {
  IELTS_PROGRAM_SAYISI,
  IELTS_SEVIYESI,
  IELTS_TONLAR,
  ieltsSeviyesi,
  ieltsYukle,
  kalipCekirdegi,
  sahneTuruDenetle,
  secmeliDogru,
  soruSecenekleri,
  soylenecekParcalar,
  tamamlamaDenetle,
  TON_KALIBI,
  tonAciklamasi,
  type IeltsSahne,
  type IeltsSoru,
  type IeltsTon,
  type IeltsVerisi,
  type TamamlamaSonucu,
} from "@/lib/sinav/ielts";
import {
  adimAcikMi,
  dogruSay,
  IELTS_ADIM_ADI,
  IELTS_ADIMLARI,
  IELTS_HEDEFLER,
  IELTS_SORU_TURU_UZUNLUK,
  IELTS_TAHMIN_OKUMA_ESIGI,
  IELTS_TAHMIN_URETIM_ESIGI,
  ieltsFlowerBittiMi,
  ieltsTahmini,
  ieltsTurlarBittiMi,
  kalanGun,
  sahneAdimlari,
  siradakiAdim,
  siradakiSahne,
  type IeltsAdimi,
  type IeltsIlerlemesi,
  type IeltsTuru,
} from "@/lib/sinav/ieltsIlerleme";
import { ieltsGeriBildirimIste, type IeltsGeriBildirimCevabi } from "./toeflGeriBildirim";
import { ieltsBildirBaglantisi } from "@/lib/sinav/ieltsGeriBildirim";

/*
 * IELTS Bahçesi (General Training). Kovan › Sınavlar altında, TOEFL gibi ayrı bir yan yol: ilerlemesi
 * `kayit.sinav.ielts`'te durur; seviye, sulama serisi, XP, lig ve Kelime Bahçem değişmez. Sahne merkezli:
 * Oku → 3 Flower → Dinle → Görev → Soru Turu (+ Sahne Turu). Veri yalnız bu ekranlar açılınca yüklenir.
 * Arayüz yalnız Türkçe (Kovan ana dili İngilizce olana gösterilmez).
 */

export const SES = SES_DILLERI.en ?? "en-US";
const ilerlemesi = (k: Kayit): IeltsIlerlemesi => k.sinav?.ielts ?? {};
const bugunNo = () => gunNo(new Date());
const fId = ieltsFlowerId;
export const bandMetni = (b: number) => (Number.isInteger(b) ? String(b) : b.toFixed(1).replace(".", ","));

type Gezinti = { onGeri: () => void };

/* ------------------------------------------------------------------ İlk giriş */

export function IlkGiris({ onBitti, academic }: { onBitti: () => void; academic?: boolean }) {
  const [hedef, setHedef] = useState<number | null>(null);
  const [tarih, setTarih] = useState("");
  const bugun = trGunu(new Date());
  const kaydet = (bos: boolean) => {
    ieltsGuncelle((s) => ({
      ...s,
      i: 1,
      ...(!bos && hedef ? { h: hedef } : {}),
      ...(!bos && tarih && tarih >= bugun ? { e: tarih } : {}),
    }));
    onBitti();
  };
  return (
    <div className="sb-kutu ie-ilk" data-testid="ielts-ilk-giris">
      <div className="ie-vizi-soru">
        <Image src="/img/kovan/vizi-exam.svg" alt="Vızı" width={72} height={72} unoptimized />
        <p>
          <b>Merhaba! Hedefin ne?</b> Hedef bandını ve sınav tarihini bilirsem tahminini ona göre gösteririm.
        </p>
      </div>
      {!academic && (
        <p className="sb-kucuk ie-gt-not">
          Bu bölüm General Training içindir: günlük hayat ve iş metinleri, mektup ve deneme.
        </p>
      )}
      <h3>Hedef band</h3>
      <div className="ie-hedefler" role="group" aria-label="Hedef band">
        {IELTS_HEDEFLER.map((h) => (
          <button
            key={h}
            className={`btn ghost${hedef === h ? " on" : ""}`}
            aria-pressed={hedef === h}
            onClick={() => setHedef(h)}
            data-testid={`ielts-hedef-${h}`}
          >
            {bandMetni(h)}
          </button>
        ))}
      </div>
      <h3>Sınav tarihi</h3>
      <input
        type="date"
        className="ie-tarih"
        min={bugun}
        value={tarih}
        onChange={(e) => setTarih(e.target.value)}
        aria-label="Sınav tarihi"
        data-testid="ielts-tarih"
      />
      <button className="btn" onClick={() => kaydet(false)} disabled={!hedef && !tarih} data-testid="ielts-ilk-kaydet">
        Kaydet ve başla
      </button>
      <button className="btn ghost" onClick={() => kaydet(true)} data-testid="ielts-simdi-degil">
        Şimdi değil
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ Ana ekran */

export function IeltsBahcesi(p: {
  kayit: Kayit;
  onGeri: () => void;
  onSahne: (no: number) => void;
  /** Academic Dosyası aç (verilirse ve `ieltsAcademic` açıksa Academic sekmesi görünür). */
  onDosya?: (no: number) => void;
  /** Derin bağlantıdaki tür (`&tur=academic` / `&tur=gt`); yoksa son seçilen. */
  tur?: IeltsTuru;
}) {
  const v = use(ieltsYukle());
  const s = ilerlemesi(p.kayit);
  const [ilk, setIlk] = useState(!s.i);
  // Academic: bayrak açık ve veri sağlamsa sekme ve tür sorusu; veri bozuksa GT bugünkü gibi ("Yakında").
  const acIstek = ozellikAcik("ieltsAcademic") && !!p.onDosya;
  const [acSaglam, setAcSaglam] = useState<boolean | null>(null);
  useEffect(() => {
    if (!acIstek) return;
    let iptal = false;
    akademikYukle().then(
      () => !iptal && setAcSaglam(true),
      (e) => {
        console.error("IELTS Academic verisi yüklenemedi:", e);
        if (!iptal) setAcSaglam(false);
      },
    );
    return () => {
      iptal = true;
    };
  }, [acIstek]);
  const acVar = acIstek && acSaglam === true;
  const [secili, setSecili] = useState<IeltsTuru>(p.tur ?? s.tur ?? "gt");
  const [eminDegil, setEminDegil] = useState(false);
  // Derin bağlantıdaki tür, tür sorusunun cevabı sayılır.
  useEffect(() => {
    if (acVar && p.tur) ieltsTurSec(p.tur);
  }, [acVar, p.tur]);
  const tur: IeltsTuru = acVar ? secili : "gt";
  useEffect(() => {
    if (tur === "academic") birKez("ielts_academic_ilk");
  }, [tur]);
  const turSec = (t: IeltsTuru) => {
    setSecili(t);
    ieltsTurSec(t);
  };
  const turSorusu = acVar && !s.tur && !p.tur;
  const sira = siradakiSahne(s, v);
  const durum = sira ? sahneAdimlari(s, sira) : null;
  const tamam = v.sahneler.filter((x) => s.g?.[x.no]?.t).length;
  const kalan = IELTS_PROGRAM_SAYISI - v.sahneler.length;
  const gun = kalanGun(s.e, trGunu(new Date()));
  const temalar = [...new Set(v.sahneler.map((x) => x.tema))];
  return (
    <div className="sb-ekran tf-ekran ie-ekran" data-testid="ielts-bahcesi">
      <button className="gback" onClick={p.onGeri}>
        ‹ Sınavlar
      </button>
      <div className="kv-bant ie-bant">
        <div>
          <h2>IELTS Bahçesi</h2>
          <p>{tur === "academic" ? "Academic" : "General Training"} · dört beceri</p>
        </div>
        <Image src="/img/kovan/vizi-exam.svg" alt="Vızı" width={96} height={96} unoptimized />
      </div>
      {acIstek && acSaglam === null && !s.tur ? (
        <p className="sub">IELTS Bahçesi hazırlanıyor…</p>
      ) : turSorusu ? (
        <IeltsTurSorusu
          onSec={(t, emin) => {
            turSec(t);
            setEminDegil(!emin);
          }}
        />
      ) : ilk ? (
        <IlkGiris academic={tur === "academic"} onBitti={() => setIlk(false)} />
      ) : (
        <>
          {acVar && <IeltsTurSekmeleri tur={tur} onSec={(t) => (setEminDegil(false), turSec(t))} />}
          {eminDegil && tur === "gt" && (
            <p className="sb-kutu ia-emin" data-testid="ielts-emin-degil">
              Başvurduğun kurumun istediği türü seç. Emin olana kadar General Training ile başlayabilirsin; üstteki
              sekmeden Academic&apos;e geçebilirsin.
            </p>
          )}
          {tur === "academic" && p.onDosya ? (
            <>
              {gun !== null && (
                <p className="sb-kutu ie-geri-sayim" data-testid="ielts-geri-sayim">
                  {gun === 0 ? "Sınavın bugün. Başarılar! 🍀" : `Sınavına ${gun} gün kaldı.`}
                </p>
              )}
              <Suspense fallback={<p className="sub">Academic hazırlanıyor…</p>}>
                <AkademikAna kayit={p.kayit} onDosya={p.onDosya} bandKarti={<BandKarti s={s} tur="academic" />} />
              </Suspense>
            </>
          ) : (
            <>
              <p className="sb-kucuk tf-not">
                {tamam}/{v.sahneler.length} Sahne tamamlandı. Ayrı ilerleme: seviyen, serin ve XP değişmez.
              </p>
              <BandKarti s={s} />
              {gun !== null && (
                <p className="sb-kutu ie-geri-sayim" data-testid="ielts-geri-sayim">
                  {gun === 0 ? "Sınavın bugün. Başarılar! 🍀" : `Sınavına ${gun} gün kaldı.`}
                </p>
              )}
              {sira && durum ? (
                <div className="sb-kutu" data-testid="ielts-siradaki">
                  <h3>Sıradaki Sahne</h3>
                  <p className="sb-flower-ad">
                    <b>Sahne {sira.no}</b> · {sira.baslik}
                  </p>
                  <p className="sb-kucuk">
                    {sira.tema} · {sira.seviye}
                  </p>
                  <AdimSeridi durum={durum} />
                  <button className="btn" onClick={() => p.onSahne(sira.no)} data-testid="ielts-devam">
                    {siradakiAdim(durum) === "oku" && !s.g?.[sira.no] ? "Başla" : "Devam et"}
                  </button>
                </div>
              ) : (
                <div className="sb-kutu">
                  <p>
                    İlk 10 Sahne&apos;nin hepsi bitti. Yenileri yolda; istediğin Sahne&apos;yi tekrar çalışabilirsin. 🌻
                  </p>
                </div>
              )}
              {temalar.map((t) => (
                <div className="sb-kutu" key={t}>
                  <h3>{t}</h3>
                  <ol className="sb-liste">
                    {v.sahneler
                      .filter((x) => x.tema === t)
                      .map((x) => {
                        const d = sahneAdimlari(s, x);
                        const bitti = !!s.g?.[x.no]?.t;
                        const yarim = !bitti && Object.values(d).some(Boolean);
                        return (
                          <li key={x.no}>
                            <button
                              className="sb-satir"
                              onClick={() => p.onSahne(x.no)}
                              data-testid={`ielts-sahne-${x.no}`}
                            >
                              <span className={`sb-durum${bitti ? " tamam" : yarim ? " yarim" : ""}`} aria-hidden>
                                {bitti ? "✓" : x.no}
                              </span>
                              <span className="sb-satir-ic">
                                <b>{x.baslik}</b>
                                <small>{x.konu}</small>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                  </ol>
                </div>
              ))}
              {kalan > 0 && <p className="sb-kucuk tf-yakinda">{kalan} Sahne daha yakında</p>}
            </>
          )}
        </>
      )}
    </div>
  );
}

export function AdimSeridi({ durum }: { durum: Record<IeltsAdimi, boolean> }) {
  return (
    <ol className="tf-adimlar" aria-label="Adımlar">
      {IELTS_ADIMLARI.map((a) => (
        <li key={a} className={durum[a] ? "tamam" : ""}>
          {IELTS_ADIM_ADI[a]}
          {durum[a] && " ✓"}
        </li>
      ))}
    </ol>
  );
}

export function BandKarti({ s, tur = "gt" }: { s: IeltsIlerlemesi; tur?: IeltsTuru }) {
  const t = ieltsTahmini(s, tur);
  const satirlar = [
    ["Okuma", t.okuma],
    ["Dinleme", t.dinleme],
    ["Yazma", t.yazma],
    ["Konuşma", t.konusma],
  ] as const;
  const var_ = satirlar.some(([, x]) => x);
  return (
    <div className="sb-kutu" data-testid="ielts-band">
      <h3>Tahmini band</h3>
      {s.h && (
        <p className="sb-kucuk" data-testid="ielts-hedef-satiri">
          Hedefin: <b>{bandMetni(s.h)}</b>
        </p>
      )}
      {var_ ? (
        <ul className="tf-tahmin">
          {satirlar.map(([ad, x]) => (
            <li key={ad}>
              <span>{ad}</span>
              <b>{x ? bandMetni(x.band) : "–"}</b>
              <small>{x ? (s.h && x.band >= s.h ? "hedefte" : "0–9") : "veri az"}</small>
            </li>
          ))}
        </ul>
      ) : (
        <p className="sb-kucuk" data-testid="ielts-band-yok">
          Birkaç {tur === "academic" ? "Dosya" : "Sahne"} çalışınca tahminini gösteririz.
        </p>
      )}
      <p className="sb-kucuk">
        Pollangu tahminidir, resmi puan değildir. Okuma ve Dinleme&apos;de en az {IELTS_TAHMIN_OKUMA_ESIGI}&apos;şer
        cevap, Yazma ve Konuşma&apos;da en az {IELTS_TAHMIN_URETIM_ESIGI}&apos;şer geri bildirim gerekir.
        {ozellikAcik("ieltsAcademic") && " Dinleme ve Konuşma General Training ile Academic'te ortaktır."}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ Sahne ekranı */

export function IeltsSahneEkrani(
  p: Gezinti & { kayit: Kayit; no: number; onAdim: (a: IeltsAdimi) => void; onFlower: (no: number) => void },
) {
  const v = use(ieltsYukle());
  const sahne = v.sahneler[p.no - 1]!;
  const s = ilerlemesi(p.kayit);
  const durum = sahneAdimlari(s, sahne);
  const sira = siradakiAdim(durum);
  const g = s.g?.[p.no] ?? {};
  const alt: Record<IeltsAdimi, string> = {
    oku: `Bölüm ${sahne.oku.bolum} · ${sahne.oku.sorular.length} soru${g.o ? ` · ${dogruSay(g.o)} doğru` : ""}`,
    flower: `${sahne.flowers.filter((f) => s.b?.[f.no] !== undefined).length}/3 Flower · dört beceri`,
    dinle: `Bölüm ${sahne.dinle.bolum} · ${sahne.dinle.sorular.length} soru${g.l ? ` · ${dogruSay(g.l)} doğru` : ""}`,
    gorev: `Yaz (${sahne.gorev.yaz.tur}) ve Konuş (Part 1–3)`,
    tur: `9 soru + Sahne Turu${g.t ? " · tamam" : ""}`,
  };
  return (
    <div className="sb-ekran tf-ekran ie-ekran" data-testid="ielts-sahne">
      <button className="gback" onClick={p.onGeri}>
        ‹ IELTS Bahçesi
      </button>
      <div className="scard sb-ust">
        <div className="eyebrow">
          SAHNE {sahne.no} · {sahne.tema.toLocaleUpperCase("tr")}
        </div>
        <h2>{sahne.baslik}</h2>
        <p className="sb-kucuk">
          {sahne.konu} · {sahne.seviye}
        </p>
      </div>
      <ol className="tf-parca-adimlari">
        {IELTS_ADIMLARI.map((a, i) => {
          const acik = adimAcikMi(durum, a);
          return (
            <li key={a} className={durum[a] ? "tamam" : a === sira ? "aktif" : acik ? "" : "kilitli"}>
              <div className="tf-adim-ust">
                <span className="sb-durum" aria-hidden>
                  {durum[a] ? "✓" : i + 1}
                </span>
                <span className="sb-satir-ic">
                  <b>{IELTS_ADIM_ADI[a]}</b>
                  <small>{alt[a]}</small>
                </span>
                {a !== "flower" && (
                  <button
                    className={a === sira ? "btn tf-adim-btn" : "btn ghost tf-adim-btn"}
                    disabled={!acik}
                    onClick={() => p.onAdim(a)}
                    data-testid={`ielts-adim-${a}`}
                  >
                    {durum[a] ? "Tekrar" : acik ? "Başla" : "🔒"}
                  </button>
                )}
              </div>
              {a === "flower" && (
                <ul className="tf-flowerlar">
                  {sahne.flowers.map((f) => {
                    const bitti = s.b?.[f.no] !== undefined;
                    return (
                      <li key={f.no}>
                        <button
                          className="sb-satir"
                          disabled={!acik}
                          onClick={() => p.onFlower(f.no)}
                          data-testid={`ielts-flower-${f.no}`}
                        >
                          <span className={`sb-durum${bitti ? " tamam" : ""}`} aria-hidden>
                            {bitti ? "✓" : "🌸"}
                          </span>
                          <span className="sb-satir-ic">
                            <b lang="en">{f.kalip}</b>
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

/* ------------------------------------------------------------------ Ortak: soru formu (Oku / Dinle) */

const TFNG_IPUCU = "pl-ielts-tfng";
const TFNG_IPUCU_SINIR = 3;
const tfngIpucuSayisi = () => {
  try {
    return Number(localStorage.getItem(TFNG_IPUCU) ?? 0) || 0;
  } catch {
    return 0;
  }
};
const TFNG_METNI =
  "False, metnin tersini söyler. Not Given, metinde hiç yoktur. Kendi bilgini değil, yalnızca metni kullan.";

type Degerlendirme = { dogru: boolean; tamamlama?: TamamlamaSonucu };

function degerlendir(q: IeltsSoru, cevap: string): Degerlendirme {
  if (q.tip === "tamamlama") {
    const t = tamamlamaDenetle(q, cevap);
    return { dogru: t.durum === "dogru", tamamlama: t };
  }
  return { dogru: cevap === secmeliDogru(q) };
}

/**
 * Oku ve Dinle soruları: hepsi bir arada (sınavdaki gibi), "Cevapları kontrol et" ile birlikte denetlenir.
 * Sonuç soru başına ilk denemede yazılır ("1"/"0"); yeniden çözmek kaydı değiştirmez.
 */
function SoruFormu({
  sorular,
  alan,
  sahne,
  talimat,
  onKontrol,
}: {
  sorular: IeltsSoru[];
  alan: "o" | "l";
  sahne: IeltsSahne;
  talimat?: string;
  onKontrol: (dogru: number) => void;
}) {
  const [cevaplar, setCevaplar] = useState<string[]>(() => sorular.map(() => ""));
  const [sonuc, setSonuc] = useState<Degerlendirme[] | null>(null);
  const [ipucu, setIpucu] = useState(false);
  const tamam = cevaplar.every((c) => c.trim());
  const kontrol = () => {
    const d = sorular.map((q, i) => degerlendir(q, cevaplar[i]!));
    setSonuc(d);
    ieltsSahne(sahne.no, (g) => {
      let dizi = g[alan];
      d.forEach((x, i) => {
        if ((dizi ?? "")[i] === "1" || (dizi ?? "")[i] === "0") return;
        dizi = cevapDizisiYaz(dizi, sorular.length, i, x.dogru ? "1" : "0");
      });
      return { ...g, [alan]: dizi };
    });
    // Yazım hatası (neredeyse doğru) ve kelime sınırı: o cevabın doğru yazımı Petek Defteri'nde Zorlandıklarım'a.
    for (const k of ["y", "k"] as const) {
      const durum = k === "y" ? "neredeyse" : "sinir";
      const ids = d.flatMap((x, i) => (x.tamamlama?.durum === durum ? [ieltsCevapId(sahne.no, alan, i)] : []));
      if (ids.length) ieltsZorluk(ids, k);
    }
    const tfngYanlis = sorular.some((q, i) => q.tip === "tfng" && !d[i]!.dogru);
    const n = tfngIpucuSayisi();
    if (tfngYanlis && n < TFNG_IPUCU_SINIR) {
      setIpucu(true);
      try {
        localStorage.setItem(TFNG_IPUCU, String(n + 1));
      } catch {}
    }
    onKontrol(d.filter((x) => x.dogru).length);
  };
  // Soru türü değişince başlık ("True / False / Not Given", "Cümle tamamlama"…) bir kez gösterilir.
  const basliklar = sorular.map((q, i) =>
    q.tur_etiketi && q.tur_etiketi !== sorular[i - 1]?.tur_etiketi ? q.tur_etiketi : null,
  );
  return (
    <div className="sb-kutu" data-testid={alan === "o" ? "ielts-oku-sorular" : "ielts-dinle-sorular"}>
      {talimat && (
        <p className="sb-kucuk ie-talimat" lang="en">
          {talimat}
        </p>
      )}
      <ol className="ie-sorular">
        {sorular.map((q, i) => {
          const baslik = basliklar[i];
          const d = sonuc?.[i];
          return (
            <li key={i} className={d ? (d.dogru ? "dogru" : "yanlis") : ""} data-testid={`ielts-soru-${i}`}>
              {baslik && <small className="ie-tur-etiketi">{baslik}</small>}
              <SoruGirdisi
                q={q}
                deger={cevaplar[i]!}
                kilitli={!!sonuc}
                onDegis={(x) => setCevaplar((c) => Object.assign([...c], { [i]: x }))}
                dogru={d ? (secmeliDogru(q) ?? undefined) : undefined}
              />
              {d && <SoruGeriBildirimi q={q} d={d} />}
            </li>
          );
        })}
      </ol>
      {!sonuc && (
        <button className="btn" disabled={!tamam} onClick={kontrol} data-testid="ielts-kontrol">
          {tamam ? "Cevapları kontrol et" : "Önce bütün soruları cevapla"}
        </button>
      )}
      {ipucu && (
        <div className="ie-vizi-soru" data-testid="ielts-tfng-ipucu">
          <Image src="/img/kovan/vizi-exam.svg" alt="Vızı" width={56} height={56} unoptimized />
          <p>{TFNG_METNI}</p>
        </div>
      )}
    </div>
  );
}

function SoruGirdisi({
  q,
  deger,
  kilitli,
  onDegis,
  dogru,
}: {
  q: IeltsSoru;
  deger: string;
  kilitli: boolean;
  onDegis: (x: string) => void;
  dogru?: string;
}) {
  if (q.tip === "tamamlama") {
    const [on, ...geri] = q.soru.split(/_{3,}/);
    return (
      <p className="sb-soru ie-tamamlama" lang="en">
        {on}
        <input
          className="ie-bosluk"
          value={deger}
          onChange={(e) => onDegis(e.target.value)}
          disabled={kilitli}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label={`Boşluk: en fazla ${q.kelime_siniri.kelime} kelime${q.kelime_siniri.sayi ? " ve/veya bir sayı" : ""}`}
          data-testid="ielts-bosluk"
        />
        {geri.join("______")}
        <small className="ie-sinir">
          {" "}
          (en fazla {q.kelime_siniri.kelime} kelime{q.kelime_siniri.sayi ? " ve/veya bir sayı" : ""})
        </small>
      </p>
    );
  }
  const secenekler = soruSecenekleri(q);
  return (
    <>
      <p className="sb-soru" lang="en">
        {q.tip === "baslik" ? `${q.soru}: hangi başlık?` : q.soru}
      </p>
      {q.tip === "eslestirme" && <small className="sb-kucuk">Seçenekler: {q.secenekler_aciklama}</small>}
      <div className={`ie-secenekler${q.tip === "tfng" || q.tip === "eslestirme" ? " yan" : ""}`}>
        {secenekler.map((s) => {
          const durum =
            dogru === undefined ? "" : s.deger === dogru ? " dogru" : s.deger === deger ? " yanlis" : " soluk";
          return (
            <button
              key={s.deger}
              className={`sb-sik${durum}${deger === s.deger && dogru === undefined ? " secili" : ""}`}
              aria-pressed={deger === s.deger}
              disabled={kilitli}
              onClick={() => onDegis(s.deger)}
              data-sik={s.deger}
            >
              <span lang="en">{s.etiket}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

function SoruGeriBildirimi({ q, d }: { q: IeltsSoru; d: Degerlendirme }) {
  const t = d.tamamlama;
  return (
    <div className={`sb-aciklama ${d.dogru ? "ok" : "no"}`} aria-live="polite">
      {d.dogru ? (
        <b>Doğru! 🌸</b>
      ) : t?.durum === "sinir" ? (
        <b data-testid="ielts-sinir-uyari">Kelime sınırını aştın: en fazla {t.sinir} kelime.</b>
      ) : t?.durum === "neredeyse" ? (
        <b data-testid="ielts-neredeyse">
          Neredeyse doğru: doğrusu <span lang="en">{t.dogrusu}</span>. Sınavda yazım hatası yanlış sayılır.
        </b>
      ) : (
        <b>
          Doğrusu: <span lang="en">{t && "dogrusu" in t ? t.dogrusu : secmeliDogru(q)}</span>
        </b>
      )}
      {(q.aciklama || t?.durum === "sinir") && q.aciklama && <p>{q.aciklama}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ Oku */

export function IeltsOku(p: Gezinti & { no: number; onSahne: () => void }) {
  const v = use(ieltsYukle());
  const sahne = v.sahneler[p.no - 1]!;
  const [dogru, setDogru] = useState<number | null>(null);
  const kaliplar = sahne.flowers.map((f) => kalipCekirdegi(f.kalip));
  const vurgu = dogru !== null ? kaliplar : undefined;
  return (
    <div className="sb-ekran tf-ekran ie-ekran" data-testid="ielts-oku">
      <button className="gback" onClick={p.onGeri}>
        ‹ Sahne {sahne.no}
      </button>
      <div className="ie-vizi-soru">
        <Image src="/img/kovan/vizi-exam.svg" alt="Vızı" width={56} height={56} unoptimized />
        <p>{sahne.oku.vizi}</p>
      </div>
      <div className="sb-kutu">
        <div className="eyebrow">OKU · BÖLÜM {sahne.oku.bolum}</div>
        <div className="tf-metin" lang="en" data-testid="ielts-metin">
          {sahne.oku.bloklar.map((b, i) => (
            <div key={i} className="ie-blok">
              {b.baslik && <h4>{b.baslik}</h4>}
              {b.metin?.split(/\n+/).map((m, j) => (
                <p key={j}>
                  <Vurgulu metin={m} vurgu={vurgu} />
                </p>
              ))}
            </div>
          ))}
        </div>
        <p className="sb-kucuk">{sahne.oku.kelime_sayisi} kelime</p>
      </div>
      <SoruFormu sorular={sahne.oku.sorular} alan="o" sahne={sahne} onKontrol={setDogru} />
      {dogru !== null && (
        <div className="sb-kutu" data-testid="ielts-oku-sonuc">
          <div className="eyebrow">OKUMA BİTTİ</div>
          <h2>
            {dogru}/{sahne.oku.sorular.length}
          </h2>
          <p className="sb-kucuk">
            Metinde işaretli 3 kalıp bu Sahne&apos;nin Flower&apos;ları:{" "}
            <span lang="en">{sahne.flowers.map((f) => f.kalip).join(" · ")}</span>
          </p>
          <button className="btn" onClick={p.onSahne} data-testid="ielts-sahneye-don">
            Flower&apos;lara geç →
          </button>
        </div>
      )}
    </div>
  );
}

export function Vurgulu({ metin, vurgu }: { metin: string; vurgu?: string[] }) {
  if (!vurgu) return <>{metin}</>;
  return (
    <>
      {kalipVurgula(metin, vurgu).map((y, j) =>
        y.kalip ? (
          <mark key={j} className="tf-kalip">
            {y.metin}
          </mark>
        ) : (
          y.metin
        ),
      )}
    </>
  );
}

/* ------------------------------------------------------------------ Flower */

const seviyeOnbellegi = new WeakMap<IeltsVerisi, { seviye: Seviye; paket: PaketIskeleti }>();
function ieltsDersi(v: IeltsVerisi) {
  let d = seviyeOnbellegi.get(v);
  if (!d) {
    const seviye = ieltsSeviyesi(v);
    d = { seviye, paket: { kaynakDil: "tr", hedefDil: "en", seviyeler: [seviye] } };
    seviyeOnbellegi.set(v, d);
  }
  return d;
}
export { IELTS_SEVIYESI };

/** IELTS Flower'ı: TOEFL'daki gibi Öğren (kalıbın kuralı) + Okuma, Yazma, Konuşma; her beceride 4 doğru yeter, yalnız IELTS ilerlemesine. */
export function IeltsFlower(p: { kayit: Kayit; no: number; onTekrar: () => void; onGeri: () => void }) {
  const v = use(ieltsYukle());
  const { seviye, paket } = ieltsDersi(v);
  const kalip = seviye.kaliplar[p.no - 1]!;
  const sahneNo = Math.ceil(p.no / 3);
  const anahtar = cicekAnahtari(IELTS_SEVIYESI, kalip);
  const n = kalip.ogeler.length;
  const yok = () => {};
  const n_ = v.notlar.get(p.no);
  return (
    <SinavOyunu
      paket={paket}
      seviye={seviye}
      kayit={p.kayit}
      sv={IELTS_SEVIYESI}
      k={p.no - 1}
      onIlkBitti={yok}
      onCicek={yok}
      onSeviye={p.onGeri}
      onKelimeBahcem={yok}
      adimlar={["ogren", "reading", "writing", "speaking"]}
      sinav={{
        etiket: `IELTS • Sahne ${sahneNo} • Flower ${((p.no - 1) % 3) + 1} / 3`,
        ilerleme: ilerlemesi(p.kayit),
        flowerNo: p.no,
        onTurBitti: () => {
          let bitti = false;
          ieltsGuncelle((s) => {
            bitti = ieltsFlowerBittiMi(s.p, anahtar, n, konusmaKullanilamaz());
            return bitti && s.b?.[p.no] === undefined ? { ...s, b: { ...s.b, [p.no]: bugunNo() } } : s;
          });
          return bitti;
        },
        onOkuZor: () => ieltsZorluk([fId(p.no)], "o"),
        // IELTS notu, Öğren adımındaki "Kalıbın kuralı" kartının biçimine çevrilir.
        not: n_
          ? {
              no: n_.no,
              kural: n_.kural,
              yapi: n_.kalip,
              dikkat: [`Türkçesi: ${n_.anlam}`],
              sinavda: `Aynı anlamı başka yoldan da söyleyebilirsin: *${n_.alternatif}*`,
            }
          : undefined,
        onSoruTuru: p.onGeri,
        onTekrar: p.onTekrar,
        onGeri: p.onGeri,
        toefl: {
          kaydet: { dogru: ieltsDogru, sonuc: ieltsCicekSonucu },
          onOgrenBitti: yok,
          bittiMi: (konusmaYok) => ieltsFlowerBittiMi(ilerlemesi(p.kayit).p, anahtar, n, konusmaYok),
          geriAdi: `Sahne ${sahneNo}'ye dön`,
          metin: {
            tamam: "kalıbını Okuma, Yazma ve Konuşma ile çalıştın. Sahne'de sıradaki adıma geçebilirsin.",
            eksik: "Flower'ın bitmesi için Okuma, Yazma ve Konuşma'nın her birinde 4 doğru cümle yeter.",
          },
        },
      }}
    />
  );
}

/* ------------------------------------------------------------------ Dinle */

const ON_IZLEME_SN = 30;

/**
 * Sınavdaki gibi tek seferlik dinleme: satırlar konuşmacıya göre farklı sesle okunur, metin gösterilmez.
 * Duraklatılabilir (kaldığı satırdan sürer), geri sarılamaz.
 */
export type DinleKaydi = { metin: { konusmaci: string; satir: string }[]; konusmacilar: string[] };

export function TekDinleme({ dinle: kayit, onBitti }: { dinle: DinleKaydi; onBitti: () => void }) {
  const satirlar = kayit.metin;
  const [i, setI] = useState(0);
  const [caliyor, setCaliyor] = useState(false);
  const oturum = useRef(0);
  useEffect(
    () => () => {
      oturum.current++;
      sesiDurdur();
    },
    [],
  );
  const oku = (j: number) => {
    const o = ++oturum.current;
    const adim = (k: number) => {
      if (o !== oturum.current) return;
      if (k >= satirlar.length) {
        setCaliyor(false);
        setI(satirlar.length);
        onBitti();
        return;
      }
      setI(k);
      const x = satirlar[k]!;
      const kisi = Math.max(0, kayit.konusmacilar.indexOf(x.konusmaci));
      soyle(x.satir, SES, () => adim(k + 1), 1, kisi);
    };
    setCaliyor(true);
    adim(j);
  };
  const durdur = () => {
    oturum.current++;
    sesiDurdur();
    setCaliyor(false);
  };
  const bitti = i >= satirlar.length;
  return (
    <div className="ie-oynatici" data-testid="ielts-oynatici">
      <div className="ie-ilerleme" aria-hidden>
        <span style={{ width: `${Math.round((i / satirlar.length) * 100)}%` }} />
      </div>
      {bitti ? (
        <p className="sb-kucuk">Kayıt bitti.</p>
      ) : caliyor ? (
        <button className="btn ghost" onClick={durdur} data-testid="ielts-duraklat">
          ⏸ Duraklat
        </button>
      ) : (
        <button className="btn pink" onClick={() => oku(i)} data-testid="ielts-oynat">
          {i === 0 ? "▶ Dinlemeye başla" : "▶ Sürdür"}
        </button>
      )}
      <p className="sb-kucuk">Sınavdaki gibi bir kez çalar; duraklatabilirsin ama geri saramazsın.</p>
    </div>
  );
}

export function IeltsDinle(p: Gezinti & { no: number; onSahne: () => void }) {
  const v = use(ieltsYukle());
  const sahne = v.sahneler[p.no - 1]!;
  const [ses] = useState(() => sesVarMi(SES));
  const [asama, setAsama] = useState<"onizleme" | "dinle" | "sonuc">(ses ? "onizleme" : "dinle");
  const [kalan, setKalan] = useState(ON_IZLEME_SN);
  const [dogru, setDogru] = useState<number | null>(null);
  const [metin, setMetin] = useState(!ses);
  useEffect(() => {
    if (asama !== "onizleme") return;
    const t = window.setTimeout(() => {
      if (kalan <= 1) setAsama("dinle");
      else setKalan(kalan - 1);
    }, 1000);
    return () => clearTimeout(t);
  }, [asama, kalan]);
  // Kontrolden sonra serbest tekrar (baştan sona; başka bir okuma başlarsa bu zincir kendiliğinden durur).
  const tekrar = () => {
    const adim = (k: number) => {
      if (k >= sahne.dinle.metin.length) return;
      const x = sahne.dinle.metin[k]!;
      soyle(x.satir, SES, () => adim(k + 1), 1, Math.max(0, sahne.dinle.konusmacilar.indexOf(x.konusmaci)));
    };
    adim(0);
  };
  return (
    <div className="sb-ekran tf-ekran ie-ekran" data-testid="ielts-dinle">
      <button className="gback" onClick={p.onGeri}>
        ‹ Sahne {sahne.no}
      </button>
      <div className="sb-kutu">
        <div className="eyebrow">DİNLE · BÖLÜM {sahne.dinle.bolum}</div>
        <p>{sahne.dinle.aciklama}</p>
        {!ses && (
          <p className="sb-kucuk tf-uyari" data-testid="ielts-ses-yok">
            {sesYokMesaji("en")} Bu yüzden konuşmanın metni baştan gösteriliyor.
          </p>
        )}
        {asama === "onizleme" && (
          <div className="ie-onizleme" data-testid="ielts-onizleme">
            <p>
              <b>Soruları oku: {kalan} sn</b> Sınavda dinlemeden önce sorulara bakmak için süre verilir.
            </p>
            <button className="btn" onClick={() => setAsama("dinle")} data-testid="ielts-onizleme-gec">
              Hazırım, dinlemeye geç
            </button>
          </div>
        )}
        {asama !== "onizleme" && ses && dogru === null && <TekDinleme dinle={sahne.dinle} onBitti={() => undefined} />}
        {metin && (
          <div className="tf-metin" lang="en" data-testid="ielts-dinle-metni">
            {sahne.dinle.metin.map((x, i) => (
              <p key={i}>
                <b className="tf-kim">{x.konusmaci}: </b>
                {x.satir}
              </p>
            ))}
          </div>
        )}
      </div>
      <SoruFormu
        sorular={sahne.dinle.sorular}
        alan="l"
        sahne={sahne}
        talimat={sahne.dinle.talimat}
        onKontrol={(d) => {
          sesiDurdur();
          setDogru(d);
          setAsama("sonuc");
        }}
      />
      {dogru !== null && (
        <div className="sb-kutu" data-testid="ielts-dinle-sonuc">
          <div className="eyebrow">DİNLEME BİTTİ</div>
          <h2>
            {dogru}/{sahne.dinle.sorular.length}
          </h2>
          {ses && (
            <button className="btn ghost" onClick={tekrar} data-testid="ielts-tekrar-dinle">
              🔊 Tekrar dinle
            </button>
          )}
          {!metin && (
            <button className="btn ghost" onClick={() => setMetin(true)} data-testid="ielts-metni-goster">
              Metni göster
            </button>
          )}
          {sahne.dinle.ogretmen_notu && (
            <div className="ie-tuzak" data-testid="ielts-tuzaklar">
              <h4>Tuzaklar</h4>
              <p>{sahne.dinle.ogretmen_notu}</p>
            </div>
          )}
          <button className="btn" onClick={p.onSahne} data-testid="ielts-sahneye-don">
            Sahne&apos;ye dön →
          </button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Görev: geri bildirim kartı */

const OZ_DENETIM = [
  "Görevin her maddesine değindin mi?",
  "Paragrafların bir düzen izliyor mu (giriş, gelişme, sonuç)?",
  "Bu Sahne'nin kalıplarından en az birini kullandın mı?",
  "Kelime sınırına ulaştın mı?",
];

export function GeriBildirimKarti({
  c,
  konusma,
  baglam,
}: {
  c: IeltsGeriBildirimCevabi;
  konusma?: boolean;
  baglam: string;
}) {
  if (!c.tamam)
    return (
      <div className="sb-aciklama no" data-testid="ielts-geri-bildirim-yok" aria-live="polite">
        <b>
          {c.neden === "limit"
            ? `Bugünkü ${konusma ? "konuşma" : "yazma"} geri bildirim hakkın bitti (TOEFL ile ortak, günde 3). Yarın yeniden dene.`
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
    <div className="sb-aciklama ok tf-geri-bildirim" data-testid="ielts-geri-bildirim" aria-live="polite">
      <p className="tf-yz-etiket" data-testid="ielts-yz-etiketi">
        <span aria-hidden>✨</span> Bu geri bildirimi yapay zekâ yazdı. Bir tahmindir, resmi puan değildir.
      </p>
      <b>
        Tahmini band: {bandMetni(s.band_alt)}–{bandMetni(s.band_ust)}
      </b>
      <ul className="tf-liste ie-olcutler">
        {s.olcutler.map((o) => (
          <li key={o.ad}>
            <span lang="en">{o.ad}</span> <b>{bandMetni(o.band)}</b>
            <br />
            <small>{o.not}</small>
          </li>
        ))}
      </ul>
      {konusma && <p className="sb-kucuk">Telaffuz bu metinden ölçülemez; kaydını dinle.</p>}
      {s.genel_bakis && (
        <p data-testid="ielts-genel-bakis">
          <small>GENEL BAKIŞ</small> {s.genel_bakis.var ? "Var ✓" : "Yok"}
          {s.genel_bakis.not && <> · {s.genel_bakis.not}</>}
        </p>
      )}
      {s.veri && s.veri.length > 0 && (
        <div data-testid="ielts-veri">
          <small>VERİ</small>
          <ul className="tf-liste">
            {s.veri.map((v, i) => (
              <li key={i}>
                <span lang="en">{v.ifade}</span>: <b>{v.durum}</b>
                {v.dogrusu && (
                  <>
                    {" "}
                    (doğrusu <span lang="en">{v.dogrusu}</span>)
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {s.yorum_var && (
        <p data-testid="ielts-yorum-var">
          <small>DİKKAT</small> Metinde neden ya da görüş var; Task 1&apos;de yalnızca grafikte görüneni yaz.
        </p>
      )}
      {s.ton_uygun !== undefined && (
        <p>
          <small>TON</small> {s.ton_uygun ? "Mektubun tonu uygun." : "Mektubun tonu göreve uymuyor."}
        </p>
      )}
      {s.maddeler && (
        <ul className="tf-liste">
          {s.maddeler.map((m) => (
            <li key={m.madde}>
              {m.karsilandi ? "✓" : "○"} <span lang="en">{m.madde}</span>
            </li>
          ))}
        </ul>
      )}
      {s.uzunluk && (
        <p>
          <small>UZUNLUK</small> {s.uzunluk}
        </p>
      )}
      {s.sure_notu && (
        <p>
          <small>SÜRE</small> {s.sure_notu}
        </p>
      )}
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
      <p>
        <small>SONRAKİ ADIM</small> {s.sonraki_adim}
      </p>
      <p className="sb-kucuk tf-bildir">
        Uygunsuz ya da yanlış bir şey mi gördün?{" "}
        <a href={ieltsBildirBaglantisi(s, baglam)} data-testid="ielts-bildir">
          Bildir
        </a>
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ Görev */

export function IeltsGorev(p: Gezinti & { kayit: Kayit; no: number; girisli: boolean; onSahne: () => void }) {
  const v = use(ieltsYukle());
  const sahne = v.sahneler[p.no - 1]!;
  const g = ilerlemesi(p.kayit).g?.[p.no] ?? {};
  const [sekme, setSekme] = useState<"yaz" | "konus">(g.y && !g.k ? "konus" : "yaz");
  const geriBildirim = ozellikAcik("ieltsGeriBildirim") && p.girisli;
  return (
    <div className="sb-ekran tf-ekran ie-ekran" data-testid="ielts-gorev">
      <button className="gback" onClick={p.onGeri}>
        ‹ Sahne {sahne.no}
      </button>
      <div className="segm" role="tablist">
        <button
          className={sekme === "yaz" ? "on" : ""}
          role="tab"
          aria-selected={sekme === "yaz"}
          onClick={() => setSekme("yaz")}
        >
          Yaz{g.y ? " ✓" : ""}
        </button>
        <button
          className={sekme === "konus" ? "on" : ""}
          role="tab"
          aria-selected={sekme === "konus"}
          onClick={() => setSekme("konus")}
          data-testid="ielts-sekme-konus"
        >
          Konuş{g.k ? " ✓" : ""}
        </button>
      </div>
      <div hidden={sekme !== "yaz"}>
        <GorevYaz sahne={sahne} geriBildirim={geriBildirim} onBitti={() => setSekme("konus")} />
      </div>
      <div hidden={sekme !== "konus"}>
        <GorevKonus
          kb={{
            konus: sahne.gorev.konus,
            etiket: `Sahne ${sahne.no}`,
            iste: (q) => ieltsGeriBildirimIste({ sahne: sahne.no, gorev: "konus", ...q }),
            onBand: (v) => ieltsSahne(sahne.no, (g) => ({ ...g, v })),
            onTamam: () => ieltsSahne(sahne.no, (g) => ({ ...g, k: g.k ?? bugunNo() })),
          }}
          geriBildirim={geriBildirim}
          aktif={sekme === "konus"}
          onBitti={p.onSahne}
        />
      </div>
    </div>
  );
}

const YAZ_EN_AZ = 50;

function GorevYaz({ sahne, geriBildirim, onBitti }: { sahne: IeltsSahne; geriBildirim: boolean; onBitti: () => void }) {
  const y = sahne.gorev.yaz;
  const [ton, setTon] = useState<IeltsTon | null>(null);
  const tonTamam = y.task === 2 || ton === y.ton;
  const [metin, setMetin] = useState("");
  const [sureAcik, setSureAcik] = useState(false);
  const [kalan, setKalan] = useState(y.sure_dk * 60);
  const [model, setModel] = useState(false);
  const [cevap, setCevap] = useState<IeltsGeriBildirimCevabi | null>(null);
  const [bekliyor, setBekliyor] = useState(false);
  const kelime = kelimeSayisi(metin);
  useEffect(() => {
    if (!sureAcik || kalan <= 0) return;
    const t = window.setTimeout(() => setKalan((k) => k - 1), 1000);
    return () => clearTimeout(t);
  }, [sureAcik, kalan]);
  const iste = async () => {
    setBekliyor(true);
    const c = await ieltsGeriBildirimIste({ sahne: sahne.no, gorev: "yaz", metin });
    setCevap(c);
    setBekliyor(false);
    if (c.tamam) ieltsSahne(sahne.no, (g) => ({ ...g, w: [c.sonuc.band_alt, c.sonuc.band_ust] }));
  };
  const dk = `${Math.floor(kalan / 60)}:${String(kalan % 60).padStart(2, "0")}`;
  return (
    <div className="sb-kutu" data-testid="ielts-yaz">
      <div className="eyebrow">YAZ · {y.tur.toLocaleUpperCase("tr")}</div>
      <div className="tf-tartisma" lang="en">
        <p>{y.gorev}</p>
        {y.task === 1 && (
          <ul className="tf-liste">
            {y.maddeler.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        )}
        <p className="sb-kucuk">{y.ek}</p>
      </div>
      {y.task === 2 && (
        <ul className="tf-liste" data-testid="ielts-deneme-plani">
          {y.maddeler.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
      {y.task === 1 && (
        <div className="ie-ton" data-testid="ielts-ton">
          <b>Önce tonu seç: bu mektup nasıl olmalı?</b>
          <div className="ie-secenekler yan">
            {IELTS_TONLAR.map((t) => (
              <button
                key={t}
                className={`sb-sik${ton === t ? (t === y.ton ? " dogru" : " yanlis") : ""}`}
                disabled={tonTamam}
                onClick={() => setTon(t)}
                data-testid={`ielts-ton-${t}`}
              >
                {t}
              </button>
            ))}
          </div>
          {ton && ton !== y.ton && y.ton && (
            <div className="ie-vizi-soru" data-testid="ielts-ton-aciklama">
              <Image src="/img/kovan/vizi-exam.svg" alt="Vızı" width={56} height={56} unoptimized />
              <p>{tonAciklamasi(y.ton)} Bir daha dene.</p>
            </div>
          )}
          {tonTamam && y.ton && (
            <div className="tf-yonerge" data-testid="ielts-ton-karti">
              <b>Doğru: {y.ton.toLocaleLowerCase("tr")} ton.</b>
              <p>
                Açılış: <span lang="en">{TON_KALIBI[y.ton].acilis}</span> · Kapanış:{" "}
                <span lang="en">{TON_KALIBI[y.ton].kapanis}</span>
              </p>
            </div>
          )}
        </div>
      )}
      {tonTamam && (
        <>
          <p className="sb-kucuk">💡 {y.ipucu}</p>
          <textarea
            className="tf-yazi"
            lang="en"
            value={metin}
            onChange={(e) => setMetin(e.target.value)}
            rows={10}
            maxLength={3000}
            spellCheck={false}
            aria-label="Cevabın"
            data-testid="ielts-yaz-yazi"
          />
          <div className="tf-yaz-alt">
            <span className={kelime >= y.alt_sinir ? "tamam" : ""} data-testid="ielts-kelime">
              {kelime} kelime · en az {y.alt_sinir}
            </span>
            {sureAcik ? (
              <span className={`tf-sure${kalan === 0 ? " az" : ""}`}>
                {kalan === 0 ? "Süre doldu, yazmaya devam edebilirsin" : `⏱ ${dk}`}
              </span>
            ) : (
              <button className="sb-hatirla" onClick={() => setSureAcik(true)}>
                ⏱ {y.sure_dk} dk süre tut
              </button>
            )}
          </div>
          {geriBildirim && !cevap && (
            <button
              className="btn ghost"
              onClick={iste}
              disabled={bekliyor || kelime < YAZ_EN_AZ}
              data-testid="ielts-geri-bildirim-al"
            >
              {bekliyor
                ? "Geri bildirim hazırlanıyor…"
                : kelime < YAZ_EN_AZ
                  ? `Geri bildirim için en az ${YAZ_EN_AZ} kelime`
                  : "Geri bildirim al"}
            </button>
          )}
          {cevap && <GeriBildirimKarti c={cevap} baglam={`Sahne ${sahne.no} · Yazma`} />}
          {kelime >= YAZ_EN_AZ && !model && (
            <button className="btn ghost" onClick={() => setModel(true)} data-testid="ielts-model-goster">
              Model cevabı gör
            </button>
          )}
          {model && (
            <div className="tf-model" lang="en" data-testid="ielts-model">
              <small>MODEL CEVAP ({y.model_kelime} kelime)</small>
              {y.model.split(/\n+/).map((m, i) => (
                <p key={i}>{m}</p>
              ))}
            </div>
          )}
          <button
            className="btn"
            disabled={kelime < YAZ_EN_AZ}
            onClick={() => {
              ieltsSahne(sahne.no, (g) => ({ ...g, y: g.y ?? bugunNo() }));
              onBitti();
            }}
            data-testid="ielts-yaz-bitir"
          >
            {kelime < YAZ_EN_AZ ? `Bitirmek için en az ${YAZ_EN_AZ} kelime` : "Konuşma görevine geç →"}
          </button>
        </>
      )}
    </div>
  );
}

type KonusSorusu = { part: 1 | 2 | 3; soru: number; metin: string; sure: number };
const HAZIRLIK_SN = 60;
const PART2_SN = 120;
const PART2_EN_AZ_SN = 60;

/** Konuş görevinin verisi ve kaydı (GT Sahne'si ya da Academic Dosyası). */
export type KonusBaglami = {
  konus: {
    part1: string[];
    part2: { konu: string; maddeler: string[]; son: string };
    part3: string[];
    ipucu: string;
    /** Part 2 örnek konuşması (Academic); öğrenci konuştuktan sonra açılır. */
    model?: string;
  };
  /** "Sahne 3" / "Dosya 3" (Bildir bağlantısında). */
  etiket: string;
  iste: (q: { part: 1 | 2 | 3; soru: number; metin: string }) => Promise<IeltsGeriBildirimCevabi>;
  onBand: (b: [number, number]) => void;
  onTamam: () => void;
};

function konusSorulari(k: KonusBaglami["konus"]): KonusSorusu[] {
  return [
    ...k.part1.map((m, i) => ({ part: 1 as const, soru: i, metin: m, sure: 30 })),
    { part: 2 as const, soru: 0, metin: k.part2.konu, sure: PART2_SN },
    ...k.part3.map((m, i) => ({ part: 3 as const, soru: i, metin: m, sure: 45 })),
  ];
}

export function GorevKonus({
  kb,
  geriBildirim,
  aktif,
  onBitti,
}: {
  kb: KonusBaglami;
  geriBildirim: boolean;
  aktif: boolean;
  onBitti: () => void;
}) {
  const sorular = konusSorulari(kb.konus);
  const [i, setI] = useState(0);
  const q = sorular[i]!;
  const sonraki = () => {
    if (i + 1 >= sorular.length) {
      kb.onTamam();
      onBitti();
      return;
    }
    setI(i + 1);
    window.scrollTo(0, 0);
  };
  return (
    <div className="sb-kutu" data-testid="ielts-konus">
      <div className="sb-tur-ust">
        <span>Konuşma · Part {q.part}</span>
        <b>
          {i + 1}/{sorular.length}
        </b>
      </div>
      <KonusCevabi
        key={i}
        kb={kb}
        q={q}
        aktif={aktif}
        geriBildirim={geriBildirim}
        sonAd={i + 1 < sorular.length ? "Sonraki soru →" : "Görevi bitir →"}
        onSonraki={sonraki}
      />
      <p className="sb-kucuk">💡 {kb.konus.ipucu}</p>
    </div>
  );
}

/** Tek konuşma cevabı: (Part 2'de 1 dk hazırlık) → süreli konuşma; tanıma yoksa yazılı. Ses gönderilmez. */
function KonusCevabi({
  kb,
  q,
  aktif,
  geriBildirim,
  sonAd,
  onSonraki,
}: {
  kb: KonusBaglami;
  q: KonusSorusu;
  aktif: boolean;
  geriBildirim: boolean;
  sonAd: string;
  onSonraki: () => void;
}) {
  const part2 = q.part === 2;
  const [asama, setAsama] = useState<"hazir" | "hazirlik" | "kayit" | "bitti">("hazir");
  const [kalan, setKalan] = useState(part2 ? HAZIRLIK_SN : q.sure);
  const [notlar, setNotlar] = useState("");
  const [metin, setMetin] = useState("");
  const [yazili, setYazili] = useState(() => !tanimaVarMi() || konusmaKullanilamaz());
  const [ekSure, setEkSure] = useState(false);
  const [gecen, setGecen] = useState(0);
  const [cevap, setCevap] = useState<IeltsGeriBildirimCevabi | null>(null);
  const [bekliyor, setBekliyor] = useState(false);
  const [ornek, setOrnek] = useState(false);
  const oturum = useRef(0);
  const kart = kb.konus.part2;
  useEffect(() => {
    if (!aktif) return;
    const o = oturum;
    soyle(q.metin, SES);
    return () => {
      o.current++;
      sesiDurdur();
      setAsama((a) => (a === "kayit" ? "bitti" : a));
    };
  }, [q.metin, aktif]);
  useEffect(() => {
    if (asama !== "hazirlik" && asama !== "kayit") return;
    const t = window.setTimeout(() => {
      if (asama === "kayit") setGecen((g) => g + 1);
      if (kalan > 1) return setKalan(kalan - 1);
      if (asama === "hazirlik") return konusmayaBasla();
      oturum.current++;
      setKalan(0);
      setAsama("bitti");
    }, 1000);
    return () => clearTimeout(t);
  });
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
          oturum.current++;
          setYazili(true);
        },
      );
      if (!basladi) setYazili(true);
    };
    tur();
  };
  function konusmayaBasla(devam = false) {
    sesiDurdur();
    if (!devam) {
      setMetin("");
      setGecen(0);
      setCevap(null);
    }
    setKalan(devam ? PART2_SN - gecen : q.sure);
    setAsama("kayit");
    if (!yazili) dinlemeyeBasla();
  }
  const bitir = () => {
    oturum.current++;
    setAsama("bitti");
  };
  const iste = async () => {
    setBekliyor(true);
    const c = await kb.iste({ part: q.part, soru: q.soru, metin });
    setCevap(c);
    setBekliyor(false);
    if (c.tamam) kb.onBand([c.sonuc.band_alt, c.sonuc.band_ust]);
  };
  const kisa = part2 && asama === "bitti" && gecen < PART2_EN_AZ_SN && !ekSure;
  return (
    <>
      {part2 ? (
        <div className="ie-kart" lang="en" data-testid="ielts-konu-karti">
          <b>{kart.konu}</b>
          <p>You should say:</p>
          <ul className="tf-liste">
            {kart.maddeler.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
          <p>{kart.son}</p>
        </div>
      ) : (
        <p className="sb-soru" lang="en">
          {q.metin}
        </p>
      )}
      <button className="btn ghost tf-kucuk-btn" onClick={() => soyle(q.metin, SES, undefined, YAVAS_HIZ)}>
        🔊 Soruyu dinle
      </button>
      {(asama === "hazirlik" || asama === "kayit") && (
        <p className={`tf-sure${kalan <= 10 ? " az" : ""}`} aria-live="off" data-testid="ielts-sure">
          {asama === "hazirlik" ? "Hazırlık" : "⏱"} {kalan} sn
        </p>
      )}
      {yazili && (
        <p className="sb-kucuk tf-uyari">
          Konuşma tanıma bu cihazda çalışmıyor; cevabını yazarak ver (süre aynı, ses kaydedilmez).
        </p>
      )}
      {asama === "hazir" && (
        <button
          className="btn pink"
          onClick={() => {
            if (part2) {
              setKalan(HAZIRLIK_SN);
              setAsama("hazirlik");
            } else konusmayaBasla();
          }}
          data-testid="ielts-konus-basla"
        >
          {part2 ? "1 dakika hazırlan" : yazili ? "✍️ Başla" : "🎤 Konuşmaya başla"}
        </button>
      )}
      {asama === "hazirlik" && (
        <>
          <textarea
            className="tf-yazi"
            lang="en"
            value={notlar}
            onChange={(e) => setNotlar(e.target.value)}
            rows={4}
            spellCheck={false}
            placeholder="Notların (yalnız bu cihazda, kaydedilmez)"
            aria-label="Notların"
            data-testid="ielts-notlar"
          />
          <button className="btn pink" onClick={() => konusmayaBasla()} data-testid="ielts-hazirim">
            Hazırım, konuşmaya başla
          </button>
        </>
      )}
      {part2 && notlar && asama !== "hazirlik" && (
        <p className="sb-kucuk ie-notlar" lang="en">
          Notların: {notlar}
        </p>
      )}
      {(asama === "kayit" || asama === "bitti") &&
        (yazili ? (
          <textarea
            className="tf-yazi"
            lang="en"
            value={metin}
            onChange={(e) => setMetin(e.target.value)}
            rows={part2 ? 7 : 4}
            autoCapitalize="sentences"
            spellCheck={false}
            aria-label="Cevabın"
            data-testid="ielts-konus-yazi"
          />
        ) : (
          <p className="tf-duyulan" lang="en" data-testid="ielts-duyulan">
            {metin || (asama === "kayit" ? "Dinliyorum…" : "Bir şey duyulmadı.")}
          </p>
        ))}
      {asama === "kayit" && (
        <button className="btn" onClick={bitir} data-testid="ielts-konus-bitir">
          ⏹ Bitir
        </button>
      )}
      {kisa && (
        <div className="ie-vizi-soru" data-testid="ielts-biraz-daha">
          <Image src="/img/kovan/vizi-exam.svg" alt="Vızı" width={56} height={56} unoptimized />
          <p>
            Bir dakikadan az konuştun. Sınavda 1–2 dakika konuşman beklenir: kartın maddelerinden birini biraz daha
            anlat.
          </p>
          <button
            className="btn pink"
            onClick={() => {
              setEkSure(true);
              konusmayaBasla(true);
            }}
          >
            Biraz daha anlat
          </button>
        </div>
      )}
      {asama === "bitti" && (
        <>
          {geriBildirim && kelimeSayisi(metin) >= 5 && !cevap && (
            <button className="btn ghost" onClick={iste} disabled={bekliyor} data-testid="ielts-geri-bildirim-al">
              {bekliyor ? "Geri bildirim hazırlanıyor…" : "Geri bildirim al"}
            </button>
          )}
          {cevap && <GeriBildirimKarti c={cevap} konusma baglam={`${kb.etiket} · Konuşma Part ${q.part}`} />}
          {part2 && kb.konus.model && !ornek && (
            <button className="btn ghost" onClick={() => setOrnek(true)} data-testid="ielts-ornek-konusma-goster">
              Örnek konuşmayı gör
            </button>
          )}
          {ornek && (
            <div className="tf-model" lang="en" data-testid="ielts-ornek-konusma">
              <small>ÖRNEK KONUŞMA</small>
              <p>{kb.konus.model}</p>
            </div>
          )}
          <button className="btn ghost" onClick={() => konusmayaBasla()}>
            Yeniden dene
          </button>
          <button className="btn" onClick={onSonraki} data-testid="ielts-konus-sonraki">
            {sonAd}
          </button>
        </>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ Soru Turu + Sahne Turu */

type TurSorusu = { tip: "harf" | "cumle" | "sec"; flower: number; j: number };

export function IeltsSoruTuru(p: Gezinti & { no: number; onBahce: () => void }) {
  const v = use(ieltsYukle());
  const sahne = v.sahneler[p.no - 1]!;
  const sorular: TurSorusu[] = sahne.soru_turu.flatMap((_, j) =>
    (["harf", "cumle", "sec"] as const).map((tip) => ({ tip, flower: sahne.flowers[j]!.no, j })),
  );
  const [i, setI] = useState(0);
  const [sonuclar, setSonuclar] = useState<boolean[]>([]);
  const [asama, setAsama] = useState<"soru" | "sahne" | "ozet">("soru");
  const [sahneSonuc, setSahneSonuc] = useState(0);
  const bitir = (dogru: boolean) => {
    setSonuclar((s) => [...s, dogru]);
    ieltsSahne(sahne.no, (g) => ({ ...g, s: cevapDizisiYaz(g.s, IELTS_SORU_TURU_UZUNLUK, i, dogru ? "1" : "0") }));
    if (!dogru) ieltsZorluk([fId(sorular[i]!.flower)], "s");
  };
  const devam = () => {
    window.scrollTo(0, 0);
    if (i + 1 >= sorular.length) setAsama("sahne");
    else setI(i + 1);
  };

  if (asama === "ozet")
    return (
      <div className="sb-ekran tf-ekran ie-ekran" data-testid="ielts-sahne-tamam">
        <div className="scard">
          <Image
            className="sb-vizi-tek"
            src="/img/kovan/vizi-cheer.svg"
            alt="Vızı seviniyor"
            width={110}
            height={110}
            unoptimized
          />
          <div className="eyebrow">SAHNE {sahne.no} TAMAMLANDI</div>
          <h2 data-testid="ielts-tur-ozet">
            Soru Turu {sonuclar.filter(Boolean).length}/{sorular.length} · Sahne Turu {sahneSonuc}/
            {sahne.sahne_turu.maddeler.length}
          </h2>
          <p>Okudun, dinledin, yazdın, konuştun. Bu Sahne&apos;nin 3 kalıbı artık seninle. 🌸</p>
          <button className="btn" onClick={p.onBahce} data-testid="ielts-bahceye-don">
            IELTS Bahçesi&apos;ne dön
          </button>
        </div>
      </div>
    );

  if (asama === "sahne")
    return (
      <div className="sb-ekran tf-ekran ie-ekran" data-testid="ielts-sahne-turu">
        <button className="gback" onClick={p.onGeri}>
          ‹ Sahne {sahne.no}
        </button>
        <div className="sb-kutu tf-ozet-kutu">
          Soru Turu: {sonuclar.filter(Boolean).length}/{sorular.length}
        </div>
        <SahneTuru
          sahne={sahne}
          onBitti={(dogrular) => {
            setSahneSonuc(dogrular.filter(Boolean).length);
            ieltsSahne(sahne.no, (g) => {
              const yeni = { ...g, r: dogrular.map((x) => (x ? "1" : "0")).join("") };
              return ieltsTurlarBittiMi(yeni) ? { ...yeni, t: yeni.t ?? bugunNo() } : yeni;
            });
            setAsama("ozet");
            window.scrollTo(0, 0);
          }}
        />
      </div>
    );

  const q = sorular[i]!;
  const veri = sahne.soru_turu[q.j]!;
  return (
    <div className="sb-ekran tf-ekran ie-ekran" data-testid="ielts-soru-turu">
      <button className="gback" onClick={p.onGeri}>
        ‹ Sahne {sahne.no}
      </button>
      <div className="sb-kutu">
        <div className="sb-tur-ust">
          <span>Soru Turu · Flower {q.j + 1}</span>
          <b>
            {i + 1}/{sorular.length}
          </b>
        </div>
        {q.tip === "harf" && <HarfSorusu key={i} veri={veri.harf_tamamla} onSonuc={bitir} onDevam={devam} />}
        {q.tip === "cumle" && <CumleSorusu key={i} veri={veri.cumle_kur} onSonuc={bitir} onDevam={devam} />}
        {q.tip === "sec" && <SecSorusu key={i} veri={veri.cevabi_sec} onSonuc={bitir} onDevam={devam} />}
      </div>
    </div>
  );
}

export function Sonuc({ dogru, onDevam, metin }: { dogru: boolean; onDevam: () => void; metin?: string }) {
  return (
    <div className={`sb-aciklama ${dogru ? "ok" : "no"}`} aria-live="polite">
      <b>{dogru ? "Doğru! 🌸" : "Bu sefer olmadı."}</b>
      {metin && <p lang="en">{metin}</p>}
      <button className="btn" onClick={onDevam} data-testid="ielts-devam-soru">
        Devam →
      </button>
    </div>
  );
}

export function HarfSorusu(p: {
  veri: { metin: string; cevaplar: string[] };
  onSonuc: (d: boolean) => void;
  onDevam: () => void;
}) {
  const [degerler, setDegerler] = useState<string[]>([]);
  const [kontrol, setKontrol] = useState(false);
  const b = bosluklar(p.veri.metin);
  const dogrular = b.map((x, i) => harfDogruMu(x.on, degerler[i] ?? "", p.veri.cevaplar[i]!));
  const parcalar: React.ReactNode[] = [];
  let son = 0;
  b.forEach((x, i) => {
    parcalar.push(p.veri.metin.slice(son, x.bas + x.on.length));
    parcalar.push(
      <input
        key={i}
        className={`tf-harf${kontrol ? (dogrular[i] ? " dogru" : " yanlis") : ""}`}
        value={degerler[i] ?? ""}
        onChange={(e) => setDegerler((d) => Object.assign([...d], { [i]: e.target.value }))}
        maxLength={x.bos + 2}
        size={Math.max(2, x.bos)}
        disabled={kontrol}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-label={`${i + 1}. kutu (${x.bos} harf)`}
        placeholder={"_".repeat(x.bos)}
        data-testid={`ielts-harf-${i}`}
      />,
    );
    if (kontrol && !dogrular[i])
      parcalar.push(
        <small key={`d${i}`} className="tf-harf-dogru">
          ({p.veri.cevaplar[i]})
        </small>,
      );
    son = x.son;
  });
  parcalar.push(p.veri.metin.slice(son));
  const dogru = dogrular.every(Boolean);
  return (
    <>
      <small className="sb-kucuk">Harf Tamamla: eksik harfleri yaz</small>
      <p className="tf-harf-metin" lang="en">
        {parcalar}
      </p>
      {!kontrol ? (
        <button
          className="btn"
          onClick={() => {
            setKontrol(true);
            p.onSonuc(dogru);
          }}
          data-testid="ielts-tur-kontrol"
        >
          Kontrol et
        </button>
      ) : (
        <Sonuc dogru={dogru} onDevam={p.onDevam} />
      )}
    </>
  );
}

export function CumleSorusu(p: {
  veri: { soru?: string; parcalar: string[]; cevap: string };
  onSonuc: (d: boolean) => void;
  onDevam: () => void;
}) {
  const [secilen, setSecilen] = useState<number[]>([]);
  const [kontrol, setKontrol] = useState(false);
  const dogru = cumleDogruMu(
    secilen.map((i) => p.veri.parcalar[i]!),
    p.veri.cevap,
  );
  return (
    <>
      <small className="sb-kucuk">Cümle Kur: parçalara sırayla dokun</small>
      {p.veri.soru && (
        <p className="sb-soru" lang="en">
          {p.veri.soru}
        </p>
      )}
      <div className="tf-cumle" lang="en" data-testid="ielts-cumle">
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
              data-testid={`ielts-parcacik-${i}`}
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
          data-testid="ielts-tur-kontrol"
        >
          Kontrol et
        </button>
      ) : (
        <Sonuc dogru={dogru} onDevam={p.onDevam} metin={dogru ? undefined : p.veri.cevap} />
      )}
    </>
  );
}

const HARFLER = ["A", "B", "C", "D"] as const;

export function SecSorusu(p: {
  veri: { sesli: boolean; soru: string; secenekler: string[]; dogru: string };
  onSonuc: (d: boolean) => void;
  onDevam: () => void;
}) {
  const [ses] = useState(() => p.veri.sesli && sesVarMi(SES));
  const [secim, setSecim] = useState<string | null>(null);
  useEffect(() => {
    if (ses) soyle(p.veri.soru, SES);
    return () => sesiDurdur();
  }, [ses, p.veri.soru]);
  return (
    <>
      <small className="sb-kucuk">Cevabı Seç: {ses ? "duyduğun cümleye" : "cümleye"} en uygun cevap</small>
      {ses ? (
        <div className="tf-sesli">
          <span aria-hidden>🔊</span>
          <button
            className="btn ghost tf-kucuk-btn"
            onClick={() => soyle(p.veri.soru, SES)}
            data-testid="ielts-sec-dinle"
          >
            Tekrar dinle
          </button>
        </div>
      ) : (
        <p className="sb-soru" lang="en" data-testid="ielts-sec-yazili">
          {p.veri.soru}
        </p>
      )}
      {secim && ses && (
        <p className="sb-kucuk" lang="en">
          “{p.veri.soru}”
        </p>
      )}
      <ul className="sb-siklar">
        {HARFLER.slice(0, p.veri.secenekler.length).map((h, i) => {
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

/** Sahne Turu: söyleneni yaz (harf harf, numara, tarih). Tireli harfler tek tek, aralarda durarak okunur. */
function SahneTuru({ sahne, onBitti }: { sahne: IeltsSahne; onBitti: (dogrular: boolean[]) => void }) {
  const maddeler = sahne.sahne_turu.maddeler;
  const [ses] = useState(() => sesVarMi(SES));
  const [degerler, setDegerler] = useState<string[]>(() => maddeler.map(() => ""));
  const [sonuc, setSonuc] = useState<TamamlamaSonucu[] | null>(null);
  const oturum = useRef(0);
  useEffect(
    () => () => {
      oturum.current++;
      sesiDurdur();
    },
    [],
  );
  const oku = (j: number) => {
    const o = ++oturum.current;
    const parcalar = soylenecekParcalar(maddeler[j]!.soylenen);
    const adim = (k: number) => {
      if (o !== oturum.current || k >= parcalar.length) return;
      soyle(parcalar[k]!, SES, () => window.setTimeout(() => adim(k + 1), parcalar.length > 1 ? 250 : 0), 0.9);
    };
    adim(0);
  };
  return (
    <div className="sb-kutu" data-testid="ielts-sahne-turu-kutu">
      <div className="eyebrow">SAHNE TURU · {sahne.sahne_turu.baslik.toLocaleUpperCase("tr")}</div>
      <p className="sb-kucuk">
        {ses ? "Dinle ve duyduğunu yaz." : "Okuma sesi yok: söyleneni oku ve sınavdaki biçimiyle yaz."}
      </p>
      <ol className="ie-sorular">
        {maddeler.map((m, j) => {
          const d = sonuc?.[j];
          return (
            <li key={j} className={d ? (d.durum === "dogru" ? "dogru" : "yanlis") : ""}>
              {ses ? (
                <button className="btn ghost tf-kucuk-btn" onClick={() => oku(j)} data-testid={`ielts-tur-dinle-${j}`}>
                  🔊 {j + 1}. dinle
                </button>
              ) : (
                <p lang="en">{m.soylenen}</p>
              )}
              <input
                className="ie-bosluk genis"
                lang="en"
                value={degerler[j]}
                onChange={(e) => setDegerler((x) => Object.assign([...x], { [j]: e.target.value }))}
                disabled={!!sonuc}
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                aria-label={`${j + 1}. cevap`}
                data-testid={`ielts-tur-yazi-${j}`}
              />
              {d && d.durum !== "dogru" && (
                <small className={d.durum === "neredeyse" ? "ie-neredeyse" : ""}>
                  {d.durum === "neredeyse" ? "Neredeyse doğru: " : "Doğrusu: "}
                  <span lang="en">{m.cevap}</span>
                  {ses && (
                    <>
                      {" "}
                      (<span lang="en">{m.soylenen}</span>)
                    </>
                  )}
                </small>
              )}
            </li>
          );
        })}
      </ol>
      {!sonuc ? (
        <button
          className="btn"
          disabled={degerler.some((x) => !x.trim())}
          onClick={() => {
            const r = maddeler.map((m, j) => sahneTuruDenetle(m.cevap, degerler[j]!));
            setSonuc(r);
            const ids = r.flatMap((x, j) => (x.durum === "neredeyse" ? [ieltsCevapId(sahne.no, "t", j)] : []));
            if (ids.length) ieltsZorluk(ids, "y");
          }}
          data-testid="ielts-sahne-turu-kontrol"
        >
          Kontrol et
        </button>
      ) : (
        <>
          <p className="sb-kucuk" data-testid="ielts-sahne-turu-sonuc">
            {sonuc.filter((x) => x.durum === "dogru").length}/{maddeler.length} doğru
          </p>
          <button
            className="btn"
            onClick={() => onBitti(sonuc.map((x) => x.durum === "dogru"))}
            data-testid="ielts-sahne-turu-bitir"
          >
            Sahne&apos;yi tamamla →
          </button>
        </>
      )}
    </div>
  );
}

/** Oku / Dinle'de verilen cevap sayısı (özet için). */
export const ieltsCevapSayisi = (s: IeltsIlerlemesi) =>
  Object.values(s.g ?? {}).reduce((t, g) => t + cevaplanan(g.o) + cevaplanan(g.l), 0);

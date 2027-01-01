"use client";

import Image from "next/image";
import { use, useEffect, useMemo, useRef, useState } from "react";
import type { Kayit } from "@/lib/uygulama/kayit";
import type { PaketIskeleti, Seviye } from "@/lib/icerik/sema";
import { cicekAnahtari } from "@/lib/ogrenme/cicekPuani";
import { gunNo } from "@/lib/ogrenme/gunluk";
import { ozellikAcik } from "@/lib/ayar/ozellikler";
import { kelimeSayisi } from "@/lib/sinav/toefl";
import { cevapDizisiYaz } from "@/lib/sinav/toeflIlerleme";
import { IELTS_SEVIYESI, kalipCekirdegi } from "@/lib/sinav/ielts";
import {
  AKADEMIK_DINLE_SORU,
  AKADEMIK_OKU_SORU,
  AKADEMIK_SORU_TURU_UZUNLUK,
  akademikDenetle,
  akademikSeviyesi,
  akademikYukle,
  dosyaTuruSecenekleri,
  grafikteOlmayanSayilar,
  gruptakiSorular,
  soruSecenekleri,
  task1deKullanilmaz,
  yaziliMi,
  yazEtiketi,
  type AkademikDegerlendirme,
  type AkademikDosya,
  type AkademikGrup,
  type AkademikSoruTipi,
  type AkademikVerisi,
} from "@/lib/sinav/ieltsAcademic";
import {
  adimAcikMi,
  dogruSay,
  dosyaAdimlari,
  IELTS_ADIM_ADI,
  IELTS_ADIMLARI,
  ieltsFlowerBittiMi,
  ieltsTurlarBittiMi,
  siradakiAdim,
  type IeltsAdimi,
  type IeltsIlerlemesi,
  type IeltsTemel,
} from "@/lib/sinav/ieltsIlerleme";
import { IELTS_PROGRAM_SAYISI } from "@/lib/sinav/ielts";
import { SinavOyunu } from "./Oyun";
import { akademikCevapId, akademikFlowerId, akademikTurId } from "@/lib/sinav/ieltsAcademicDefter";
import { akademikCicekSonucu, akademikDogru, akademikDosya, akademikGuncelle, akademikZorluk } from "./depo";
import { konusmaKullanilamaz, sesiDurdur, sesVarMi, sesYokMesaji, soyle } from "./ses";
import { akademikGeriBildirimIste, type IeltsGeriBildirimCevabi } from "./toeflGeriBildirim";
import {
  AdimSeridi,
  bandMetni,
  CumleSorusu,
  GeriBildirimKarti,
  GorevKonus,
  HarfSorusu,
  SecSorusu,
  SES,
  TekDinleme,
  Vurgulu,
} from "./IeltsBahcesi";
import { IeltsGrafik } from "./IeltsGrafik";

/*
 * IELTS Bahçesi · Academic: GT'nin yanında ikinci sekme (bayrak `ieltsAcademic`). Dosya merkezli: Oku (makale,
 * gruplu 7 soru) → 3 Flower → Dinle (Bölüm 3/4) → Görev (Task 1 grafik ya da Task 2 deneme + Konuş) → Soru Turu
 * + Dosya Turu. İlerleme `sinav.ielts.academic`'te; GT, YDS, TOEFL, XP, seri, lig ve Kelime Bahçem değişmez.
 * GT'nin Flower'ı, dinleme oynatıcısı, konuşma ekranı, soru turu bileşenleri ve cevap kontrolü ortaktır.
 */

const akademisi = (k: Kayit): IeltsTemel => k.sinav?.ielts?.academic ?? {};
const bugunNo = () => gunNo(new Date());
const fId = akademikFlowerId;
const cevapId = (dosya: number, alan: "o" | "l", i: number) => akademikCevapId(dosya, alan, i + 1);
const soruSayisi = { oku: AKADEMIK_OKU_SORU, dinle: AKADEMIK_DINLE_SORU };

type Gezinti = { onGeri: () => void };

/** Dosya'nın 5 adımının durumu. */
const adimlari = (a: IeltsTemel, d: AkademikDosya) => dosyaAdimlari(a, d, soruSayisi);

/* ------------------------------------------------------------------ Tür sorusu ve sekmeler */

/** IELTS'e ilk girişte (ya da Academic yayınından sonraki ilk girişte) Vızı hangi IELTS'e hazırlanıldığını sorar. */
export function IeltsTurSorusu({ onSec }: { onSec: (tur: "gt" | "academic", emin: boolean) => void }) {
  return (
    <div className="sb-kutu ie-ilk" data-testid="ielts-tur-sorusu">
      <div className="ie-vizi-soru">
        <Image src="/img/kovan/vizi-exam.svg" alt="Vızı" width={72} height={72} unoptimized />
        <p>
          <b>Hangi IELTS&apos;e hazırlanıyorsun?</b> Seçimini hatırlarım; istediğin zaman üstteki sekmeden
          değiştirebilirsin.
        </p>
      </div>
      <button className="ia-tur-kart" onClick={() => onSec("academic", true)} data-testid="ielts-tur-academic">
        <b>Academic</b>
        <small>Üniversite ve akademik başvurular: makale, grafik yorumu, deneme</small>
      </button>
      <button className="ia-tur-kart" onClick={() => onSec("gt", true)} data-testid="ielts-tur-gt">
        <b>General Training</b>
        <small>Göç ve iş: günlük metinler, mektup, deneme</small>
      </button>
      <button className="btn ghost" onClick={() => onSec("gt", false)} data-testid="ielts-tur-emin-degil">
        Emin değilim
      </button>
    </div>
  );
}

export function IeltsTurSekmeleri({ tur, onSec }: { tur: "gt" | "academic"; onSec: (t: "gt" | "academic") => void }) {
  return (
    <div className="segm ia-sekmeler" role="tablist" aria-label="IELTS türü">
      <button
        role="tab"
        className={tur === "gt" ? "on" : ""}
        aria-selected={tur === "gt"}
        onClick={() => onSec("gt")}
        data-testid="ielts-sekme-gt"
      >
        General Training
      </button>
      <button
        role="tab"
        className={tur === "academic" ? "on" : ""}
        aria-selected={tur === "academic"}
        onClick={() => onSec("academic")}
        data-testid="ielts-sekme-academic"
      >
        Academic
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ Ana ekran (Academic sekmesi) */

export function AkademikAna(p: { kayit: Kayit; onDosya: (no: number) => void; bandKarti: React.ReactNode }) {
  const v = use(akademikYukle());
  const a = akademisi(p.kayit);
  const sira = v.dosyalar.find((d) => !a.g?.[d.no]?.t) ?? null;
  const durum = sira ? adimlari(a, sira) : null;
  const tamam = v.dosyalar.filter((d) => a.g?.[d.no]?.t).length;
  const kalan = IELTS_PROGRAM_SAYISI - v.dosyalar.length;
  const temalar = [...new Set(v.dosyalar.map((d) => d.tema))];
  return (
    <div data-testid="ielts-academic">
      <p className="sb-kucuk tf-not">
        {tamam}/{v.dosyalar.length} Dosya tamamlandı. Ayrı ilerleme: seviyen, serin ve XP değişmez.
      </p>
      {p.bandKarti}
      {sira && durum ? (
        <div className="sb-kutu" data-testid="ielts-academic-siradaki">
          <h3>Sıradaki Dosya</h3>
          <p className="sb-flower-ad">
            <b>Dosya {sira.no}</b> · <span lang="en">{sira.baslik}</span>
          </p>
          <p className="sb-kucuk">
            {sira.tema} · {sira.seviye} · <span className="ia-etiket">{yazEtiketi(sira)}</span>
          </p>
          <AdimSeridi durum={durum} />
          <button className="btn" onClick={() => p.onDosya(sira.no)} data-testid="ielts-academic-devam">
            {siradakiAdim(durum) === "oku" && !a.g?.[sira.no] ? "Başla" : "Devam et"}
          </button>
        </div>
      ) : (
        <div className="sb-kutu">
          <p>İlk 10 Dosya&apos;nın hepsi bitti. Yenileri yolda; istediğin Dosya&apos;yı tekrar çalışabilirsin. 🌻</p>
        </div>
      )}
      {temalar.map((t) => (
        <div className="sb-kutu" key={t}>
          <h3>{t}</h3>
          <ol className="sb-liste">
            {v.dosyalar
              .filter((d) => d.tema === t)
              .map((d) => {
                const st = adimlari(a, d);
                const bitti = !!a.g?.[d.no]?.t;
                const yarim = !bitti && Object.values(st).some(Boolean);
                return (
                  <li key={d.no}>
                    <button className="sb-satir" onClick={() => p.onDosya(d.no)} data-testid={`ielts-dosya-${d.no}`}>
                      <span className={`sb-durum${bitti ? " tamam" : yarim ? " yarim" : ""}`} aria-hidden>
                        {bitti ? "✓" : d.no}
                      </span>
                      <span className="sb-satir-ic">
                        <b lang="en">{d.baslik}</b>
                        <small>
                          {d.konu} · {yazEtiketi(d)}
                        </small>
                      </span>
                    </button>
                  </li>
                );
              })}
          </ol>
        </div>
      ))}
      {kalan > 0 && <p className="sb-kucuk tf-yakinda">{kalan} Dosya daha yakında</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ Dosya ekranı */

export function AkademikDosyaEkrani(
  p: Gezinti & { kayit: Kayit; no: number; onAdim: (a: IeltsAdimi) => void; onFlower: (no: number) => void },
) {
  const v = use(akademikYukle());
  const d = v.dosyalar[p.no - 1]!;
  const a = akademisi(p.kayit);
  const durum = adimlari(a, d);
  const sira = siradakiAdim(durum);
  const g = a.g?.[p.no] ?? {};
  const alt: Record<IeltsAdimi, string> = {
    oku: `Makale · ${AKADEMIK_OKU_SORU} soru${g.o ? ` · ${dogruSay(g.o)} doğru` : ""}`,
    flower: `${d.flowers.filter((f) => a.b?.[f.no] !== undefined).length}/3 Flower · Okuma, Yazma, Konuşma`,
    dinle: `Bölüm ${d.dinle.bolum} · ${AKADEMIK_DINLE_SORU} soru${g.l ? ` · ${dogruSay(g.l)} doğru` : ""}`,
    gorev: `Yaz (${yazEtiketi(d)}) ve Konuş (Part 1–3)`,
    tur: `9 soru + ${d.dosya_turu.ad}${g.t ? " · tamam" : ""}`,
  };
  return (
    <div className="sb-ekran tf-ekran ie-ekran" data-testid="ielts-dosya">
      <button className="gback" onClick={p.onGeri}>
        ‹ IELTS Academic
      </button>
      <div className="scard sb-ust">
        <div className="eyebrow">
          DOSYA {d.no} · {d.tema.toLocaleUpperCase("tr")}
        </div>
        <h2 lang="en">{d.baslik}</h2>
        <p className="sb-kucuk">
          {d.konu} · {d.seviye}
        </p>
      </div>
      <ol className="tf-parca-adimlari">
        {IELTS_ADIMLARI.map((x, i) => {
          const acik = adimAcikMi(durum, x);
          return (
            <li key={x} className={durum[x] ? "tamam" : x === sira ? "aktif" : acik ? "" : "kilitli"}>
              <div className="tf-adim-ust">
                <span className="sb-durum" aria-hidden>
                  {durum[x] ? "✓" : i + 1}
                </span>
                <span className="sb-satir-ic">
                  <b>{IELTS_ADIM_ADI[x]}</b>
                  <small>{alt[x]}</small>
                </span>
                {x !== "flower" && (
                  <button
                    className={x === sira ? "btn tf-adim-btn" : "btn ghost tf-adim-btn"}
                    disabled={!acik}
                    onClick={() => p.onAdim(x)}
                    data-testid={`ielts-adim-${x}`}
                  >
                    {durum[x] ? "Tekrar" : acik ? "Başla" : "🔒"}
                  </button>
                )}
              </div>
              {x === "flower" && (
                <ul className="tf-flowerlar">
                  {d.flowers.map((f) => {
                    const bitti = a.b?.[f.no] !== undefined;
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

/* ------------------------------------------------------------------ Gruplu soru formu (Oku / Dinle) */

const TFNG_IPUCU = "pl-ielts-tfng";
const TFNG_SINIR = 3;
const TUR_IPUCU = "pl-ielts-ac-ipucu";
const IPUCLARI: Partial<Record<AkademikSoruTipi, string>> = {
  baslik: "Listede her zaman fazladan başlık var. Önce paragrafın ilk ve son cümlesine bak.",
  yng: "Burada yazarın görüşü soruluyor. Not Given: yazar bu konuda bir şey söylemiyor.",
  eslestirme_bilgi: "Bir paragraf birden çok kez kullanılabilir; bazı paragraflar hiç kullanılmaz.",
  ozet: "Kelimeyi metinden aynen al; tekil, çoğul ve yazım önemli.",
  sema: "Kelimeyi metinden aynen al; tekil, çoğul ve yazım önemli.",
};
const TFNG_METNI = "False, metnin tersini söyler. Not Given, metinde hiç yoktur.";

const yerelSayi = (k: string) => {
  try {
    return Number(localStorage.getItem(k) ?? 0) || 0;
  } catch {
    return 0;
  }
};
const gorulenIpuclari = (): string[] => {
  try {
    const x = JSON.parse(localStorage.getItem(TUR_IPUCU) ?? "[]") as unknown;
    return Array.isArray(x) ? x.filter((y): y is string => typeof y === "string") : [];
  } catch {
    return [];
  }
};

function GrupluSoruFormu({
  gruplar,
  alan,
  dosya,
  onKontrol,
}: {
  gruplar: AkademikGrup[];
  alan: "o" | "l";
  dosya: AkademikDosya;
  onKontrol: (dogru: number) => void;
}) {
  const liste = useMemo(() => gruptakiSorular(gruplar), [gruplar]);
  const [cevaplar, setCevaplar] = useState<string[]>(() => liste.map(() => ""));
  const [sonuc, setSonuc] = useState<AkademikDegerlendirme[] | null>(null);
  const [tfng, setTfng] = useState(false);
  // İlk kez karşılaşılan türde Vızı'nın tek satırlık ipucu (tür başına bir kez, cihazda).
  const [ipuclari] = useState<Set<AkademikSoruTipi>>(() => {
    const gorulen = gorulenIpuclari();
    const yeni = gruplar.map((g) => g.tip).filter((t) => IPUCLARI[t] && !gorulen.includes(t));
    try {
      if (yeni.length) localStorage.setItem(TUR_IPUCU, JSON.stringify([...new Set([...gorulen, ...yeni])]));
    } catch {}
    return new Set(yeni);
  });
  const tamam = cevaplar.every((c) => c.trim());
  const kontrol = () => {
    const d = liste.map(({ g, q }, i) => akademikDenetle(g, q, cevaplar[i]!));
    setSonuc(d);
    akademikDosya(dosya.no, (x) => {
      let dizi = x[alan];
      d.forEach((y, i) => {
        if ((dizi ?? "")[i] === "1" || (dizi ?? "")[i] === "0") return;
        dizi = cevapDizisiYaz(dizi, liste.length, i, y.dogru ? "1" : "0");
      });
      return { ...x, [alan]: dizi };
    });
    for (const k of ["y", "k"] as const) {
      const durum = k === "y" ? "neredeyse" : "sinir";
      const ids = d.flatMap((x, i) => (x.tamamlama?.durum === durum ? [cevapId(dosya.no, alan, i)] : []));
      if (ids.length) akademikZorluk(ids, k);
    }
    const n = yerelSayi(TFNG_IPUCU);
    if (liste.some(({ g }, i) => g.tip === "tfng" && !d[i]!.dogru) && n < TFNG_SINIR) {
      setTfng(true);
      try {
        localStorage.setItem(TFNG_IPUCU, String(n + 1));
      } catch {}
    }
    onKontrol(d.filter((x) => x.dogru).length);
  };
  const ata = (i: number, x: string) => setCevaplar((c) => Object.assign([...c], { [i]: x }));
  const baslar = gruplar.map((_, gi) => gruplar.slice(0, gi).reduce((t, g) => t + g.sorular.length, 0));
  return (
    <div className="sb-kutu" data-testid={alan === "o" ? "ielts-oku-sorular" : "ielts-dinle-sorular"}>
      {gruplar.map((g, gi) => {
        const bas = baslar[gi]!;
        const bitti = !!sonuc;
        return (
          <section key={gi} className="ia-grup" data-testid={`ielts-grup-${g.tip}`}>
            <small className="ie-tur-etiketi">{g.tur_etiketi}</small>
            <p className="sb-kucuk ie-talimat" lang="en">
              {g.talimat}
            </p>
            {ipuclari.has(g.tip) && (
              <p className="ia-ipucu" data-testid={`ielts-ipucu-${g.tip}`}>
                <Image src="/img/kovan/vizi-exam.svg" alt="" width={28} height={28} unoptimized /> {IPUCLARI[g.tip]}
              </p>
            )}
            <GrupGovdesi g={g} bas={bas} cevaplar={cevaplar} sonuc={sonuc} onDegis={ata} />
            {bitti && g.ogretmen_notu && (
              <div className="ie-tuzak" data-testid="ielts-tuzaklar">
                <h4>Tuzaklar</h4>
                <p>{g.ogretmen_notu}</p>
              </div>
            )}
          </section>
        );
      })}
      {!sonuc && (
        <button className="btn" disabled={!tamam} onClick={kontrol} data-testid="ielts-kontrol">
          {tamam ? "Cevapları kontrol et" : "Önce bütün soruları cevapla"}
        </button>
      )}
      {tfng && (
        <div className="ie-vizi-soru" data-testid="ielts-tfng-ipucu">
          <Image src="/img/kovan/vizi-exam.svg" alt="Vızı" width={56} height={56} unoptimized />
          <p>{TFNG_METNI}</p>
        </div>
      )}
    </div>
  );
}

const sinirMetni = (g: AkademikGrup) =>
  g.kelime_siniri ? `en fazla ${g.kelime_siniri.kelime} kelime${g.kelime_siniri.sayi ? " ve/veya bir sayı" : ""}` : "";

function Bosluk({
  g,
  deger,
  kilitli,
  onDegis,
  etiket,
}: {
  g: AkademikGrup;
  deger: string;
  kilitli: boolean;
  onDegis: (x: string) => void;
  etiket: string;
}) {
  return (
    <input
      className="ie-bosluk"
      lang="en"
      value={deger}
      onChange={(e) => onDegis(e.target.value)}
      disabled={kilitli}
      autoCapitalize="off"
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      aria-label={`${etiket}: ${sinirMetni(g)}`}
      data-testid="ielts-bosluk"
    />
  );
}

function GeriBildirim({ d, dogru, aciklama }: { d: AkademikDegerlendirme; dogru: string; aciklama?: string }) {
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
          Doğrusu: <span lang="en">{dogru}</span>
        </b>
      )}
      {!d.dogru && aciklama && <p>{aciklama}</p>}
    </div>
  );
}

/** Bir grubun soruları, türüne göre (özet/şema metni yerinde boşluklarla, eşleştirmelerde harf düğmeleri). */
function GrupGovdesi({
  g,
  bas,
  cevaplar,
  sonuc,
  onDegis,
}: {
  g: AkademikGrup;
  bas: number;
  cevaplar: string[];
  sonuc: AkademikDegerlendirme[] | null;
  onDegis: (i: number, x: string) => void;
}) {
  const kilitli = !!sonuc;
  // Özet ve şema: grup metnindeki "(6) ______" boşlukları yerinde metin kutusu olur.
  if ((g.tip === "ozet" || g.tip === "sema") && g.metin) {
    const konum = (etiket: string) => g.sorular.findIndex((q) => q.soru === etiket);
    const kutu = (etiket: string, k: number) => {
      const j = konum(etiket);
      if (j < 0) return <span key={k}>{etiket} ______</span>;
      const i = bas + j;
      return (
        <span key={k} className={`ia-yerinde${sonuc ? (sonuc[i]!.dogru ? " dogru" : " yanlis") : ""}`}>
          <b>{etiket}</b>
          <Bosluk g={g} deger={cevaplar[i]!} kilitli={kilitli} onDegis={(x) => onDegis(i, x)} etiket={etiket} />
        </span>
      );
    };
    const parcala = (m: string) =>
      m.split(/(\(\d+\)\s*_{3,})/).map((p, k) => {
        const e = p.match(/^(\(\d+\))\s*_{3,}$/);
        return e ? kutu(e[1]!, k) : <span key={k}>{p}</span>;
      });
    return (
      <>
        <small className="ie-sinir">({sinirMetni(g)})</small>
        {g.tip === "sema" ? (
          <ol className="ia-sema" lang="en">
            {g.metin.split(/\s*→\s*/).map((adim, k) => (
              <li key={k}>{parcala(adim)}</li>
            ))}
          </ol>
        ) : (
          <p className="ia-ozet" lang="en">
            {parcala(g.metin)}
          </p>
        )}
        {sonuc && (
          <ul className="ia-ozet-sonuc">
            {g.sorular.map((q, j) => (
              <li key={q.no}>
                <b>{q.soru}</b> <GeriBildirim d={sonuc[bas + j]!} dogru={q.dogru} aciklama={q.aciklama} />
              </li>
            ))}
          </ul>
        )}
      </>
    );
  }
  const yazili = yaziliMi(g.tip);
  const ortak = !yazili && (g.tip === "baslik" || g.tip === "eslestirme_ozellik" || g.tip === "cumle_sonu");
  // Cümle sonları: her son en fazla bir kez (başka soruda seçilen son kilitli).
  const kullanilan = (i: number) =>
    g.tip === "cumle_sonu"
      ? new Set(g.sorular.map((_, j) => (bas + j !== i ? cevaplar[bas + j] : "")).filter(Boolean))
      : new Set<string>();
  return (
    <>
      {ortak && g.secenekler && (
        <ul className="ia-liste" lang="en" data-testid="ielts-grup-listesi">
          {g.ornek && <li className="ia-ornek">{g.ornek}</li>}
          {g.secenekler.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      )}
      {yazili && <small className="ie-sinir">({sinirMetni(g)})</small>}
      <ol className="ie-sorular" start={g.sorular[0]?.no}>
        {g.sorular.map((q, j) => {
          const i = bas + j;
          const d = sonuc?.[i];
          const secenekler = soruSecenekleri(g, q);
          const dolu = kullanilan(i);
          return (
            <li key={q.no} className={d ? (d.dogru ? "dogru" : "yanlis") : ""} data-testid={`ielts-soru-${i}`}>
              {yazili ? (
                g.tip === "tamamlama" && /_{3,}/.test(q.soru) ? (
                  <p className="sb-soru ie-tamamlama" lang="en">
                    {q.soru.split(/_{3,}/)[0]}
                    <Bosluk
                      g={g}
                      deger={cevaplar[i]!}
                      kilitli={kilitli}
                      onDegis={(x) => onDegis(i, x)}
                      etiket={`${q.no}. boşluk`}
                    />
                    {q.soru.split(/_{3,}/).slice(1).join("______")}
                  </p>
                ) : (
                  <>
                    <p className="sb-soru" lang="en">
                      {q.soru}
                    </p>
                    <Bosluk
                      g={g}
                      deger={cevaplar[i]!}
                      kilitli={kilitli}
                      onDegis={(x) => onDegis(i, x)}
                      etiket={`${q.no}. cevap`}
                    />
                  </>
                )
              ) : (
                <>
                  <p className="sb-soru" lang="en">
                    {g.tip === "baslik" ? `${q.soru}: which heading?` : q.soru}
                  </p>
                  <div
                    className={`ie-secenekler${ortak || g.tip === "eslestirme_bilgi" || g.tip === "eslestirme" || g.tip === "tfng" || g.tip === "yng" ? " yan" : ""}`}
                  >
                    {secenekler.map((s) => {
                      const durum = !d
                        ? ""
                        : s.deger === q.dogru
                          ? " dogru"
                          : s.deger === cevaplar[i]
                            ? " yanlis"
                            : " soluk";
                      return (
                        <button
                          key={s.deger}
                          className={`sb-sik${durum}${cevaplar[i] === s.deger && !d ? " secili" : ""}`}
                          aria-pressed={cevaplar[i] === s.deger}
                          disabled={kilitli || dolu.has(s.deger)}
                          onClick={() => onDegis(i, s.deger)}
                          data-sik={s.deger}
                        >
                          <span lang="en">{ortak ? s.deger : s.etiket}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
              {d && <GeriBildirim d={d} dogru={q.dogru} aciklama={q.aciklama} />}
            </li>
          );
        })}
      </ol>
    </>
  );
}

/* ------------------------------------------------------------------ Oku */

export function AkademikOku(p: Gezinti & { no: number; onDosya: () => void }) {
  const v = use(akademikYukle());
  const d = v.dosyalar[p.no - 1]!;
  const [dogru, setDogru] = useState<number | null>(null);
  const [panel, setPanel] = useState(true);
  const kaliplar = d.flowers.map((f) => kalipCekirdegi(f.kalip));
  const vurgu = dogru !== null ? kaliplar : undefined;
  // Başlık eşleştirmede sorulan paragrafların harfi metinde vurgulanır.
  const sorulan = new Set(
    d.oku.soru_gruplari
      .filter((g) => g.tip === "baslik")
      .flatMap((g) => g.sorular.map((q) => q.soru.match(/Paragraph ([A-H])/)?.[1]).filter(Boolean)),
  );
  return (
    <div className="sb-ekran tf-ekran ie-ekran ia-oku" data-testid="ielts-oku">
      <button className="gback" onClick={p.onGeri}>
        ‹ Dosya {d.no}
      </button>
      <div className="ie-vizi-soru">
        <Image src="/img/kovan/vizi-exam.svg" alt="Vızı" width={56} height={56} unoptimized />
        <p>{d.oku.vizi}</p>
      </div>
      <div className="ia-oku-duzen">
        <div className="sb-kutu ia-makale">
          <div className="eyebrow">OKU · AKADEMİK METİN</div>
          <h3 lang="en">{d.oku.baslik}</h3>
          <div className="tf-metin" lang="en" data-testid="ielts-metin">
            {d.oku.paragraflar.map((x) => (
              <p key={x.harf} className={`ia-paragraf${sorulan.has(x.harf) ? " sorulan" : ""}`}>
                <b className="ia-harf">{x.harf}</b>
                <span>
                  <Vurgulu metin={x.metin} vurgu={vurgu} />
                </span>
              </p>
            ))}
          </div>
          <p className="sb-kucuk">{d.oku.kelime_sayisi} kelime</p>
        </div>
        <div className="ia-soru-panel">
          <button
            className="btn ghost ia-panel-dugme"
            aria-expanded={panel}
            onClick={() => setPanel((x) => !x)}
            data-testid="ielts-soru-paneli"
          >
            Sorular · {AKADEMIK_OKU_SORU} {panel ? "▾" : "▸"}
          </button>
          <div className={panel ? "" : "ia-kapali"}>
            <GrupluSoruFormu gruplar={d.oku.soru_gruplari} alan="o" dosya={d} onKontrol={setDogru} />
          </div>
        </div>
      </div>
      {dogru !== null && (
        <div className="sb-kutu" data-testid="ielts-oku-sonuc">
          <div className="eyebrow">OKUMA BİTTİ</div>
          <h2>
            {dogru}/{AKADEMIK_OKU_SORU}
          </h2>
          <p className="sb-kucuk">
            Bu Dosyanın kalıpları (metinde geçenler işaretli):{" "}
            <span lang="en">{d.flowers.map((f) => f.kalip).join(" · ")}</span>
          </p>
          <button className="btn" onClick={p.onDosya} data-testid="ielts-sahneye-don">
            Flower&apos;lara geç →
          </button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Flower */

const seviyeOnbellegi = new WeakMap<AkademikVerisi, { seviye: Seviye; paket: PaketIskeleti }>();
function akademikDersi(v: AkademikVerisi) {
  let x = seviyeOnbellegi.get(v);
  if (!x) {
    const seviye = akademikSeviyesi(v);
    x = { seviye, paket: { kaynakDil: "tr", hedefDil: "en", seviyeler: [seviye] } };
    seviyeOnbellegi.set(v, x);
  }
  return x;
}

/** Academic Flower'ı: GT'deki IELTS Flower'ıyla aynı (Öğren + Okuma, Yazma, Konuşma; her beceride 4 doğru). */
export function AkademikFlower(p: { kayit: Kayit; no: number; onTekrar: () => void; onGeri: () => void }) {
  const v = use(akademikYukle());
  const { seviye, paket } = akademikDersi(v);
  const kalip = seviye.kaliplar[p.no - 1]!;
  const dosyaNo = Math.ceil(p.no / 3);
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
        etiket: `IELTS Academic • Dosya ${dosyaNo} • Flower ${((p.no - 1) % 3) + 1} / 3`,
        ilerleme: akademisi(p.kayit),
        flowerNo: p.no,
        onTurBitti: () => {
          let bitti = false;
          akademikGuncelle((s) => {
            bitti = ieltsFlowerBittiMi(s.p, anahtar, n, konusmaKullanilamaz());
            return bitti && s.b?.[p.no] === undefined ? { ...s, b: { ...s.b, [p.no]: bugunNo() } } : s;
          });
          return bitti;
        },
        onOkuZor: () => akademikZorluk([fId(p.no)], "o"),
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
          kaydet: { dogru: akademikDogru, sonuc: akademikCicekSonucu },
          onOgrenBitti: yok,
          bittiMi: (konusmaYok) => ieltsFlowerBittiMi(akademisi(p.kayit).p, anahtar, n, konusmaYok),
          sirali: true,
          geriAdi: `Dosya ${dosyaNo}'a dön`,
          metin: {
            tamam: "kalıbını Okuma, Yazma ve Konuşma ile çalıştın. Dosya'da sıradaki adıma geçebilirsin.",
            eksik:
              "Flower'ın bitmesi için Okuma, Yazma ve Konuşma'nın her birinde 4 doğru cümle yeter. Beceriler sırayla açılır: 4 doğru cevap sıradakini açar.",
          },
        },
      }}
    />
  );
}

/* ------------------------------------------------------------------ Dinle */

const ON_IZLEME_SN = 30;

export function AkademikDinle(p: Gezinti & { no: number; onDosya: () => void }) {
  const v = use(akademikYukle());
  const d = v.dosyalar[p.no - 1]!;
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
  const tekrar = () => {
    const adim = (k: number) => {
      if (k >= d.dinle.metin.length) return;
      const x = d.dinle.metin[k]!;
      soyle(x.satir, SES, () => adim(k + 1), 1, Math.max(0, d.dinle.konusmacilar.indexOf(x.konusmaci)));
    };
    adim(0);
  };
  return (
    <div className="sb-ekran tf-ekran ie-ekran" data-testid="ielts-dinle">
      <button className="gback" onClick={p.onGeri}>
        ‹ Dosya {d.no}
      </button>
      <div className="sb-kutu">
        <div className="eyebrow">
          DİNLE · BÖLÜM {d.dinle.bolum} · {d.dinle.bolum === 3 ? "SEMİNER" : "DERS"}
        </div>
        <p>{d.dinle.aciklama}</p>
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
        {asama !== "onizleme" && ses && dogru === null && <TekDinleme dinle={d.dinle} onBitti={() => undefined} />}
        {metin && (
          <div className="tf-metin" lang="en" data-testid="ielts-dinle-metni">
            {d.dinle.metin.map((x, i) => (
              <p key={i}>
                <b className="tf-kim">{x.konusmaci}: </b>
                {x.satir}
              </p>
            ))}
          </div>
        )}
      </div>
      <GrupluSoruFormu
        gruplar={d.dinle.soru_gruplari}
        alan="l"
        dosya={d}
        onKontrol={(x) => {
          sesiDurdur();
          setDogru(x);
          setAsama("sonuc");
        }}
      />
      {dogru !== null && (
        <div className="sb-kutu" data-testid="ielts-dinle-sonuc">
          <div className="eyebrow">DİNLEME BİTTİ</div>
          <h2>
            {dogru}/{AKADEMIK_DINLE_SORU}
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
          {d.dinle.ogretmen_notu && (
            <div className="ie-tuzak" data-testid="ielts-tuzaklar">
              <h4>Tuzaklar</h4>
              <p>{d.dinle.ogretmen_notu}</p>
            </div>
          )}
          <button className="btn" onClick={p.onDosya} data-testid="ielts-sahneye-don">
            Dosya&apos;ya dön →
          </button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Görev */

export function AkademikGorev(p: Gezinti & { kayit: Kayit; no: number; girisli: boolean; onDosya: () => void }) {
  const v = use(akademikYukle());
  const d = v.dosyalar[p.no - 1]!;
  const g = akademisi(p.kayit).g?.[p.no] ?? {};
  const [sekme, setSekme] = useState<"yaz" | "konus">(g.y && !g.k ? "konus" : "yaz");
  const geriBildirim = ozellikAcik("ieltsGeriBildirim") && p.girisli;
  return (
    <div className="sb-ekran tf-ekran ie-ekran" data-testid="ielts-gorev">
      <button className="gback" onClick={p.onGeri}>
        ‹ Dosya {d.no}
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
        <AkademikYaz v={v} d={d} geriBildirim={geriBildirim} girisli={p.girisli} onBitti={() => setSekme("konus")} />
      </div>
      <div hidden={sekme !== "konus"}>
        <GorevKonus
          kb={{
            konus: d.gorev.konus,
            etiket: `Academic Dosya ${d.no}`,
            iste: (q) => akademikGeriBildirimIste({ dosya: d.no, gorev: "konus", ...q }),
            onBand: (b) => akademikDosya(d.no, (x) => ({ ...x, v: b })),
            onTamam: () => akademikDosya(d.no, (x) => ({ ...x, k: x.k ?? bugunNo() })),
          }}
          geriBildirim={geriBildirim}
          aktif={sekme === "konus"}
          onBitti={p.onDosya}
        />
      </div>
    </div>
  );
}

const YAZ_EN_AZ = 50;
const PLAN = [
  ["Giriş", "Soruyu kendi sözlerinle yaz."],
  ["Genel bakış", "“Overall, …”: en belirgin 1–2 eğilim, rakam yok."],
  ["Gövde 1", "Rakamlarla ayrıntı ve karşılaştırma."],
  ["Gövde 2", "Rakamlarla ayrıntı ve karşılaştırma."],
] as const;

function AkademikYaz({
  v,
  d,
  geriBildirim,
  girisli,
  onBitti,
}: {
  v: AkademikVerisi;
  d: AkademikDosya;
  geriBildirim: boolean;
  girisli: boolean;
  onBitti: () => void;
}) {
  const y = d.gorev.yaz;
  const task1 = y.task === 1;
  const [plan, setPlan] = useState<string[]>(() => PLAN.map(() => ""));
  const [planAcik, setPlanAcik] = useState(task1);
  const [metin, setMetin] = useState("");
  const [sureAcik, setSureAcik] = useState(false);
  const [kalan, setKalan] = useState(y.sure_dk * 60);
  const [model, setModel] = useState(false);
  const [cevap, setCevap] = useState<IeltsGeriBildirimCevabi | null>(null);
  const [bekliyor, setBekliyor] = useState(false);
  // Rakam kontrolü: "Geri bildirim al" / "Model cevabı gör"den önce; bulunan sayılar yumuşak uyarıyla sorulur.
  const [uyari, setUyari] = useState<{ sayilar: string[]; sonra: () => void } | null>(null);
  const kelime = kelimeSayisi(metin);
  useEffect(() => {
    if (!sureAcik || kalan <= 0) return;
    const t = window.setTimeout(() => setKalan((k) => k - 1), 1000);
    return () => clearTimeout(t);
  }, [sureAcik, kalan]);
  const denetle = (sonra: () => void) => {
    const sayilar = task1 ? grafikteOlmayanSayilar(metin, y.grafik) : [];
    if (sayilar.length) setUyari({ sayilar, sonra });
    else sonra();
  };
  const iste = async () => {
    setBekliyor(true);
    const c = await akademikGeriBildirimIste({ dosya: d.no, gorev: "yaz", metin });
    setCevap(c);
    setBekliyor(false);
    if (c.tamam) akademikDosya(d.no, (x) => ({ ...x, w: [c.sonuc.band_alt, c.sonuc.band_ust] }));
  };
  const kaliplar = d.flowers
    .map((f) => ({ f, n: v.notlar.get(f.no) }))
    .filter(({ n }) => !(task1 && n && task1deKullanilmaz(n.kural)));
  const dk = `${Math.floor(kalan / 60)}:${String(kalan % 60).padStart(2, "0")}`;
  return (
    <div className="sb-kutu" data-testid="ielts-yaz">
      <div className="eyebrow">
        YAZ · {yazEtiketi(d).toLocaleUpperCase("tr")}
        {task1 ? ` · ${y.tur.toLocaleUpperCase("tr")}` : ""}
      </div>
      {task1 && y.grafik && <IeltsGrafik grafik={y.grafik} baslik={y.gorev} />}
      <div className="tf-tartisma" lang="en">
        <p>{y.gorev}</p>
      </div>
      {task1 && (
        <p className="ia-sabit" data-testid="ielts-task1-kural">
          Task 1&apos;de yalnızca grafikte görüneni yaz; neden ve görüş ekleme.
        </p>
      )}
      {task1 && (
        <div className="ia-plan" data-testid="ielts-plan">
          <button className="sb-hatirla" onClick={() => setPlanAcik((x) => !x)} aria-expanded={planAcik}>
            {planAcik ? "▾" : "▸"} Vızı&apos;nın planı: 4 paragraf (isteğe bağlı notlar, gönderilmez)
          </button>
          {planAcik && (
            <ol>
              {PLAN.map(([ad, acik], i) => (
                <li key={ad}>
                  <b>{ad}</b> <small>{acik}</small>
                  <textarea
                    className="tf-yazi ia-plan-not"
                    lang="en"
                    rows={2}
                    value={plan[i]}
                    onChange={(e) => setPlan((p) => Object.assign([...p], { [i]: e.target.value }))}
                    spellCheck={false}
                    aria-label={`${ad} notu`}
                  />
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
      <p className="sb-kucuk">💡 {y.ipucu}</p>
      {kaliplar.length > 0 && (
        <p className="sb-kucuk" data-testid="ielts-yaz-kaliplar">
          Kullanabileceğin kalıplar: <span lang="en">{kaliplar.map(({ f }) => f.kalip).join(" · ")}</span>
        </p>
      )}
      <textarea
        className="tf-yazi"
        lang="en"
        value={metin}
        onChange={(e) => {
          setMetin(e.target.value);
          setUyari(null);
        }}
        rows={12}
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
      {uyari && (
        <div className="ie-vizi-soru" data-testid="ielts-rakam-uyari">
          <Image src="/img/kovan/vizi-exam.svg" alt="Vızı" width={56} height={56} unoptimized />
          <div>
            <p>
              Bu sayı grafikte yok: <b lang="en">{uyari.sayilar.join(", ")}</b>. Kontrol etmek ister misin?
            </p>
            <button className="btn ghost" onClick={() => setUyari(null)} data-testid="ielts-rakam-duzelt">
              Düzelteyim
            </button>
            <button
              className="btn ghost"
              onClick={() => {
                const s = uyari.sonra;
                setUyari(null);
                s();
              }}
              data-testid="ielts-rakam-devam"
            >
              Böyle devam et
            </button>
          </div>
        </div>
      )}
      {geriBildirim && !cevap && (
        <button
          className="btn ghost"
          onClick={() => denetle(() => void iste())}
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
      {!girisli && ozellikAcik("ieltsGeriBildirim") && (
        <p className="sb-kucuk" data-testid="ielts-giris-gerek">
          Geri bildirim için giriş yap.
        </p>
      )}
      {cevap && <GeriBildirimKarti c={cevap} baglam={`Academic Dosya ${d.no} · Yazma`} />}
      {kelime >= YAZ_EN_AZ && !model && (
        <button className="btn ghost" onClick={() => denetle(() => setModel(true))} data-testid="ielts-model-goster">
          Model cevabı gör
        </button>
      )}
      {model && (
        <div className="tf-model" lang="en" data-testid="ielts-model">
          <small>MODEL CEVAP ({y.model_kelime} kelime)</small>
          {y.model.map((m, i) => (
            <p key={i}>{m}</p>
          ))}
        </div>
      )}
      <button
        className="btn"
        disabled={kelime < YAZ_EN_AZ}
        onClick={() => {
          akademikDosya(d.no, (x) => ({ ...x, y: x.y ?? bugunNo() }));
          onBitti();
        }}
        data-testid="ielts-yaz-bitir"
      >
        {kelime < YAZ_EN_AZ ? `Bitirmek için en az ${YAZ_EN_AZ} kelime` : "Konuşma görevine geç →"}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ Soru Turu + Dosya Turu */

type TurSorusu = { tip: "harf" | "cumle" | "sec"; flower: number; j: number };

export function AkademikSoruTuru(
  p: Gezinti & { kayit: Kayit; no: number; onBahce: () => void; onDosya: (no: number) => void },
) {
  const v = use(akademikYukle());
  const d = v.dosyalar[p.no - 1]!;
  const sorular: TurSorusu[] = d.soru_turu.flatMap((_, j) =>
    (["harf", "cumle", "sec"] as const).map((tip) => ({ tip, flower: d.flowers[j]!.no, j })),
  );
  const [i, setI] = useState(0);
  const [sonuclar, setSonuclar] = useState<boolean[]>([]);
  const [asama, setAsama] = useState<"soru" | "dosya" | "ozet">("soru");
  const [dosyaSonuc, setDosyaSonuc] = useState(0);
  const bitir = (dogru: boolean) => {
    setSonuclar((s) => [...s, dogru]);
    akademikDosya(d.no, (g) => ({ ...g, s: cevapDizisiYaz(g.s, AKADEMIK_SORU_TURU_UZUNLUK, i, dogru ? "1" : "0") }));
    if (!dogru) akademikZorluk([fId(sorular[i]!.flower)], "s");
  };
  const devam = () => {
    window.scrollTo(0, 0);
    if (i + 1 >= sorular.length) setAsama("dosya");
    else setI(i + 1);
  };

  if (asama === "ozet") {
    const g = akademisi(p.kayit).g?.[d.no] ?? {};
    const sonraki = v.dosyalar[d.no];
    return (
      <div className="sb-ekran tf-ekran ie-ekran" data-testid="ielts-dosya-tamam">
        <div className="scard">
          <Image
            className="sb-vizi-tek"
            src="/img/kovan/vizi-cheer.svg"
            alt="Vızı seviniyor"
            width={110}
            height={110}
            unoptimized
          />
          <div className="eyebrow">DOSYA {d.no} TAMAMLANDI</div>
          <h2 data-testid="ielts-tur-ozet">
            Soru Turu {sonuclar.filter(Boolean).length}/{sorular.length} · {d.dosya_turu.ad} {dosyaSonuc}/
            {d.dosya_turu.maddeler.length}
          </h2>
          <ul className="tf-liste">
            <li>
              Oku {dogruSay(g.o)}/{AKADEMIK_OKU_SORU} · Dinle {dogruSay(g.l)}/{AKADEMIK_DINLE_SORU}
            </li>
            {g.w && (
              <li>
                Görev (yazma) tahmini band: {bandMetni(g.w[0])}–{bandMetni(g.w[1])}
              </li>
            )}
            {g.v && (
              <li>
                Görev (konuşma) tahmini band: {bandMetni(g.v[0])}–{bandMetni(g.v[1])}
              </li>
            )}
          </ul>
          <p>Öğrendiğin 3 kalıp:</p>
          <ul className="tf-liste" lang="en">
            {d.flowers.map((f) => (
              <li key={f.no}>{f.kalip}</li>
            ))}
          </ul>
          {sonraki && (
            <button className="btn" onClick={() => p.onDosya(sonraki.no)} data-testid="ielts-siradaki-dosya">
              Sıradaki Dosya →
            </button>
          )}
          <button className="btn ghost" onClick={p.onBahce} data-testid="ielts-bahceye-don">
            IELTS Academic&apos;e dön
          </button>
        </div>
      </div>
    );
  }

  if (asama === "dosya")
    return (
      <div className="sb-ekran tf-ekran ie-ekran" data-testid="ielts-dosya-turu">
        <button className="gback" onClick={p.onGeri}>
          ‹ Dosya {d.no}
        </button>
        <div className="sb-kutu tf-ozet-kutu">
          Soru Turu: {sonuclar.filter(Boolean).length}/{sorular.length}
        </div>
        <DosyaTuru
          d={d}
          onBitti={(dogrular) => {
            setDosyaSonuc(dogrular.filter(Boolean).length);
            akademikDosya(d.no, (g) => {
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
  const veri = d.soru_turu[q.j]!;
  return (
    <div className="sb-ekran tf-ekran ie-ekran" data-testid="ielts-soru-turu">
      <button className="gback" onClick={p.onGeri}>
        ‹ Dosya {d.no}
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

/** Madde cümlesinde geçen seri/satır/dilim adı (yanlışta grafikte kısa süre vurgulanır). */
function vurgulanacak(d: AkademikDosya, cumle: string): string | undefined {
  const g = d.gorev.yaz.grafik;
  if (!g || g.tur === "process") return undefined;
  const adlar =
    g.tur === "table"
      ? g.satirlar.map(([a]) => a)
      : g.tur === "pie"
        ? g.grafikler.flatMap(([, x]) => x.map(([a]) => a))
        : g.seriler.map(([a]) => a);
  const k = cumle.toLocaleLowerCase("en");
  return adlar
    .filter((a) => k.includes(a.toLocaleLowerCase("en").replace(/ route$/, "")))
    .sort((a, b) => b.length - a.length)[0];
}

/**
 * Dosya Turu. Grafik Turu (Task 1): grafik ekranda kalır, Vızı cümleyi okur ve yazar; Doğru/Yanlış. Paragraf Turu
 * (Task 2): model denemeden bir cümle, cümlenin görevi seçilir. Yanlışta açıklama; Grafik Turu'nda ilgili seri
 * grafikte kısa süre vurgulanır. Yanlışlar Zorlandıklarım'a (Dosya'nın ilk Flower'ı).
 */
function DosyaTuru({ d, onBitti }: { d: AkademikDosya; onBitti: (dogrular: boolean[]) => void }) {
  const maddeler = d.dosya_turu.maddeler;
  const secenekler = dosyaTuruSecenekleri(d);
  const grafik = d.dosya_turu.ad === "Grafik Turu" ? d.gorev.yaz.grafik : undefined;
  const [ses] = useState(() => sesVarMi(SES));
  const [i, setI] = useState(0);
  const [secim, setSecim] = useState<string | null>(null);
  const [dogrular, setDogrular] = useState<boolean[]>([]);
  const [vurgu, setVurgu] = useState<string | undefined>();
  const zaman = useRef<number | null>(null);
  const m = maddeler[i]!;
  useEffect(() => {
    if (ses) soyle(m.cumle, SES);
    return () => sesiDurdur();
  }, [ses, m.cumle]);
  useEffect(
    () => () => {
      if (zaman.current) clearTimeout(zaman.current);
    },
    [],
  );
  const sec = (x: string) => {
    setSecim(x);
    const dogru = x === m.cevap;
    setDogrular((s) => [...s, dogru]);
    if (!dogru) {
      akademikZorluk([akademikTurId(d.no, i + 1)], "s");
      const v = vurgulanacak(d, m.cumle);
      if (v) {
        setVurgu(v);
        zaman.current = window.setTimeout(() => setVurgu(undefined), 2500);
      }
    }
  };
  const ileri = () => {
    if (i + 1 >= maddeler.length) return onBitti(dogrular);
    setI(i + 1);
    setSecim(null);
    setVurgu(undefined);
  };
  return (
    <div className="sb-kutu" data-testid="ielts-dosya-turu-kutu">
      <div className="sb-tur-ust">
        <span>{d.dosya_turu.ad}</span>
        <b>
          {i + 1}/{maddeler.length}
        </b>
      </div>
      <p className="sb-kucuk">{d.dosya_turu.talimat}</p>
      {grafik && <IeltsGrafik grafik={grafik} baslik={d.gorev.yaz.gorev} vurgu={vurgu} />}
      <p className="sb-soru ia-tur-cumle" lang="en" data-testid="ielts-dosya-turu-cumle">
        {ses && (
          <button className="btn ghost tf-kucuk-btn" onClick={() => soyle(m.cumle, SES)} aria-label="Tekrar dinle">
            🔊
          </button>
        )}{" "}
        {m.cumle}
      </p>
      <div className="ie-secenekler yan">
        {secenekler.map((s) => {
          const durum = !secim ? "" : s === m.cevap ? " dogru" : s === secim ? " yanlis" : " soluk";
          return (
            <button
              key={s}
              className={`sb-sik${durum}`}
              disabled={!!secim}
              onClick={() => sec(s)}
              data-sik={s}
              data-testid={`ielts-dosya-turu-${s}`}
            >
              {s}
            </button>
          );
        })}
      </div>
      {secim && (
        <div className={`sb-aciklama ${secim === m.cevap ? "ok" : "no"}`} aria-live="polite">
          <b>{secim === m.cevap ? "Doğru! 🌸" : `Doğrusu: ${m.cevap}`}</b>
          {m.aciklama && (secim !== m.cevap || d.dosya_turu.ad === "Paragraf Turu") && <p>{m.aciklama}</p>}
          <button className="btn" onClick={ileri} data-testid="ielts-dosya-turu-ileri">
            {i + 1 >= maddeler.length ? "Dosya'yı tamamla →" : "Devam →"}
          </button>
        </div>
      )}
    </div>
  );
}

export type { IeltsIlerlemesi };

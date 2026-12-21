"use client";

import Image from "next/image";
import { use, useState } from "react";
import type { Kayit } from "@/lib/uygulama/kayit";
import type { PaketIskeleti, Seviye } from "@/lib/icerik/sema";
import { NotMetni, SinavOyunu } from "./Oyun";
import { ozellikAcik } from "@/lib/ayar/ozellikler";
import { AV_SORU_SAYISI, avSorulari, celdiriciAciklama } from "@/lib/sinav/celdirici";
import { sinavGuncelle, sinavTurBitti, sinavZorluk } from "./depo";
import { anaGirdi, defterYukle, flowerGirdileri } from "@/lib/sinav/defter";
import { gunNo } from "@/lib/ogrenme/gunluk";
import { cicekAnahtari } from "@/lib/ogrenme/cicekPuani";
import {
  bugunBittiMi,
  cevapOku,
  cevapYaz,
  enZayifTurler,
  flowerTamamMi,
  SINAV_SEVIYESI,
  siradaki,
  soruTuruSonucu,
  TAHMIN_ESIGI,
  tahminiPuan,
  turBittiMi,
  turCicegi,
  turOranlari,
  YDS_ADIMLARI,
} from "@/lib/sinav/ilerleme";
import {
  kalanGun,
  turAdi,
  YDS_BOLUMLERI,
  YDS_SINAV_TARIHI,
  ydsSeviyesi,
  ydsNotlariYukle,
  ydsYukle,
  SIKLAR,
  type Sik,
  type YdsSoru,
  type YdsVerisi,
} from "@/lib/sinav/yds";

/*
 * Sınav Bahçeleri (YDS). Dil kurslarından ayrı bir yan yol: ilerlemesi `kayit.sinav.yds`'de durur,
 * seviye, "Açılan çiçek", sulama serisi, XP ve lig değişmez. Veri yalnız YDS Bahçesi açılınca yüklenir.
 */

/** YDS ana ekranı: veri gelene kadar bekler (Suspense), sonra ekranı açar. */
export function YdsBahcesi(p: YdsBahcesiProps) {
  const v = use(ydsYukle());
  return <YdsAnaEkran {...p} v={v} />;
}

type YdsBahcesiProps = {
  kayit: Kayit;
  onGeri: () => void;
  onFlower: (no: number) => void;
  onTur: (no: number) => void;
  onHasat: () => void;
  /** Çeldirici Avı (özellik anahtarı `celdiriciAvi`). */
  onAv?: () => void;
};

const TUR_GORSEL = { acik: 3, yari: 2, kapali: 1 } as const;
const yuzde = (oran: number | null) => (oran === null ? "—" : `%${Math.round(oran * 100)}`);
const tarihMetni = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });

function YdsAnaEkran({ kayit, onGeri, onFlower, onTur, onHasat, onAv, v }: YdsBahcesiProps & { v: YdsVerisi }) {
  const s = kayit.sinav?.yds ?? {};
  const sira = siradaki(s, v);
  const sonraki = sira ? v.flowerlar[sira.flower - 1]! : null;
  const gun = kalanGun(new Date());
  const oranlar = turOranlari(s, v);
  const tamam = v.flowerlar.filter((f) => flowerTamamMi(s, v, f.no)).length;
  const dinlen = !sira || bugunBittiMi(s, v, gunNo(new Date()));
  return (
    <div className="sb-ekran" data-testid="yds-bahcesi">
      <button className="gback" onClick={onGeri}>
        ‹ Sınavlar
      </button>
      <div className="scard sb-ust">
        <div className="eyebrow">KOVAN • SINAVLAR</div>
        <h2>YDS Bahçesi</h2>
        <p>
          {gun > 0 ? (
            <>
              <span className="sb-gun" data-testid="yds-kalan-gun">
                {gun} gün
              </span>{" "}
              kaldı · YDS/1: {tarihMetni(YDS_SINAV_TARIHI)}
            </>
          ) : (
            "Sınav günü geldi ya da geçti. Bol şans!"
          )}
        </p>
        <p className="sb-kucuk">
          {tamam}/{v.flowerlar.length} Flower tamamlandı. Ayrı ilerleme: seviyen, serin ve XP değişmez.
        </p>
      </div>

      <div className="sb-kutu" data-testid="yds-bugun">
        <h3>Bugünün bahçesi</h3>
        {dinlen && (
          <div className="sb-vizi" data-testid="yds-gunun-isi-bitti">
            <Image src="/img/kovan/vizi-rest.svg" alt="Vızı" width={72} height={72} unoptimized />
            <p>
              {sira
                ? "Bugünün işi tamam, Vızı dinleniyor. İstersen sıradakiyle devam et."
                : "Kovan dolu, Vızı dinleniyor."}
            </p>
          </div>
        )}
        {sira && sonraki ? (
          <>
            <p className="sb-flower-ad">
              <b>Flower {sonraki.no}</b> · {sonraki.konu}
            </p>
            <p className="sb-kalip" lang="en">
              {sonraki.kalip} …
            </p>
            {sira.adim === "flower" ? (
              <>
                <button className="btn" onClick={() => onFlower(sonraki.no)} data-testid="yds-basla">
                  Flower&apos;a başla
                </button>
                <p className="sb-kucuk">Ardından: {sonraki.soru_turu} (3 soru)</p>
              </>
            ) : (
              <button className="btn pink" onClick={() => onTur(sonraki.no)} data-testid="yds-tur-basla">
                {sonraki.soru_turu}: 3 soru
              </button>
            )}
          </>
        ) : (
          <p>90 Flower&apos;ın hepsi bitti. Hasat kartına bak, zayıf türleri tekrar et. 🌻</p>
        )}
      </div>

      {onAv && ozellikAcik("celdiriciAvi") && (
        <div className="sb-kutu sb-av" data-testid="yds-av-kutu">
          <h3>Çeldirici Avı</h3>
          <p>
            {AV_SORU_SAYISI} soru, 1–2 dakika. Tuzak şıkları yakala; yanlış seçersen neden çeldirici olduğunu görürsün.
          </p>
          <button className="btn pink" onClick={onAv} data-testid="yds-av-basla">
            Ava çık
          </button>
        </div>
      )}

      <div className="sb-kutu">
        <h3>Soru türü haritası</h3>
        <p className="sb-kucuk">Soru Turu doğru oranı: %65 ve üstü açık, %50–64 yarı açık, altı kapalı.</p>
        <ul className="sb-harita">
          {oranlar.map((o) => {
            const d = turCicegi(o.oran);
            return (
              <li key={o.tur} className={`sb-tur ${d}`} data-durum={d}>
                <Image src={`/img/stage-flower-${TUR_GORSEL[d]}.webp`} alt="" width={40} height={40} />
                <span>{turAdi(o.tur)}</span>
                <b>{yuzde(o.oran)}</b>
              </li>
            );
          })}
        </ul>
        <button className="btn ghost" onClick={onHasat} data-testid="yds-hasat-ac">
          Hasat kartı
        </button>
      </div>

      {YDS_BOLUMLERI.map((b) => (
        <div key={b.ad} className="sb-kutu">
          <h3>
            {b.ad}{" "}
            <small>
              Flower {b.ilk}–{b.son}
            </small>
          </h3>
          <ol className="sb-liste" start={b.ilk}>
            {v.flowerlar.slice(b.ilk - 1, b.son).map((f) => {
              const tur = turBittiMi(s, f.no);
              const bitti = flowerTamamMi(s, v, f.no);
              const r = soruTuruSonucu(s, v, f.no);
              return (
                <li key={f.no}>
                  <button className="sb-satir" onClick={() => onFlower(f.no)} data-testid={`yds-flower-${f.no}`}>
                    <span className={`sb-durum${bitti ? " tamam" : tur ? " yarim" : ""}`} aria-hidden>
                      {bitti ? "✓" : f.no}
                    </span>
                    <span className="sb-satir-ic">
                      <b>{f.konu}</b>
                      <small lang="en">{f.kalip} …</small>
                    </span>
                  </button>
                  {tur && (
                    <button
                      className="sb-tur-dugme"
                      onClick={() => onTur(f.no)}
                      aria-label={`Flower ${f.no} Soru Turu`}
                    >
                      {r.cevaplanan ? `${r.dogru}/${r.toplam}` : "Soru Turu"}
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
}

const seviyeOnbellegi = new WeakMap<YdsVerisi, { seviye: Seviye; paket: PaketIskeleti }>();
/** Sınav Flower'ları ders bileşenine tek bir seviye (İngilizce) olarak verilir. */
function ydsDersi(v: YdsVerisi) {
  let d = seviyeOnbellegi.get(v);
  if (!d) {
    const seviye = ydsSeviyesi(v);
    d = { seviye, paket: { kaynakDil: "tr", hedefDil: "en", seviyeler: [seviye] } };
    seviyeOnbellegi.set(v, d);
  }
  return d;
}

/** Sınav Flower'ı: mevcut Flower ders bileşeni, sınav verisi ve sınav ilerlemesiyle. */
export function YdsFlower(p: {
  kayit: Kayit;
  no: number;
  onSoruTuru: () => void;
  onTekrar: () => void;
  onGeri: () => void;
  /** "Flower'ı hatırla": Öğren adımıyla aç. */
  ogren?: boolean;
}) {
  const v = use(ydsYukle());
  const notlar = use(ydsNotlariYukle());
  const { seviye, paket } = ydsDersi(v);
  const kalip = seviye.kaliplar[p.no - 1]!;
  const yok = () => {};
  return (
    <SinavOyunu
      paket={paket}
      seviye={seviye}
      kayit={p.kayit}
      sv={SINAV_SEVIYESI}
      k={p.no - 1}
      onIlkBitti={yok}
      onCicek={yok}
      onSeviye={p.onGeri}
      onKelimeBahcem={yok}
      adimlar={YDS_ADIMLARI}
      sinav={{
        etiket: `YDS • Flower ${p.no} / ${v.flowerlar.length}`,
        ilerleme: p.kayit.sinav?.yds ?? {},
        flowerNo: p.no,
        onTurBitti: () => sinavTurBitti(p.no, cicekAnahtari(SINAV_SEVIYESI, kalip), kalip.ogeler.length),
        onOkuZor: () =>
          void defterYukle().then((d) => {
            const a = anaGirdi(d, p.no);
            if (a) sinavZorluk([a.id], "o");
          }),
        ogrenIle: p.ogren,
        not: notlar.get(p.no),
        onSoruTuru: p.onSoruTuru,
        onTekrar: p.onTekrar,
        onGeri: p.onGeri,
      }}
    />
  );
}

/** Soru ve şıkların dili (İ/I kuralı için `lang`): çeviri sorularında biri Türkçedir. */
const soruDili = (q: YdsSoru) => (q.tip.startsWith("Türkçe") ? "tr" : "en");
const sikDili = (q: YdsSoru) => (q.tip === "İngilizce → Türkçe" ? "tr" : "en");
const bugun = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/**
 * Soru Turu: Flower'ın 3 sorusu sırayla, 5 şıkla. Seçimden sonra doğru şık yeşil, yanlış seçim kırmızı,
 * açıklama görünür. Yanlış puan düşürmez (YDS'de de yanlış doğruyu götürmez); son cevap kaydedilir.
 */
export function YdsSoruTuru(p: {
  no: number;
  onFlower: (no: number) => void;
  /** "Flower'ı hatırla": bu Flower'ın Öğren adımı. */
  onHatirla: () => void;
  onGeri: () => void;
}) {
  const v = use(ydsYukle());
  const flower = v.flowerlar[p.no - 1]!;
  const sorular = v.sorular.filter((q) => q.flower === p.no);
  const [i, setI] = useState(0);
  const [secim, setSecim] = useState<Sik | null>(null);
  const [dogrular, setDogrular] = useState<boolean[]>([]);
  const bitti = i >= sorular.length;
  const sonraki = v.flowerlar[p.no] ?? null;

  if (bitti) {
    const d = dogrular.filter(Boolean).length;
    return (
      <div className="sb-ekran" data-testid="yds-tur-sonuc">
        <div className="scard">
          <div className="eyebrow">{flower.soru_turu.toLocaleUpperCase("tr")} BİTTİ</div>
          {d === sorular.length && (
            <Image
              className="sb-vizi-tek"
              src="/img/kovan/vizi-cheer.svg"
              alt="Vızı seviniyor"
              width={110}
              height={110}
              unoptimized
              data-testid="vizi-cheer"
            />
          )}
          <h2 data-testid="yds-tur-ozet">
            {d}/{sorular.length}
          </h2>
          <p>
            {d === sorular.length
              ? "Hepsi doğru! Bu kalıp sınavda seni bekliyor. 🌸"
              : "Yanlışlar puan düşürmez. Açıklamalara göz atıp bir sonraki Flower'a geçebilirsin."}
          </p>
          {sonraki && (
            <button className="btn" onClick={() => p.onFlower(sonraki.no)} data-testid="yds-siradaki-flower">
              Sıradaki Flower →
            </button>
          )}
          <button className="btn ghost" onClick={p.onGeri}>
            YDS Bahçesi&apos;ne dön
          </button>
        </div>
      </div>
    );
  }

  const q = sorular[i]!;
  const sec = (h: Sik) => {
    if (secim) return;
    const dogru = h === q.dogru;
    setSecim(h);
    setDogrular((x) => [...x, dogru]);
    sinavGuncelle((s) => cevapYaz(s, q.id, h, dogru, bugun()));
    // Yanlış cevap: bu Flower'ın Petek Defteri girdileri Zorlandıklarım'a girer.
    if (!dogru)
      void defterYukle().then((d) =>
        sinavZorluk(
          flowerGirdileri(d, p.no).map((g) => g.id),
          "s",
        ),
      );
  };
  const devam = () => {
    setSecim(null);
    setI(i + 1);
    window.scrollTo(0, 0);
  };
  return (
    <div className="sb-ekran" data-testid="yds-soru-turu">
      <button className="gback" onClick={p.onGeri}>
        ‹ YDS Bahçesi
      </button>
      <div className="sb-kutu">
        <div className="sb-tur-ust">
          <span>
            {flower.soru_turu} · Flower {flower.no}
          </span>
          <b>
            {i + 1}/{sorular.length}
          </b>
        </div>
        <div className="sb-tur-alt">
          <small className="sb-kucuk">{q.tip}</small>
          <button className="sb-hatirla" onClick={p.onHatirla} data-testid="yds-hatirla">
            Flower&apos;ı hatırla
          </button>
        </div>
        <p className="sb-soru" lang={soruDili(q)} data-testid="yds-soru">
          {q.soru}
        </p>
        <ul className="sb-siklar">
          {SIKLAR.map((h) => {
            const durum = !secim ? "" : h === q.dogru ? " dogru" : h === secim ? " yanlis" : " soluk";
            return (
              <li key={h}>
                <button
                  className={`sb-sik${durum}`}
                  onClick={() => sec(h)}
                  disabled={!!secim}
                  aria-pressed={secim === h}
                  data-sik={h}
                >
                  <b>{h}</b>
                  <span lang={sikDili(q)}>{q.siklar[h]}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {secim && (
          <div className={`sb-aciklama ${secim === q.dogru ? "ok" : "no"}`} aria-live="polite">
            <b>{secim === q.dogru ? "Doğru! 🌸" : `Doğru cevap: ${q.dogru}`}</b>
            <p>{q.aciklama}</p>
            <button className="btn" onClick={devam} data-testid="yds-devam">
              {i + 1 < sorular.length ? "Sonraki soru →" : "Sonucu gör"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Çeldirici Avı: Soru Turu sorularından 5 soru (önce yanlış yapılanlar). Yanlış şıkta o şıkkın neden
 * çeldirici olduğu gösterilir; takılınan Flower Petek Defteri'ne (Zorlandıklarım) düşer. Soru Turu
 * cevaplarına (Hasat) yazılmaz; puan, XP, seri ya da lig yoktur.
 */
export function YdsCeldiriciAvi(p: { kayit: Kayit; onTekrar: () => void; onGeri: () => void }) {
  const v = use(ydsYukle());
  const notlar = use(ydsNotlariYukle());
  const [sorular] = useState(() => avSorulari(v, p.kayit.sinav?.yds ?? {}));
  const [i, setI] = useState(0);
  const [secim, setSecim] = useState<Sik | null>(null);
  const [cevaplar, setCevaplar] = useState<{ q: YdsSoru; sik: Sik }[]>([]);

  if (i >= sorular.length) {
    const tuzaklar = cevaplar.filter((c) => c.sik !== c.q.dogru);
    const d = cevaplar.length - tuzaklar.length;
    return (
      <div className="sb-ekran" data-testid="yds-av-sonuc">
        <div className="scard">
          <div className="eyebrow">ÇELDİRİCİ AVI BİTTİ</div>
          <h2 data-testid="yds-av-ozet">
            {d}/{cevaplar.length}
          </h2>
          <p>
            {tuzaklar.length === 0
              ? "Hiçbir tuzağa düşmedin! 🌸"
              : "Düştüğün tuzaklar aşağıda. Bu kalıplar Petek Defteri'nde Zorlandıklarım'a eklendi."}
          </p>
        </div>
        {tuzaklar.length > 0 && (
          <ul className="sb-av-liste" data-testid="yds-av-tuzaklar">
            {tuzaklar.map(({ q, sik }) => (
              <li key={q.id} className="sb-kutu">
                <small className="sb-kucuk">
                  Flower {q.flower} · {q.tip}
                </small>
                <p>
                  <s lang={sikDili(q)}>{q.siklar[sik]}</s> → <b lang={sikDili(q)}>{q.siklar[q.dogru]}</b>
                </p>
                <p>
                  <NotMetni metin={celdiriciAciklama(q, sik, notlar.get(q.flower))!.metin} />
                </p>
              </li>
            ))}
          </ul>
        )}
        <div className="row">
          <button className="btn" onClick={p.onTekrar} data-testid="yds-av-yeni">
            Yeni av
          </button>
          <button className="btn ghost" onClick={p.onGeri}>
            YDS Bahçesi&apos;ne dön
          </button>
        </div>
      </div>
    );
  }

  const q = sorular[i]!;
  const aciklama = secim ? celdiriciAciklama(q, secim, notlar.get(q.flower)) : null;
  const sec = (h: Sik) => {
    if (secim) return;
    setSecim(h);
    setCevaplar((c) => [...c, { q, sik: h }]);
    if (h !== q.dogru)
      void defterYukle().then((d) =>
        sinavZorluk(
          flowerGirdileri(d, q.flower).map((g) => g.id),
          "s",
        ),
      );
  };
  return (
    <div className="sb-ekran" data-testid="yds-av">
      <button className="gback" onClick={p.onGeri}>
        ‹ YDS Bahçesi
      </button>
      <div className="sb-kutu">
        <div className="sb-tur-ust">
          <span>Çeldirici Avı · Flower {q.flower}</span>
          <b>
            {i + 1}/{sorular.length}
          </b>
        </div>
        <small className="sb-kucuk">{q.tip}</small>
        <p className="sb-soru" lang={soruDili(q)} data-testid="yds-soru">
          {q.soru}
        </p>
        <ul className="sb-siklar">
          {SIKLAR.map((h) => {
            const durum = !secim ? "" : h === q.dogru ? " dogru" : h === secim ? " yanlis" : " soluk";
            return (
              <li key={h}>
                <button
                  className={`sb-sik${durum}`}
                  onClick={() => sec(h)}
                  disabled={!!secim}
                  aria-pressed={secim === h}
                  data-sik={h}
                >
                  <b>{h}</b>
                  <span lang={sikDili(q)}>{q.siklar[h]}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {secim && (
          <div className={`sb-aciklama ${aciklama ? "no" : "ok"}`} aria-live="polite" data-testid="yds-av-aciklama">
            <b>{aciklama ? "Bu bir çeldiriciydi 🪤" : "Tuzağa düşmedin! 🌸"}</b>
            {aciklama && (
              <p data-testid="yds-av-neden">
                <NotMetni metin={aciklama.metin} />
              </p>
            )}
            <p>{q.aciklama}</p>
            <button
              className="btn"
              onClick={() => {
                setSecim(null);
                setI(i + 1);
                window.scrollTo(0, 0);
              }}
              data-testid="yds-devam"
            >
              {i + 1 < sorular.length ? "Sonraki soru →" : "Sonucu gör"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Hasat kartı: soru türü başına doğru oranı, en zayıf iki türün Flower'ları ve (en az 30 cevapla)
 * tahmini puan aralığı. Resmi puan değildir.
 */
export function YdsHasat(p: { kayit: Kayit; onFlower: (no: number) => void; onGeri: () => void }) {
  const v = use(ydsYukle());
  const s = p.kayit.sinav?.yds ?? {};
  const oranlar = turOranlari(s, v);
  const zayif = enZayifTurler(oranlar, 2);
  const tahmin = tahminiPuan(s);
  const cevapSayisi = Object.keys(s.c ?? {}).length;
  // Zayıf türün Flower'ları: önce yanlışı olanlar, sonra hiç çözülmemişler; en fazla 4.
  const onerilen = (tur: string) =>
    v.flowerlar
      .filter((f) => f.yds_soru_turu === tur)
      .map((f) => {
        const c = v.sorular.filter((q) => q.flower === f.no).map((q) => cevapOku(s, q.id));
        const yanlis = c.filter((x) => x && !x.dogru).length;
        const bos = c.filter((x) => !x).length;
        return { f, puan: yanlis * 10 + bos };
      })
      .filter((x) => x.puan > 0)
      .sort((a, b) => b.puan - a.puan || a.f.no - b.f.no)
      .slice(0, 4)
      .map((x) => x.f);
  return (
    <div className="sb-ekran" data-testid="yds-hasat">
      <button className="gback" onClick={p.onGeri}>
        ‹ YDS Bahçesi
      </button>
      <div className="scard sb-ust">
        <div className="eyebrow">HASAT KARTI</div>
        <h2>Ne topladın?</h2>
        <p className="sb-kucuk">{cevapSayisi} Soru Turu cevabına göre.</p>
      </div>

      <div className="sb-kutu" data-testid="yds-tahmin">
        <h3>Tahmini puan</h3>
        {tahmin ? (
          <>
            <p className="sb-tahmin">
              <b>
                {tahmin.alt}–{tahmin.ust}
              </b>{" "}
              / 100
            </p>
            <p className="sb-kucuk">
              Resmi puan değildir. YDS 80 sorudur, her doğru 1,25 puan; doğru oranın 100 ile çarpılıp ±5 aralık verilir.
              Soru Turları gerçek sınavdan kısadır.
            </p>
          </>
        ) : (
          <p className="sb-kucuk">
            Tahmin için en az {TAHMIN_ESIGI} cevap gerekir ({cevapSayisi}/{TAHMIN_ESIGI}). Soru Turlarına devam et.
          </p>
        )}
      </div>

      <div className="sb-kutu">
        <h3>Soru türlerine göre</h3>
        <ul className="sb-oranlar">
          {oranlar.map((o) => {
            const d = turCicegi(o.oran);
            return (
              <li key={o.tur} className={`sb-tur ${d}`} data-durum={d}>
                <span>{turAdi(o.tur)}</span>
                <span className="sb-cubuk" aria-hidden>
                  <i style={{ width: `${Math.round((o.oran ?? 0) * 100)}%` }} />
                </span>
                <b>
                  {yuzde(o.oran)}
                  <small>
                    {" "}
                    ({o.dogru}/{o.cevaplanan})
                  </small>
                </b>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="sb-kutu" data-testid="yds-zayif">
        <h3>Bunları tekrar et</h3>
        {zayif.length ? (
          zayif.map((o) => {
            const fl = onerilen(o.tur);
            return (
              <div key={o.tur} className="sb-zayif">
                <p>
                  <b>{turAdi(o.tur)}</b> · {yuzde(o.oran)}
                </p>
                {fl.length ? (
                  <ul className="sb-liste">
                    {fl.map((f) => (
                      <li key={f.no}>
                        <button className="sb-satir" onClick={() => p.onFlower(f.no)}>
                          <span>
                            Flower {f.no} · {f.konu}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="sb-kucuk">Bu türde yanlışın kalmadı. 🌸</p>
                )}
              </div>
            );
          })
        ) : (
          <p className="sb-kucuk">Henüz Soru Turu cevabın yok. İlk Flower&apos;ı bitirip Soru Turu&apos;nu çöz.</p>
        )}
      </div>
    </div>
  );
}

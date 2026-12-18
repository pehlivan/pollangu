"use client";

import Image from "next/image";
import { use } from "react";
import type { Kayit } from "@/lib/uygulama/kayit";
import type { PaketIskeleti, Seviye } from "@/lib/icerik/sema";
import { SinavOyunu } from "./Oyun";
import { sinavTurBitti } from "./depo";
import {
  flowerTamamMi,
  SINAV_SEVIYESI,
  siradaki,
  soruTuruSonucu,
  turBittiMi,
  turCicegi,
  turOranlari,
} from "@/lib/sinav/ilerleme";
import {
  kalanGun,
  turAdi,
  YDS_BOLUMLERI,
  YDS_SINAV_TARIHI,
  ydsSeviyesi,
  ydsYukle,
  type YdsVerisi,
} from "@/lib/sinav/yds";

/*
 * Sınav Bahçeleri (YDS). Dil kurslarından ayrı bir yan yol: ilerlemesi `kayit.sinav.yds`'de durur,
 * seviye, "Açılan çiçek", sulama serisi, XP ve lig değişmez. Veri yalnız YDS Bahçesi açılınca yüklenir.
 */

/** Bahçe ekranında 5 seviye kartının altındaki bölüm: YDS kartı + yakında gelecek sınavlar. */
export function SinavBahceleri({ kayit, onYds }: { kayit: Kayit; onYds: () => void }) {
  const biten = Object.keys(kayit.sinav?.yds?.b ?? {}).length;
  return (
    <section className="sb-bolum" aria-labelledby="sb-baslik" data-testid="sinav-bahceleri">
      <div className="sb-ayrac" aria-hidden />
      <h3 id="sb-baslik">SINAV BAHÇELERİ</h3>
      <p className="sb-not">Ayrı ilerleme. Seviyen ve Flower sıran değişmez.</p>
      <button className="stcard sb-kart" onClick={onYds} data-testid="yds-kart">
        <span className="sb-simge" aria-hidden>
          🎓
        </span>
        <div className="sbody">
          <div className="sname">
            YDS Bahçesi <span className="sb-etiket">Ücretsiz</span>
          </div>
          <p>{"90 sınav Flower'ı ve Soru Turları. B1 ve üstü için."}</p>
          {biten > 0 && <span className="scnt">{biten}/90 Flower</span>}
        </div>
      </button>
      <div className="sb-yakinda" aria-label="Yakında gelecek sınav bahçeleri">
        <span>IELTS · yakında</span>
        <span>TOEFL · yakında</span>
      </div>
    </section>
  );
}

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
};

const TUR_GORSEL = { acik: 3, yari: 2, kapali: 1 } as const;
const yuzde = (oran: number | null) => (oran === null ? "—" : `%${Math.round(oran * 100)}`);
const tarihMetni = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });

function YdsAnaEkran({ kayit, onGeri, onFlower, onTur, onHasat, v }: YdsBahcesiProps & { v: YdsVerisi }) {
  const s = kayit.sinav?.yds ?? {};
  const sira = siradaki(s, v);
  const sonraki = sira ? v.flowerlar[sira.flower - 1]! : null;
  const gun = kalanGun(new Date());
  const oranlar = turOranlari(s, v);
  const tamam = v.flowerlar.filter((f) => flowerTamamMi(s, v, f.no)).length;
  return (
    <div className="sb-ekran" data-testid="yds-bahcesi">
      <button className="gback" onClick={onGeri}>
        ‹ Bahçe
      </button>
      <div className="scard sb-ust">
        <div className="eyebrow">SINAV BAHÇESİ • ÜCRETSİZ</div>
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
}) {
  const v = use(ydsYukle());
  const { seviye, paket } = ydsDersi(v);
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
      sinav={{
        etiket: `YDS • Flower ${p.no} / ${v.flowerlar.length}`,
        ilerleme: p.kayit.sinav?.yds ?? {},
        onTurBitti: () => sinavTurBitti(p.no),
        onSoruTuru: p.onSoruTuru,
        onTekrar: p.onTekrar,
        onGeri: p.onGeri,
      }}
    />
  );
}

"use client";

import type { Kayit } from "@/lib/uygulama/kayit";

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

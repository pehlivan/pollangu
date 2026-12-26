"use client";

import { arayuzDili, tx, yerel } from "@/lib/arayuz/dil";
import { yenilikListesi, type Yenilik } from "@/lib/yenilik/yenilikler";
import { useKutlamalar } from "./depo";

const YENILIK_ANAHTARI = "pl-yenilik-goruldu";

/** Bu cihazda görülen son duyurunun kimliği. Okunamazsa (gizli sekme) görülmüş sayılır. */
export function gorulenYenilik(): string | null | undefined {
  try {
    return localStorage.getItem(YENILIK_ANAHTARI);
  } catch {
    return undefined;
  }
}
export function yenilikGoruldu(id: string) {
  try {
    localStorage.setItem(YENILIK_ANAHTARI, id);
  } catch {
    /* gizli sekme: kart yine kapanır */
  }
}

const tarihYaz = (id: string) =>
  new Date(id + "T12:00:00Z").toLocaleDateString(yerel(), { day: "numeric", month: "long", year: "numeric" });

function Duyuru({ y }: { y: Yenilik }) {
  return (
    <section className="yn-duyuru">
      <small className="yn-tarih">{tarihYaz(y.id)}</small>
      <ul className="yn-liste">
        {y.maddeler.map((m) => (
          <li key={m.baslik}>
            <span className="yn-simge" aria-hidden>
              {m.simge}
            </span>
            <span>
              <b>{m.baslik}</b>
              {m.metin}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Yenilikler kartı. `tumu` yoksa yalnız son duyuru (açılışta bir kez); Profil'den açılınca hepsi.
 * Rozet kutlaması sürerken beklenir.
 */
export function YenilikKarti({ tumu, onKapat }: { tumu?: boolean; onKapat: () => void }) {
  const sira = useKutlamalar();
  const hepsi = yenilikListesi(arayuzDili());
  if (sira.length || !hepsi.length) return null;
  const liste = tumu ? hepsi : hepsi.slice(0, 1);
  const kapat = () => {
    yenilikGoruldu(hepsi[0]!.id);
    onKapat();
  };
  return (
    <div className="uyg-modal" onClick={(e) => e.target === e.currentTarget && kapat()} data-testid="yenilik-karti">
      <div className="mc yn-kart" role="dialog" aria-modal="true" aria-label={tx("Yenilikler")}>
        <small className="rz-yeni">{tx("YENİLİKLER")}</small>
        <h2>{tumu ? tx("Pollangu'da neler değişti?") : liste[0]!.baslik}</h2>
        <div className="yn-kaydir">
          {liste.map((y) => (
            <Duyuru key={y.id} y={y} />
          ))}
        </div>
        <button className="btn" onClick={kapat} autoFocus>
          {tx("Harika, devam")}
        </button>
      </div>
    </div>
  );
}

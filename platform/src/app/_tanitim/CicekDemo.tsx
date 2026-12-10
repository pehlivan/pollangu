"use client";

import { useEffect, useState } from "react";

export type Yaprak = { kelime: string; ceviri: string };

/**
 * Kahramandaki canlı çiçek: yapraklar sırayla açılır, seçili yaprak kendiliğinden döner,
 * altında cümle ve Türkçesi görünür. Yaprağa dokunmak o cümleyi seçer.
 */
export function CicekDemo({ kalip, yapraklar }: { kalip: string; yapraklar: Yaprak[] }) {
  const [secili, setSecili] = useState(0);
  const [durdu, setDurdu] = useState(false);

  useEffect(() => {
    if (durdu || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setSecili((s) => (s + 1) % yapraklar.length), 2600);
    return () => clearInterval(t);
  }, [durdu, yapraklar.length]);

  const y = yapraklar[secili]!;
  return (
    <div className="demo" onMouseEnter={() => setDurdu(true)} onMouseLeave={() => setDurdu(false)}>
      <div className="cicek-buyuk" role="group" aria-label={`Çiçek: ${kalip} kalıbı ve ${yapraklar.length} yaprak`}>
        {yapraklar.map((p, i) => (
          <button
            key={p.kelime}
            type="button"
            lang="en"
            className={`tac${i === secili ? " secili" : ""}`}
            style={{ "--a": `${(360 / yapraklar.length) * i - 90}deg`, "--i": i } as React.CSSProperties}
            onClick={() => {
              setSecili(i);
              setDurdu(true);
            }}
            aria-pressed={i === secili}
            aria-label={`${kalip} ${p.kelime}`}
          ></button>
        ))}
        {yapraklar.map((p, i) => (
          <span
            key={p.kelime}
            lang="en"
            aria-hidden
            className={`tac-yazi${i === secili ? " secili" : ""}`}
            style={{ "--a": `${(360 / yapraklar.length) * i - 90}deg` } as React.CSSProperties}
          >
            <span>{p.kelime}</span>
          </span>
        ))}
        <span className="gobek" lang="en">
          {kalip}
        </span>
      </div>
      <div className="demo-cumle" aria-live="polite">
        <span key={y.kelime} className="demo-cumle-ic">
          <b lang="en">
            {kalip} {y.kelime}
          </b>
          <small>{y.ceviri}</small>
        </span>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";

/** Bağımlılıksız SVG grafikler: ince işaretler, sade eksen, üzerine gelince ipucu, tablo görünümü. */

const G = 640;
const Y = 220;
const SOL = 40;
const ALT = 24;
const UST = 10;

function yuvarlakUst(n: number) {
  if (n <= 4) return 4;
  const us = 10 ** Math.floor(Math.log10(n));
  const adim = [1, 2, 2.5, 5, 10].find((a) => a * us >= n / 4)! * us;
  return Math.ceil(n / adim) * adim;
}

const fmt = (n: number) => n.toLocaleString("tr-TR", { maximumFractionDigits: 1 });

function Eksen({ ust, etiketler }: { ust: number; etiketler: string[] }) {
  const n = etiketler.length;
  const atla = Math.max(1, Math.ceil(n / 8));
  const genislik = (G - SOL) / Math.max(1, n);
  return (
    <>
      {[0, 0.25, 0.5, 0.75, 1].map((o) => {
        const y = UST + (Y - UST - ALT) * (1 - o);
        return (
          <g key={o}>
            <line className="izgara" x1={SOL} x2={G} y1={y} y2={y} />
            <text className="eksen" x={SOL - 6} y={y + 3} textAnchor="end">
              {fmt(ust * o)}
            </text>
          </g>
        );
      })}
      {etiketler.map((e, i) =>
        i % atla === 0 ? (
          <text key={i} className="eksen" x={SOL + genislik * (i + 0.5)} y={Y - 6} textAnchor="middle">
            {e}
          </text>
        ) : null,
      )}
    </>
  );
}

function TabloGorunumu({ basliklar, satirlar }: { basliklar: string[]; satirlar: (string | number)[][] }) {
  return (
    <details className="adm-tablo-gor">
      <summary>Tablo olarak göster</summary>
      <div className="adm-tablo-kap" style={{ marginTop: 8, maxHeight: 260, overflowY: "auto" }}>
        <table className="adm-tablo">
          <thead>
            <tr>
              {basliklar.map((b) => (
                <th key={b}>{b}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {satirlar.map((s, i) => (
              <tr key={i}>
                {s.map((h, j) => (
                  <td key={j} className={j ? "sag" : ""}>
                    {typeof h === "number" ? fmt(h) : h}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export function CubukGrafik({
  veri,
  renk = "#287677",
  birim = "",
}: {
  veri: { etiket: string; deger: number }[];
  renk?: string;
  birim?: string;
}) {
  const [secili, setSecili] = useState<number | null>(null);
  const ust = yuvarlakUst(Math.max(0, ...veri.map((v) => v.deger)));
  const n = Math.max(1, veri.length);
  const gen = (G - SOL) / n;
  const cubuk = Math.max(2, Math.min(28, gen - 2));
  const yuk = Y - UST - ALT;
  return (
    <div className="adm-grafik" onMouseLeave={() => setSecili(null)}>
      <svg viewBox={`0 0 ${G} ${Y}`} role="img" aria-label={`Çubuk grafik, ${veri.length} değer`}>
        <Eksen ust={ust} etiketler={veri.map((v) => v.etiket)} />
        {veri.map((v, i) => {
          const h = ust ? (v.deger / ust) * yuk : 0;
          const x = SOL + gen * i + (gen - cubuk) / 2;
          const y = UST + yuk - h;
          const r = Math.min(4, h, cubuk / 2);
          return (
            <g key={i}>
              {h > 0 && (
                <path
                  d={`M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + cubuk - r} Q${x + cubuk},${y} ${x + cubuk},${y + r} V${y + h} Z`}
                  fill={renk}
                  opacity={secili === null || secili === i ? 1 : 0.45}
                />
              )}
              <rect
                x={SOL + gen * i}
                y={UST}
                width={gen}
                height={yuk}
                fill="transparent"
                onMouseEnter={() => setSecili(i)}
                onFocus={() => setSecili(i)}
              />
            </g>
          );
        })}
      </svg>
      {secili !== null && veri[secili] && (
        <div
          className="adm-ipucu"
          style={{
            left: `${((SOL + gen * (secili + 0.5)) / G) * 100}%`,
            top: `${((UST + yuk - (ust ? (veri[secili]!.deger / ust) * yuk : 0)) / Y) * 100}%`,
          }}
        >
          {veri[secili]!.etiket}: <b>{fmt(veri[secili]!.deger)}</b> {birim}
        </div>
      )}
      <TabloGorunumu basliklar={["Dönem", birim || "Değer"]} satirlar={veri.map((v) => [v.etiket, v.deger])} />
    </div>
  );
}

export function CizgiGrafik({
  etiketler,
  seriler,
  birim = "",
}: {
  etiketler: string[];
  seriler: { ad: string; renk: string; degerler: number[] }[];
  birim?: string;
}) {
  const [secili, setSecili] = useState<number | null>(null);
  const ust = yuvarlakUst(Math.max(0, ...seriler.flatMap((s) => s.degerler)));
  const n = Math.max(1, etiketler.length);
  const gen = (G - SOL) / n;
  const yuk = Y - UST - ALT;
  const x = (i: number) => SOL + gen * (i + 0.5);
  const y = (v: number) => UST + yuk - (ust ? (v / ust) * yuk : 0);
  return (
    <div className="adm-grafik" onMouseLeave={() => setSecili(null)}>
      <svg viewBox={`0 0 ${G} ${Y}`} role="img" aria-label={`Çizgi grafik: ${seriler.map((s) => s.ad).join(", ")}`}>
        <Eksen ust={ust} etiketler={etiketler} />
        {secili !== null && <line x1={x(secili)} x2={x(secili)} y1={UST} y2={UST + yuk} stroke="#b9cbce" />}
        {seriler.map((s) => (
          <g key={s.ad}>
            <polyline
              fill="none"
              stroke={s.renk}
              strokeWidth={2}
              strokeLinejoin="round"
              points={s.degerler.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
            />
            {secili !== null && s.degerler[secili] !== undefined && (
              <circle cx={x(secili)} cy={y(s.degerler[secili]!)} r={4} fill={s.renk} stroke="#fff" strokeWidth={2} />
            )}
            {etiketler.length === 1 && <circle cx={x(0)} cy={y(s.degerler[0] ?? 0)} r={4} fill={s.renk} />}
          </g>
        ))}
        {etiketler.map((_, i) => (
          <rect
            key={i}
            x={SOL + gen * i}
            y={UST}
            width={gen}
            height={yuk}
            fill="transparent"
            onMouseEnter={() => setSecili(i)}
          />
        ))}
      </svg>
      {secili !== null && (
        <div
          className="adm-ipucu"
          style={{
            left: `${(x(secili) / G) * 100}%`,
            top: `${(y(Math.max(...seriler.map((s) => s.degerler[secili] ?? 0))) / Y) * 100}%`,
          }}
        >
          <div>{etiketler[secili]}</div>
          {seriler.map((s) => (
            <div key={s.ad}>
              <span style={{ color: s.renk }}>●</span> {s.ad}: <b>{fmt(s.degerler[secili] ?? 0)}</b> {birim}
            </div>
          ))}
        </div>
      )}
      {seriler.length > 1 && (
        <div className="adm-lejant">
          {seriler.map((s) => (
            <span key={s.ad}>
              <i style={{ background: s.renk }} />
              {s.ad}
            </span>
          ))}
        </div>
      )}
      <TabloGorunumu
        basliklar={["Dönem", ...seriler.map((s) => s.ad)]}
        satirlar={etiketler.map((e, i) => [e, ...seriler.map((s) => s.degerler[i] ?? 0)])}
      />
    </div>
  );
}

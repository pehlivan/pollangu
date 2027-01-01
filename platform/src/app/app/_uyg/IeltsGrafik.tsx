"use client";

import { useState } from "react";
import type { AkademikGrafik } from "@/lib/sinav/ieltsAcademic";

/*
 * IELTS Academic Task 1 grafikleri: kütüphanesiz SVG (çizgi, sütun, tablo, pasta, süreç). Renkler uygulamanın
 * paletinden; seriler yalnız renge dayanmaz (çizgide nokta şekli ve kesikli çizgi, sütunda desen ve doğrudan
 * değer, pastada doğrudan yüzde). Altında "Veriyi tablo olarak gör". Aynı bileşen Yaz, Grafik Turu ve geri
 * bildirimde kullanılır; `vurgu` bir seri/satır/dilim adını kısa süre öne çıkarır.
 */

const RENK = ["#D9507C", "#12B3AE", "#C9861A", "#46636C"] as const;
const DESEN = ["", "ig-desen-1", "ig-desen-2", "ig-desen-3"] as const;
const SEKIL = ["daire", "kare", "ucgen", "elmas"] as const;
const renk = (i: number) => RENK[i % RENK.length]!;

const sayi = (n: number) => n.toLocaleString("en-GB");

function Isaret({ x, y, i }: { x: number; y: number; i: number }) {
  const s = SEKIL[i % SEKIL.length];
  const r = 4.5;
  if (s === "kare") return <rect x={x - r} y={y - r} width={r * 2} height={r * 2} fill={renk(i)} />;
  if (s === "ucgen")
    return <polygon points={`${x},${y - r - 1} ${x + r + 1},${y + r} ${x - r - 1},${y + r}`} fill={renk(i)} />;
  if (s === "elmas")
    return (
      <polygon points={`${x},${y - r - 1} ${x + r + 1},${y} ${x},${y + r + 1} ${x - r - 1},${y}`} fill={renk(i)} />
    );
  return <circle cx={x} cy={y} r={r} fill={renk(i)} />;
}

/** Eksen için "güzel" üst sınır ve adım. */
function olcek(enBuyuk: number): { ust: number; adim: number } {
  const kaba = enBuyuk / 5;
  const us = 10 ** Math.floor(Math.log10(kaba || 1));
  const adim = [1, 2, 2.5, 5, 10].map((k) => k * us).find((a) => a >= kaba) ?? us * 10;
  return { ust: Math.ceil(enBuyuk / adim) * adim, adim };
}

const G = 360;
const Y = 230;
const PAY = { sol: 44, sag: 12, ust: 14, alt: 30 };

function Eksen({ ust, adim, birim }: { ust: number; adim: number; birim: string }) {
  const ciz = [];
  for (let v = 0; v <= ust + 1e-9; v += adim) {
    const y = PAY.ust + (1 - v / ust) * (Y - PAY.ust - PAY.alt);
    ciz.push(
      <g key={v}>
        <line x1={PAY.sol} x2={G - PAY.sag} y1={y} y2={y} className="ig-izgara" />
        <text x={PAY.sol - 6} y={y + 4} textAnchor="end" className="ig-etiket">
          {sayi(v)}
        </text>
      </g>,
    );
  }
  return (
    <>
      {ciz}
      <text x={4} y={10} className="ig-etiket ig-birim">
        {birim}
      </text>
    </>
  );
}

function Aciklama({ adlar, cizgi, vurgu }: { adlar: string[]; cizgi?: boolean; vurgu?: string }) {
  return (
    <ul className="ig-aciklama" aria-hidden>
      {adlar.map((a, i) => (
        <li key={a} className={vurgu && vurgu !== a ? "soluk" : ""}>
          <svg width="26" height="12" viewBox="0 0 26 12">
            {cizgi ? (
              <>
                <line
                  x1="1"
                  x2="25"
                  y1="6"
                  y2="6"
                  stroke={renk(i)}
                  strokeWidth="2.5"
                  strokeDasharray={i ? `${6 - i} 3` : undefined}
                />
                <Isaret x={13} y={6} i={i} />
              </>
            ) : (
              <>
                <rect x="4" y="1" width="18" height="10" fill={renk(i)} />
                {DESEN[i % DESEN.length] && (
                  <rect x="4" y="1" width="18" height="10" fill={`url(#${DESEN[i % DESEN.length]})`} />
                )}
              </>
            )}
          </svg>
          <span lang="en">{a}</span>
        </li>
      ))}
    </ul>
  );
}

const Desenler = () => (
  <defs>
    <pattern id="ig-desen-1" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="6" stroke="#fff" strokeWidth="2" opacity="0.55" />
    </pattern>
    <pattern id="ig-desen-2" width="5" height="5" patternUnits="userSpaceOnUse">
      <circle cx="2.5" cy="2.5" r="1.1" fill="#fff" opacity="0.6" />
    </pattern>
    <pattern id="ig-desen-3" width="6" height="6" patternUnits="userSpaceOnUse">
      <line x1="0" y1="3" x2="6" y2="3" stroke="#fff" strokeWidth="1.6" opacity="0.55" />
    </pattern>
  </defs>
);

function Cizgi({ g, vurgu }: { g: Extract<AkademikGrafik, { tur: "line" }>; vurgu?: string }) {
  const enBuyuk = Math.max(...g.seriler.flatMap(([, d]) => d.filter((x): x is number => x !== null)));
  const { ust, adim } = olcek(enBuyuk);
  const xx = (i: number) => PAY.sol + 14 + (i / (g.x.length - 1)) * (G - PAY.sol - PAY.sag - 28);
  const yy = (v: number) => PAY.ust + (1 - v / ust) * (Y - PAY.ust - PAY.alt);
  return (
    <>
      <svg viewBox={`0 0 ${G} ${Y}`} className="ig-svg" aria-hidden>
        <Eksen ust={ust} adim={adim} birim={g.birim} />
        {g.x.map((x, i) => (
          <text key={x} x={xx(i)} y={Y - 10} textAnchor="middle" className="ig-etiket">
            {x}
          </text>
        ))}
        {g.seriler.map(([ad, d], si) => {
          const noktalar = d.flatMap((v, i) => (v === null ? [] : [[xx(i), yy(v)] as const]));
          return (
            <g key={ad} className={vurgu && vurgu !== ad ? "soluk" : vurgu === ad ? "vurgu" : ""}>
              <polyline
                points={noktalar.map((p) => p.join(",")).join(" ")}
                fill="none"
                stroke={renk(si)}
                strokeWidth={vurgu === ad ? 3.5 : 2.5}
                strokeDasharray={si ? `${7 - si * 2} 4` : undefined}
              />
              {noktalar.map(([x, y], i) => (
                <Isaret key={i} x={x} y={y} i={si} />
              ))}
            </g>
          );
        })}
      </svg>
      <Aciklama adlar={g.seriler.map(([a]) => a)} cizgi vurgu={vurgu} />
    </>
  );
}

function Sutun({ g, vurgu }: { g: Extract<AkademikGrafik, { tur: "bar" }>; vurgu?: string }) {
  const enBuyuk = Math.max(...g.seriler.flatMap(([, d]) => d.filter((x): x is number => x !== null)));
  const { ust, adim } = olcek(enBuyuk);
  const alan = G - PAY.sol - PAY.sag;
  const grupG = alan / g.x.length;
  const sutunG = (grupG * 0.78) / g.seriler.length;
  const yy = (v: number) => PAY.ust + (1 - v / ust) * (Y - PAY.ust - PAY.alt);
  return (
    <>
      <svg viewBox={`0 0 ${G} ${Y}`} className="ig-svg" aria-hidden>
        <Desenler />
        <Eksen ust={ust} adim={adim} birim={g.birim} />
        {g.x.map((x, i) => (
          <text key={x} x={PAY.sol + grupG * (i + 0.5)} y={Y - 10} textAnchor="middle" className="ig-etiket" lang="en">
            {x}
          </text>
        ))}
        {g.seriler.map(([ad, d], si) => (
          <g key={ad} className={vurgu && vurgu !== ad ? "soluk" : ""}>
            {d.map((v, i) => {
              if (v === null) return null;
              const x = PAY.sol + grupG * i + grupG * 0.11 + sutunG * si;
              const y = yy(v);
              const h = Y - PAY.alt - y;
              const desen = DESEN[si % DESEN.length];
              return (
                <g key={i}>
                  <rect x={x} y={y} width={sutunG - 2} height={h} fill={renk(si)} rx="2" />
                  {desen && <rect x={x} y={y} width={sutunG - 2} height={h} fill={`url(#${desen})`} />}
                  <text x={x + (sutunG - 2) / 2} y={y - 3} textAnchor="middle" className="ig-deger">
                    {sayi(v)}
                  </text>
                </g>
              );
            })}
          </g>
        ))}
      </svg>
      <Aciklama adlar={g.seriler.map(([a]) => a)} vurgu={vurgu} />
    </>
  );
}

function Pasta({ g, vurgu }: { g: Extract<AkademikGrafik, { tur: "pie" }>; vurgu?: string }) {
  const adlar = [...new Set(g.grafikler.flatMap(([, d]) => d.map(([a]) => a)))];
  const R = 62;
  return (
    <>
      <div className="ig-pastalar">
        {g.grafikler.map(([baslik, dilimler]) => {
          let aci = -Math.PI / 2;
          return (
            <figure key={baslik} className="ig-pasta">
              <svg viewBox="-90 -80 180 160" className="ig-svg" aria-hidden>
                <Desenler />
                {dilimler.map(([ad, y]) => {
                  const i = adlar.indexOf(ad);
                  const a0 = aci;
                  const a1 = aci + (y / 100) * Math.PI * 2;
                  aci = a1;
                  const buyuk = a1 - a0 > Math.PI ? 1 : 0;
                  const p = (a: number, r = R) => `${Math.cos(a) * r},${Math.sin(a) * r}`;
                  const d = `M0,0 L${p(a0)} A${R},${R} 0 ${buyuk} 1 ${p(a1)} Z`;
                  const orta = (a0 + a1) / 2;
                  const desen = DESEN[i % DESEN.length];
                  return (
                    <g key={ad} className={vurgu && vurgu !== ad ? "soluk" : ""}>
                      <path d={d} fill={renk(i)} stroke="#fff" strokeWidth="1.5" />
                      {desen && <path d={d} fill={`url(#${desen})`} />}
                      <text
                        x={Math.cos(orta) * (R + 13)}
                        y={Math.sin(orta) * (R + 13) + 4}
                        textAnchor="middle"
                        className="ig-deger"
                      >
                        {y}%
                      </text>
                    </g>
                  );
                })}
              </svg>
              <figcaption>{baslik}</figcaption>
            </figure>
          );
        })}
      </div>
      <Aciklama adlar={adlar} vurgu={vurgu} />
    </>
  );
}

function Surec({ g }: { g: Extract<AkademikGrafik, { tur: "process" }> }) {
  return (
    <div className="ig-surec" lang="en">
      <ol>
        {g.adimlar.map((a, i) => (
          <li key={i}>
            <span className="ig-no" aria-hidden>
              {i + 1}
            </span>
            {a}
          </li>
        ))}
      </ol>
      {g.ek && <p className="ig-ek">{g.ek}</p>}
    </div>
  );
}

function Tablo({ g, vurgu }: { g: AkademikGrafik; vurgu?: string }) {
  if (g.tur === "process") return null;
  let bas: string[];
  let satirlar: (string | number | null)[][];
  if (g.tur === "table") {
    bas = g.kolonlar;
    satirlar = g.satirlar;
  } else if (g.tur === "pie") {
    const adlar = [...new Set(g.grafikler.flatMap(([, d]) => d.map(([a]) => a)))];
    bas = ["", ...g.grafikler.map(([b]) => `${b} (%)`)];
    satirlar = adlar.map((a) => [a, ...g.grafikler.map(([, d]) => d.find(([x]) => x === a)?.[1] ?? null)]);
  } else {
    bas = ["", ...g.x.map(String)];
    satirlar = g.seriler.map(([a, d]) => [a, ...d]);
  }
  return (
    <div className="ig-tablo-kap">
      <table className="ig-tablo" lang="en">
        <thead>
          <tr>
            {bas.map((b, i) => (
              <th key={i} scope="col">
                {b}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {satirlar.map((r) => (
            <tr key={String(r[0])} className={`${r[0] === "Total" ? "toplam" : ""}${vurgu === r[0] ? " vurgu" : ""}`}>
              <th scope="row">{r[0]}</th>
              {r.slice(1).map((v, i) => (
                <td key={i}>{v === null ? "–" : typeof v === "number" ? sayi(v) : v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {"birim" in g && <small className="ig-birim-alt">Birim: {g.birim}</small>}
    </div>
  );
}

export function IeltsGrafik({ grafik, baslik, vurgu }: { grafik: AkademikGrafik; baslik: string; vurgu?: string }) {
  const [tablo, setTablo] = useState(false);
  const g = grafik;
  return (
    <figure className="ig-grafik" role="img" aria-label={baslik} data-testid={`ielts-grafik-${g.tur}`}>
      {g.tur === "table" ? (
        <Tablo g={g} vurgu={vurgu} />
      ) : g.tur === "process" ? (
        <Surec g={g} />
      ) : tablo ? (
        <Tablo g={g} vurgu={vurgu} />
      ) : g.tur === "line" ? (
        <Cizgi g={g} vurgu={vurgu} />
      ) : g.tur === "bar" ? (
        <Sutun g={g} vurgu={vurgu} />
      ) : (
        <Pasta g={g} vurgu={vurgu} />
      )}
      {g.tur !== "table" && g.tur !== "process" && (
        <button
          className="sb-hatirla ig-tablo-dugme"
          onClick={() => setTablo((t) => !t)}
          data-testid="ielts-grafik-tablo"
        >
          {tablo ? "Grafiği gör" : "Veriyi tablo olarak gör"}
        </button>
      )}
    </figure>
  );
}

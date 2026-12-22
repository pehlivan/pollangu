"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Yaprak } from "./CicekDemo";
import { YaprakDugme } from "./YaprakDugme";

/** Karıştırma: tohumlu, sunucu ve istemcide aynı sırayı verir (hidrasyon uyuşmazlığı olmasın). */
function karistir<T>(dizi: T[], tohum: number): T[] {
  const a = [...dizi];
  let s = tohum;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function soyle(metin: string) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(metin);
    u.lang = "en-US";
    u.rate = 0.9;
    speechSynthesis.speak(u);
  } catch {
    /* ses yoksa sessiz devam */
  }
}

/**
 * Tanıtım sayfasındaki deneme oyunu: Türkçesi verilen cümle için çimdeki doğru yaprağa dokun,
 * yaprak çiçeğe yerleşsin. Sekizi de dolunca çiçek açar.
 */
export function MiniOyun({ kalip, yapraklar }: { kalip: string; yapraklar: Yaprak[] }) {
  const [tur, setTur] = useState(0);
  const sira = useMemo(() => karistir(yapraklar, 7 + tur * 13), [yapraklar, tur]);
  const [biten, setBiten] = useState<string[]>([]);
  const [yanlis, setYanlis] = useState<string | null>(null);
  const [ses, setSes] = useState(true);

  const hedef = sira.find((y) => !biten.includes(y.kelime));
  const bitti = !hedef;
  const xp = biten.length * 10;

  function sec(y: Yaprak) {
    if (!hedef) return;
    if (y.kelime === hedef.kelime) {
      setBiten((b) => [...b, y.kelime]);
      setYanlis(null);
      if (ses) soyle(`${kalip} ${y.kelime}`);
    } else {
      setYanlis(y.kelime);
      setTimeout(() => setYanlis(null), 500);
    }
  }

  return (
    <div className={`oyun${bitti ? " oyun-bitti" : ""}`}>
      <div className="oyun-ust">
        <div
          className="oyun-ilerleme"
          role="progressbar"
          aria-label="Yapraklar"
          aria-valuemin={0}
          aria-valuemax={yapraklar.length}
          aria-valuenow={biten.length}
          aria-valuetext={`${biten.length} / ${yapraklar.length} yaprak`}
        >
          <i style={{ width: `${(biten.length / yapraklar.length) * 100}%` }} />
        </div>
        <span className="oyun-xp">☀️ {xp} XP</span>
        <button
          type="button"
          className="oyun-ses"
          onClick={() => setSes((s) => !s)}
          aria-label={ses ? "Sesi kapat" : "Sesi aç"}
        >
          {ses ? "🔊" : "🔈"}
        </button>
      </div>

      <div className="oyun-alan">
        <div className="cicek-oyun" aria-hidden>
          {yapraklar.map((p, i) => {
            const dolu = biten.includes(p.kelime);
            return (
              <span
                key={p.kelime}
                lang="en"
                className={`tac${dolu ? " dolu" : " bos"}`}
                style={{ "--a": `${(360 / yapraklar.length) * i - 90}deg` } as React.CSSProperties}
              />
            );
          })}
          {yapraklar.map((p, i) =>
            biten.includes(p.kelime) ? (
              <span
                key={p.kelime}
                lang="en"
                className="tac-yazi"
                style={{ "--a": `${(360 / yapraklar.length) * i - 90}deg` } as React.CSSProperties}
              >
                <span>{p.kelime}</span>
              </span>
            ) : null,
          )}
          <span className="gobek" lang="en">
            {kalip}
          </span>
          {bitti && (
            <span className="konfeti" aria-hidden>
              {Array.from({ length: 18 }, (_, i) => (
                <i key={i} style={{ "--k": i } as React.CSSProperties} />
              ))}
            </span>
          )}
        </div>

        <div className="oyun-yan">
          {bitti ? (
            <div className="oyun-sonuc" role="status">
              <p className="font-marka text-4xl text-murekkep">Çiçeğin açtı! 🌸</p>
              <p className="mt-2 text-lg text-murekkep2">
                {yapraklar.length} cümle kurdun, {xp} XP topladın. Uygulamada seni 376 çiçek daha bekliyor.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3 md:justify-start">
                <YaprakDugme href="/app">Bahçeme git</YaprakDugme>
                <button
                  type="button"
                  className="dugme-cizgi"
                  onClick={() => {
                    setBiten([]);
                    setTur((t) => t + 1);
                  }}
                >
                  Tekrar oyna
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="oyun-ipucu">Bu cümleyi kur:</p>
              <p key={hedef.kelime} className="oyun-hedef">
                {hedef.ceviri}
              </p>
              <p className="oyun-ipucu mt-2">Çimdeki doğru yaprağa dokun.</p>
            </>
          )}
        </div>
      </div>

      <div className="oyun-cimen">
        <div className="pinler" role="group" aria-label="Yapraklar">
          {sira.map((y) =>
            biten.includes(y.kelime) ? (
              <span key={y.kelime} className="pin pin-gitti" aria-hidden />
            ) : (
              <button
                key={y.kelime}
                type="button"
                lang="en"
                className={`pin${yanlis === y.kelime ? " pin-yanlis" : ""}`}
                onClick={() => sec(y)}
              >
                <span>{y.kelime}</span>
              </button>
            ),
          )}
        </div>
        {!bitti && (
          <p className="relative mt-6 text-center text-sm text-murekkep2">
            Gerçek uygulamada bunu yazarak, dinleyerek ve konuşarak da yapabilirsin.{" "}
            <Link href="/app" className="underline">
              Uygulamaya geç
            </Link>
          </p>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {bitti ? "Çiçek tamamlandı" : yanlis ? "Yanlış yaprak, tekrar dene" : ""}
      </p>
    </div>
  );
}

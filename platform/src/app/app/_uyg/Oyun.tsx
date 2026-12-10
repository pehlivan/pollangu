"use client";

import Image from "next/image";
import { use, useEffect, useRef, useState, type DragEvent } from "react";
import { grupBasligi, ilerlemeAnahtari, tamCumle } from "@/lib/icerik/yardimci";
import type { PaketIskeleti, Seviye } from "@/lib/icerik/sema";
import { cevapDogruMu } from "@/lib/ogrenme/cevap";
import { kalipAcikMi } from "@/lib/ogrenme/ilerleme";
import type { Beceri, Kayit } from "@/lib/uygulama/kayit";
import { karistir, satirlaraBol, SES_DILLERI, yaprakSirasi } from "@/lib/uygulama/yardimci";
import { dogruCevap, guncelle } from "./depo";
import { dinle, soyle, tanimaSinifi } from "./ses";

/** Her doğru cevap, beceriden bağımsız olarak aynı XP'yi verir. */
export const CEVAP_XP = 10;
/** Yazma/konuşmada bu kadar yanlıştan sonra doğru cümle gösterilir, yaprak XP'siz açılır. */
const DENEME_HAKKI = 2;

const BECERI_ADLARI: [Beceri, string][] = [
  ["reading", "Okuma"],
  ["listening", "Dinleme"],
  ["writing", "Yazma"],
  ["speaking", "Konuşma"],
];

const ALT_BASLIK: Record<Beceri, string> = {
  reading: "Yaprağı sürükleyip çiçeğe bırak veya dokunarak seç",
  listening: "Cümleyi dinle, doğru kelimeyi seç",
  writing: "Türkçesini görüp cümleyi kendin yaz",
  speaking: "Türkçesini görüp cümleyi sesli söyle",
};

type Geri = { ok: boolean; s: string; m: string; xp?: number };

type Props = {
  paket: PaketIskeleti;
  kayit: Kayit;
  sv: number;
  k: number;
  /** İlk (tohum) çiçeği: bitince tebrik ekranına geçilir. */
  ilk?: boolean;
  onIlkBitti: () => void;
  onCicek: (k: number) => void;
  onSeviye: () => void;
};

/** Seviye içeriği (çevirilerle) seviye başına bir kez indirilir ve saklanır. */
const seviyeOnbellegi = new Map<string, Promise<Seviye>>();
function seviyeYukle(paket: PaketIskeleti, sv: number): Promise<Seviye> {
  const yol = `/icerik/${paket.kaynakDil}-${paket.hedefDil}/${sv}`;
  let s = seviyeOnbellegi.get(yol);
  if (!s) {
    s = fetch(yol).then((r) => {
      if (!r.ok) throw new Error(`İçerik yüklenemedi (${r.status})`);
      return r.json() as Promise<Seviye>;
    });
    s.catch(() => seviyeOnbellegi.delete(yol));
    seviyeOnbellegi.set(yol, s);
  }
  return s;
}

/** Seviye içeriğini bekler (Suspense), sonra oyunu açar. */
export function OyunYukleyici(p: Props) {
  const seviye = use(seviyeYukle(p.paket, p.sv));
  return <Oyun {...p} seviye={seviye} />;
}

function Oyun({ paket, seviye, kayit, sv, k, ilk, onIlkBitti, onCicek, onSeviye }: Props & { seviye: Seviye }) {
  const kalip = seviye.kaliplar[k]!;
  const ogeler = kalip.ogeler;
  const dil = paket.hedefDil;
  const ses = SES_DILLERI[dil] ?? dil;
  const uzun = ogeler.some((o) => o.kelime.length > 12);
  const N = ogeler.length;

  const [sira] = useState(() => karistir(ogeler.map((_, i) => i)));
  const [slot] = useState(() => yaprakSirasi(N));
  const [idx, setIdx] = useState(0);
  const [acilan, setAcilan] = useState<number[]>([]);
  const [mod, setMod] = useState<Beceri>(() =>
    kayit.mode === "speaking" && !tanimaSinifi() ? "reading" : (kayit.mode ?? "reading"),
  );
  const [geri, setGeri] = useState<Geri | null>(null);
  const [deneme, setDeneme] = useState(0);
  const [kazanc, setKazanc] = useState(0);
  const [bitti, setBitti] = useState(false);
  const [yanlis, setYanlis] = useState<number | null>(null);
  const kilit = useRef(false);
  const girdi = useRef<HTMLInputElement>(null);
  const zamanlayicilar = useRef<number[]>([]);

  const sonra = (f: () => void, ms: number) => zamanlayicilar.current.push(window.setTimeout(f, ms));
  useEffect(() => () => zamanlayicilar.current.forEach(clearTimeout), []);

  // Son oynanan çiçeği hatırla ("Çiçek" sekmesi buradan devam eder).
  useEffect(() => guncelle((x) => ({ ...x, last: { lv: sv, k } })), [sv, k]);

  const bitmedi = idx < N;
  const simdiki = ogeler[sira[Math.min(idx, N - 1)]!]!;
  const cumle = tamCumle(kalip, simdiki);
  const dinlet = () => soyle(cumle, ses);

  const yaprakAc = (dogru: boolean) => {
    const i = sira[idx]!;
    const o = ogeler[i]!;
    const tam = tamCumle(kalip, o);
    setAcilan((a) => [...a, i]);
    setIdx(idx + 1);
    setDeneme(0);
    kilit.current = false;
    if (dogru) {
      dogruCevap(ilerlemeAnahtari(sv, kalip, o), CEVAP_XP);
      setKazanc((g) => g + CEVAP_XP);
      if (kayit.auto !== false) soyle(tam, ses);
      setGeri({ ok: true, s: tam, m: o.ceviri, xp: CEVAP_XP });
    } else setGeri({ ok: false, s: tam, m: "Doğrusu bu. Bir sonraki yaprağa geçelim." });
    if (idx + 1 >= N)
      sonra(() => {
        if (ilk) {
          guncelle((x) => ({ ...x, seeded: 1 }));
          onIlkBitti();
        } else setBitti(true);
      }, 1700);
  };

  const sec = (i: number) => {
    if (kilit.current || !bitmedi || mod === "writing" || mod === "speaking") return;
    if (acilan.includes(i)) return;
    if (i === sira[idx]) yaprakAc(true);
    else {
      setGeri({ ok: false, s: "", m: "Bu değil, tekrar dene." });
      setYanlis(i);
      sonra(() => setYanlis(null), 400);
    }
  };

  const yanlisCevap = () => {
    if (deneme + 1 >= DENEME_HAKKI) return yaprakAc(false);
    setDeneme(deneme + 1);
    setGeri({ ok: false, s: "", m: "Neredeyse! Bir kez daha dene." });
  };

  const kontrol = () => {
    if (kilit.current) return;
    if (cevapDogruMu(girdi.current?.value ?? "", cumle)) {
      kilit.current = true;
      yaprakAc(true);
    } else yanlisCevap();
  };

  const konus = () => {
    if (kilit.current) return;
    setGeri({ ok: true, s: "", m: "Dinliyorum…" });
    dinle(
      ses,
      (alt) => {
        if (alt.some((a) => cevapDogruMu(a, cumle, 1))) {
          kilit.current = true;
          yaprakAc(true);
        } else {
          setGeri({ ok: false, s: "", m: `Duyduğum: ${alt[0] ?? ""}` });
          yanlisCevap();
        }
      },
      () => setGeri({ ok: false, s: "", m: "Mikrofon kullanılamadı. Atla'yı dene." }),
    );
  };

  const modSec = (m: Beceri) => {
    if (m === "speaking" && !tanimaSinifi()) {
      setGeri({ ok: false, s: "", m: "Bu tarayıcı konuşma tanımayı desteklemiyor. Chrome veya Edge dene." });
      return;
    }
    setMod(m);
    guncelle((x) => ({ ...x, mode: m }));
  };

  // Dinleme modunda her yeni yaprakta cümle kendiliğinden okunur.
  useEffect(() => {
    if (mod !== "listening" || !bitmedi || bitti) return;
    const t = window.setTimeout(() => soyle(cumle, ses), 350);
    return () => clearTimeout(t);
  }, [mod, idx, bitmedi, bitti, cumle, ses]);

  // Klavye: 1-9 yaprak seçer, R cümleyi tekrar dinletir.
  const klavye = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    klavye.current = (e) => {
      if (bitti || /INPUT|TEXTAREA/.test((e.target as HTMLElement | null)?.tagName ?? "")) return;
      if (/^[1-9]$/.test(e.key)) sec(+e.key - 1);
      else if (e.key.toLowerCase() === "r") dinlet();
    };
  });
  useEffect(() => {
    const f = (e: KeyboardEvent) => klavye.current(e);
    document.addEventListener("keydown", f);
    return () => document.removeEventListener("keydown", f);
  }, []);

  if (bitti) {
    const sonraki = k + 1 < seviye.kaliplar.length && kalipAcikMi(paket, kayit, sv, k + 1);
    return (
      <div className="gwrap">
        <div className="scard">
          <div className="bigcircle" style={{ margin: "0 auto 8px" }}>
            <Image src="/img/stage-flower-3.webp" alt="" width={180} height={180} />
          </div>
          <div className="eyebrow">TEBRİKLER</div>
          <h2>Çiçek açtı!</h2>
          <p>
            <b lang={dil}>{kalip.kalip} …</b> kalıbındaki {N} yaprağı tamamladın.
          </p>
          <div className="stats" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <div className="st t1">
              <small>KAZANILAN XP</small>
              <b>+{kazanc}</b>
            </div>
            <div className="st t2">
              <small>TOPLAM XP</small>
              <b>{kayit.xp}</b>
            </div>
          </div>
          {sonraki && (
            <button className="btn" onClick={() => onCicek(k + 1)}>
              Sonraki çiçek →
            </button>
          )}
          <button className="btn pink" onClick={() => onCicek(k)}>
            Tekrar oyna
          </button>
          <button className="btn ghost" onClick={onSeviye}>
            Bahçeye dön
          </button>
        </div>
      </div>
    );
  }

  const gizli = mod === "listening" && bitmedi;
  const birak = (e: DragEvent) => {
    e.preventDefault();
    sec(+e.dataTransfer.getData("text/plain"));
  };

  return (
    <div className="gp">
      <div className="rbadge">
        {seviye.ad} • Çiçek {k + 1} / {seviye.kaliplar.length} <i>•</i> {acilan.length} / {N} Yaprak Doldu
      </div>
      <h1 className="gtitle">Fill the flower</h1>
      <p className="gsub">{ALT_BASLIK[mod]}</p>
      <div className="tcard">
        <div>
          <small>{gizli ? "DİNLE" : "HEDEF ANLAM (TÜRKÇE)"}</small>
          <p className={simdiki.ceviri.length > 38 ? "sm" : ""} data-testid="hedef">
            {!bitmedi ? "Tüm yapraklar açıldı! 🌸" : gizli ? "Cümleyi dinle ve seç" : simdiki.ceviri}
          </p>
        </div>
        <button className="lbtn" onClick={dinlet} aria-label="Dinle">
          <span className="bars">
            <i />
            <i />
            <i />
          </span>
          Listen
        </button>
      </div>
      <div className="segm" role="tablist">
        {BECERI_ADLARI.map(([m, ad]) => (
          <button
            key={m}
            className={m === mod ? "on" : ""}
            role="tab"
            aria-selected={m === mod}
            onClick={() => modSec(m)}
          >
            {ad}
          </button>
        ))}
      </div>
      <div className="flwr" onDragOver={(e) => e.preventDefault()} onDrop={birak}>
        <CicekSvg
          kalip={kalip.kalip}
          konu={grupBasligi(kalip.grup)}
          dil={dil}
          n={N}
          hedef={bitmedi ? slot[idx]! : -1}
          yapraklar={acilan.map((i, s) => ({ yer: slot[s]!, etiket: uzun ? String(i + 1) : ogeler[i]!.kelime }))}
        />
      </div>
      <div className="fcard" aria-live="polite">
        {geri && (
          <div className={`fbox ${geri.ok ? "ok" : "no"}`}>
            <div>
              <p className="ft" lang={dil}>
                {geri.s}
              </p>
              <p className="fs">{geri.m}</p>
            </div>
            {geri.xp ? <span className="xpp">+{geri.xp} XP</span> : null}
          </div>
        )}
      </div>
      <div className="meadow">
        <Image className="gedge" src="/img/grass.webp" alt="" width={760} height={60} />
        {bitmedi && mod === "writing" && (
          <div className="wpanel">
            <small>YAZMA BECERİSİ • CÜMLENİ YAZ</small>
            <p>
              Kalıp: <b lang={dil}>{kalip.kalip}</b>
            </p>
            <input
              key={idx}
              ref={girdi}
              id="in"
              className="in"
              lang={dil}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              autoFocus
              aria-label="Cümleni yaz"
              placeholder={`${kalip.kalip} …`}
              onKeyDown={(e) => e.key === "Enter" && kontrol()}
            />
            <button className="btn" onClick={kontrol}>
              Kontrol et
            </button>
          </div>
        )}
        {bitmedi && mod === "speaking" && (
          <div className="wpanel">
            <small>KONUŞMA BECERİSİ • CÜMLENİ SÖYLE</small>
            <p>Mikrofona dokun ve cümleyi sesli söyle.</p>
            <button className="btn pink" onClick={konus}>
              🎤 Söyle
            </button>
            <button className="btn ghost" onClick={() => yaprakAc(false)}>
              Atla
            </button>
          </div>
        )}
        {bitmedi && (mod === "reading" || mod === "listening") && (
          <div className={uzun ? "ccards" : "crowns"}>
            {ogeler.map((o, i) => {
              const kullanildi = acilan.includes(i);
              const w = o.kelime.length;
              const ortak = {
                key: i,
                disabled: kullanildi,
                lang: dil,
                draggable: !kullanildi,
                onClick: () => sec(i),
                onDragStart: (e: DragEvent) => e.dataTransfer.setData("text/plain", String(i)),
              };
              return uzun ? (
                <button
                  {...ortak}
                  key={i}
                  className={`ccard${kullanildi ? " used" : ""}${yanlis === i ? " wrong" : ""}`}
                >
                  <b>{i + 1}</b>
                  {o.kelime}
                </button>
              ) : (
                <button
                  {...ortak}
                  key={i}
                  className={`crown-pin${kullanildi ? " used" : ""}${yanlis === i ? " wrong" : ""}`}
                >
                  <span className="cw" style={{ fontSize: w > 8 ? ".85rem" : w > 5 ? "1.1rem" : "1.35rem" }}>
                    {o.kelime}
                  </span>
                  <span className="cn">{i + 1}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

const YAPRAK = "M 180 180 C 135 125, 132 34, 180 34 C 228 34, 225 125, 180 180 Z";

function CicekSvg(p: {
  kalip: string;
  konu: string;
  dil: string;
  n: number;
  hedef: number;
  yapraklar: { yer: number; etiket: string }[];
}) {
  const konu = (p.konu.length > 22 ? `${p.konu.slice(0, 21)}…` : p.konu).toLocaleUpperCase(p.dil);
  const c = p.kalip;
  const sz = c.length <= 8 ? 36 : c.length <= 14 ? 28 : c.length <= 24 ? 21 : c.length <= 36 ? 16 : 13;
  const satirlar = satirlaraBol(c, Math.floor(118 / (sz * 0.5)));
  const lh = sz * 1.08;
  const y0 = 172 - ((satirlar.length - 1) * lh) / 2;
  const yerde = new Map(p.yapraklar.map((y) => [y.yer, y.etiket]));
  return (
    <svg viewBox="0 0 360 360" role="img" aria-label={c}>
      {Array.from({ length: p.n }, (_, s) => {
        const a = (360 / p.n) * s;
        const etiket = yerde.get(s);
        const t = s === p.hedef;
        const rad = ((a - 90) * Math.PI) / 180;
        const lx = 180 + 112 * Math.cos(rad);
        const ly = 180 + 112 * Math.sin(rad);
        return (
          <g key={s} className={`${etiket !== undefined ? "bloomed" : ""}${t ? " tg" : ""}`}>
            <path
              d={YAPRAK}
              transform={`rotate(${a} 180 180)`}
              fill={etiket !== undefined ? "#F5829D" : t ? "#fbb5c8" : s % 2 ? "#fce5e9" : "#FBD4DE"}
              {...(t ? { stroke: "#fff6be", strokeWidth: 3 } : {})}
            />
            {etiket !== undefined ? (
              <text lang={p.dil} x={lx} y={ly} className="pt-t" fontSize={etiket.length > 7 ? 15 : 20}>
                {etiket}
              </text>
            ) : t ? (
              <text x={lx} y={ly} className="pt-q">
                ?
              </text>
            ) : null}
          </g>
        );
      })}
      <circle cx="180" cy="180" r="76" fill="#fff6be" stroke="#FDF0AA" strokeWidth="4" />
      <text lang={p.dil} textAnchor="middle" className="core-t" fontSize={sz}>
        {satirlar.map((l, i) => (
          <tspan key={i} x="180" y={(y0 + i * lh).toFixed(1)}>
            {l}
          </tspan>
        ))}
      </text>
      <text
        lang={p.dil}
        x="180"
        y={Math.max(y0 + satirlar.length * lh + 4, 208).toFixed(1)}
        textAnchor="middle"
        className="core-s"
      >
        {konu}
      </text>
    </svg>
  );
}

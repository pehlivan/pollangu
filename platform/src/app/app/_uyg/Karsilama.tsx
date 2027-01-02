"use client";

import { arayuzDili, tx } from "@/lib/arayuz/dil";
import { guncelle } from "./depo";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";

/** Hareket azaltma tercihi (sunucuda false). */
function hareketAzMi() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Karşılama kâğıdında sırayla dönen örnek cümleler (Tohum seviyesinden). */
const ORNEKLER = [
  ["I know", "Biliyorum"],
  ["I want water", "Su istiyorum"],
  ["I speak English", "İngilizce konuşuyorum"],
  ["I like music", "Müziği seviyorum"],
] as const;

/** Girişsiz kullanıcının ilk gördüğü ekran. */
export function Karsilama({
  onBasla,
  onMisafir,
  hesabimVar,
}: {
  onBasla: () => void;
  onMisafir: () => void;
  /** İkincil düğme "Misafir olarak keşfet" yerine "Hesabım var" (giriş sayfası). */
  hesabimVar?: boolean;
}) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (hareketAzMi()) return;
    const t = setInterval(() => setN((x) => (x + 1) % ORNEKLER.length), 2600);
    return () => clearInterval(t);
  }, []);
  const [en, tr] = ORNEKLER[n]!;
  const ingilizce = arayuzDili() === "en";
  return (
    <section className="krs">
      <div className="krs-metin">
        {/* Ana dili İngilizce olan Türkçe öğrenir: arayüz İngilizceye döner (dil ekranında da seçilebilir). */}
        <button
          type="button"
          className="krs-dil"
          lang={ingilizce ? "tr" : "en"}
          onClick={() => guncelle((k) => ({ ...k, native: ingilizce ? "tr" : "en" }))}
        >
          {ingilizce ? "🇹🇷 Türkçe" : "🇬🇧 English · learn Turkish"}
        </button>
        <span className="krs-etiket">{tx("hoş geldin · ücretsiz")}</span>
        <h1>
          {tx("en güzel ormanımız")} <em>{tx("seninle büyüyor.")}</em>
        </h1>
        <p>{tx("Bir cümle kalıbı, sekiz yeni kullanım. Çiçek Yöntemi ile dili ezberlemeden, kullanarak öğren.")}</p>
        <div className="krs-dugmeler">
          <button className="btn" onClick={onBasla}>
            {tx("Hemen başla")}
          </button>
          {hesabimVar ? (
            <Link className="btn ghost cerceve" href="/giris?devam=/app" data-testid="hesabim-var">
              {tx("Hesabım var")}
            </Link>
          ) : (
            <button className="btn ghost cerceve" onClick={onMisafir}>
              {tx("Misafir olarak keşfet")}
            </button>
          )}
        </div>
        <p className="krs-alt">{tx("A1 → C1 · 5 seviye · dinle, oku, yaz, konuş")}</p>
      </div>

      <div className="krs-sahne" aria-hidden>
        <div className="krs-isik" />
        <Image className="krs-ust" src="/img/scene-top.webp" alt="" width={800} height={403} priority />
        <div className="krs-kagit">
          <Image
            className="krs-cicek"
            src="/img/cicek-maskot.svg"
            unoptimized
            alt=""
            width={120}
            height={120}
            priority
          />
          <div className="krs-cumle" key={n}>
            {ingilizce ? (
              <>
                <b lang="tr">{tr}</b>
                <small lang="en">{en}</small>
              </>
            ) : (
              <>
                <b lang="en">{en}</b>
                <small>{tr}</small>
              </>
            )}
          </div>
          <div className="krs-noktalar">
            {ORNEKLER.map((_, k) => (
              <i key={k} className={k === n ? "on" : ""} />
            ))}
          </div>
        </div>
        <Image className="krs-alt-sahne" src="/img/scene-bot.webp" alt="" width={800} height={337} />
        <Image className="krs-cam" src="/img/pine.webp" alt="" width={120} height={188} />
      </div>
    </section>
  );
}

const ADIMLAR = [
  {
    img: "onb-1",
    w: 372,
    baslik: "Keşfet",
    metin: "Yeni kalıplar ve kelimeler keşfet, bir tohumdan orman yetiştir.",
    cipler: ["🌸 Her çiçekte 8 yeni cümle", "🌱 Tohumdan ormana 5 seviye"],
    renk: "#c8509b",
    zemin: "linear-gradient(160deg, #fde7ef 0%, #f6c3d6 100%)",
  },
  {
    img: "onb-2",
    w: 570,
    baslik: "Öğren",
    metin: "Kısa ve tekrarlı derslerle cümle kurmayı doğal yoldan öğren.",
    cipler: ["⏱️ Günde birkaç dakika", "🔁 Tekrarla kalıcı olur"],
    renk: "#e0607e",
    zemin: "linear-gradient(160deg, #fff8d6 0%, #ffe08a 100%)",
  },
  {
    img: "onb-3",
    w: 362,
    baslik: "Yarat",
    metin: "Yazarak, dinleyerek ve konuşarak kendi cümlelerini kur.",
    cipler: ["🎧 Dinle", "📖 Oku", "✍️ Yaz", "🎙️ Konuş"],
    renk: "#2f8a8a",
    zemin: "linear-gradient(160deg, #e3f6f1 0%, #a9dccf 100%)",
  },
] as const;

/** Keşfet · Öğren · Yarat tanıtım adımları. Kaydırma ve ← → tuşlarıyla da gezilir. */
export function Tanitim({ i, onAdim, onBitir }: { i: number; onAdim: (i: number) => void; onBitir: () => void }) {
  const a = ADIMLAR[i]!;
  const son = i === ADIMLAR.length - 1;
  // Geçiş yönü: önceki adım state'te tutulur (render sırasında ref okunmaz).
  const [onceki, setOnceki] = useState(i);
  const [yon, setYon] = useState<"ileri" | "geri">("ileri");
  if (onceki !== i) {
    setYon(i > onceki ? "ileri" : "geri");
    setOnceki(i);
  }

  const ileri = () => (son ? onBitir() : onAdim(i + 1));
  const geri = () => i > 0 && onAdim(i - 1);
  const tuslar = useRef({ ileri, geri });
  useEffect(() => {
    tuslar.current = { ileri, geri };
  });
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") tuslar.current.ileri();
      if (e.key === "ArrowLeft") tuslar.current.geri();
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);

  const basX = useRef<number | null>(null);

  return (
    <section className="tnt" style={{ "--renk": a.renk, "--zemin": a.zemin } as CSSProperties}>
      <div className="tnt-ust">
        <span className="tnt-sayac">
          {i + 1} / {ADIMLAR.length}
        </span>
        <button className="tnt-atla" onClick={onBitir}>
          {tx("Atla")}
        </button>
      </div>
      <div
        className={`tnt-kart ${yon}`}
        key={i}
        onPointerDown={(e) => (basX.current = e.clientX)}
        onPointerUp={(e) => {
          if (basX.current === null) return;
          const dx = e.clientX - basX.current;
          basX.current = null;
          if (dx < -50) ileri();
          else if (dx > 50) geri();
        }}
      >
        <div className="tnt-gorsel" aria-hidden>
          <div className="tnt-halka" />
          <i className="tnt-pirilti p1" />
          <i className="tnt-pirilti p2" />
          <i className="tnt-pirilti p3" />
          <Image src={`/img/${a.img}.webp`} alt="" width={a.w} height={720} priority draggable={false} />
        </div>
        <div className="tnt-metin">
          <span className="tnt-no">0{i + 1}</span>
          <h1>{tx(a.baslik)}</h1>
          <p>{tx(a.metin)}</p>
          <ul className="tnt-cipler">
            {a.cipler.map((c) => (
              <li key={c}>{tx(c)}</li>
            ))}
          </ul>
          <div className="tnt-cubuklar" role="tablist" aria-label={tx("Tanıtım adımları")}>
            {ADIMLAR.map((x, k) => (
              <button
                key={x.baslik}
                role="tab"
                aria-selected={k === i}
                aria-label={tx("{a}. adım: {baslik}", { a: k + 1, baslik: tx(x.baslik) })}
                className={k < i ? "gecti" : k === i ? "on" : ""}
                onClick={() => onAdim(k)}
              />
            ))}
          </div>
          <div className="tnt-dugmeler">
            {i > 0 && (
              <button className="btn ghost tnt-geri" onClick={geri}>
                {tx("← Geri")}
              </button>
            )}
            <button className="btn" onClick={ileri}>
              {son ? tx("Başla") : tx("Devam")}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Tanıtımdan sonra: hesapla mı, misafir olarak mı? */
export function GirisSecimi({ onMisafir, onGeri }: { onMisafir: () => void; onGeri: () => void }) {
  return (
    <section className="gsc">
      <span className="krs-etiket">{tx("son adım")}</span>
      <h1>{tx("Nasıl devam edelim?")}</h1>
      <p className="gsc-aciklama">
        {tx("İki yol da ücretsiz. Misafir başlasan da sonra hesap açıp ilerlemeni taşıyabilirsin.")}
      </p>
      <div className="gsc-kartlar">
        <div className="gsc-kart one">
          <span className="gsc-rozet">{tx("Önerilen")}</span>
          <div className="gsc-avatar">
            <Image src="/img/cicek-maskot.svg" unoptimized alt="" width={120} height={120} />
          </div>
          <h2>{tx("Hesapla devam et")}</h2>
          <ul>
            <li>{tx("İlerlemen her cihazda seninle")}</li>
            <li>{tx("Serin ve XP'n güvende")}</li>
            <li>{tx("Ligde sıralamana gir")}</li>
          </ul>
          <Link className="btn" href="/giris?devam=/app">
            {tx("Giriş yap")}
          </Link>
        </div>
        <div className="gsc-kart cam">
          <div className="gsc-avatar">
            <Image src="/img/stage-sprout-2.webp" alt="" width={120} height={120} />
          </div>
          <h2>{tx("Misafir olarak dene")}</h2>
          <ul>
            <li>{tx("Kayıt yok, hemen başla")}</li>
            <li>{tx("İlerlemen bu cihazda saklanır")}</li>
            <li>{tx("İstediğin zaman hesap aç")}</li>
          </ul>
          <button className="btn mint" onClick={onMisafir}>
            {tx("Misafir olarak devam et")}
          </button>
        </div>
      </div>
      <button className="btn ghost" onClick={onGeri}>
        {tx("← Tanıtıma dön")}
      </button>
    </section>
  );
}

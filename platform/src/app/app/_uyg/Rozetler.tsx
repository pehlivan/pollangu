"use client";

import { useState } from "react";
import type { PaketIskeleti } from "@/lib/icerik/sema";
import { rozetBul, rozetGorseli } from "@/lib/rozet/rozet";
import { kutlamaBasligi, rozetVerisi } from "@/lib/rozet/rozetKaydi";
import { kazanilanSayisi, rozetVitrini, type VitrinOgesi } from "@/lib/rozet/vitrin";
import type { Kayit } from "@/lib/uygulama/kayit";
import { kutlamaKapat, useKutlamalar } from "./depo";
import { konusmaKullanilamaz } from "./ses";

const tarihYaz = (t: string) =>
  new Date(`${t}T12:00:00`).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
const sayiYaz = (n: number) => n.toLocaleString("tr-TR");

/** Rozet görseli (SVG, 64–96 px). Kilitliyse gri sürüm. */
function RozetResmi({ id, kilitli, boyut }: { id: string; kilitli?: boolean; boyut: number }) {
  // SVG'ler kendi içinde boyutlanır; next/image gereksiz (optimize edilecek bir şey yok).
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={rozetGorseli(id, kilitli)} alt="" width={boyut} height={boyut} loading="lazy" />;
}

/** Profil kartı: Rozetler ekranına geçiş. */
export function RozetlerKarti({ kayit, onAc }: { kayit: Kayit; onAc: () => void }) {
  return (
    <button className="kb-profil" onClick={onAc} data-testid="rozetler-ac">
      <span className="kb-profil-ikon" aria-hidden>
        🏅
      </span>
      <span>
        <small>BADGES</small>
        <b>Rozetler</b>
      </span>
      <span className="kb-profil-say">
        <b>{kazanilanSayisi(kayit.rozet, kayit.lang || "en")}</b>
        <small>rozet</small>
      </span>
    </button>
  );
}

export function Rozetler({ paket, kayit, onGeri }: { paket: PaketIskeleti; kayit: Kayit; onGeri: () => void }) {
  const [secili, setSecili] = useState<VitrinOgesi | null>(null);
  const v = rozetVerisi(kayit, paket, new Date(), { konusmaYok: konusmaKullanilamaz() });
  const gruplar = rozetVitrini(kayit.rozet, v, kayit.lang || "en");
  return (
    <div className="rz" data-testid="rozetler">
      <div className="kb-ust">
        <button className="kb-geri" onClick={onGeri} aria-label="Profile dön">
          ←
        </button>
        <div className="kb-baslik">
          <small>BADGES</small>
          <h2>Rozetler</h2>
        </div>
        <div className="kb-ozet">
          <span className="kb-say">
            <b data-testid="rozet-toplam">{kazanilanSayisi(kayit.rozet, kayit.lang || "en")}</b>
            <small>kazanılan</small>
          </span>
        </div>
      </div>
      {gruplar.map((g) => (
        <section key={g.ad} className="rz-grup">
          <h3>{g.ad}</h3>
          <div className="rz-izgara">
            {g.ogeler.map((o) => {
              const kilitli = !o.sayi;
              return (
                <button
                  key={o.rozet.id}
                  className={`rz-oge${kilitli ? " kilitli" : ""}`}
                  onClick={() => setSecili(o)}
                  data-testid={`rozet-${o.rozet.id}`}
                  aria-label={`${o.rozet.name}${kilitli ? " (kilitli)" : ""}`}
                >
                  <span className="rz-resim">
                    <RozetResmi id={o.gorsel} kilitli={kilitli} boyut={80} />
                    {o.sayi > 1 && <i className="rz-sayi">×{o.sayi}</i>}
                  </span>
                  <b>{o.baslik}</b>
                  {o.rozet.stages && o.kademe > 0 && <small>{o.rozet.name}</small>}
                  {o.ilerleme && (
                    <span className="rz-cubuk" title={`${sayiYaz(o.ilerleme.simdi)} / ${sayiYaz(o.ilerleme.hedef)}`}>
                      <i style={{ width: `${(o.ilerleme.simdi / o.ilerleme.hedef) * 100}%` }} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      ))}
      {secili && <RozetAyrinti oge={secili} onKapat={() => setSecili(null)} />}
    </div>
  );
}

function RozetAyrinti({ oge, onKapat }: { oge: VitrinOgesi; onKapat: () => void }) {
  const b = oge.rozet;
  const kilitli = !oge.sayi;
  return (
    <div className="uyg-modal" onClick={(e) => e.target === e.currentTarget && onKapat()}>
      <div className="mc rz-mc" role="dialog" aria-modal="true" aria-label={b.name}>
        <RozetResmi id={oge.gorsel} kilitli={kilitli} boyut={96} />
        <h2>{oge.baslik}</h2>
        {b.stages && oge.kademe > 0 && (
          <p className="rz-kademe">
            {b.name} · {oge.kademe}/{b.stages.length}. kademe
          </p>
        )}
        <p>{b.desc}</p>
        <p className="rz-kural">
          <b>Nasıl kazanılır:</b> {b.ruleText}
        </p>
        {oge.ilerleme && (
          <>
            <span className="rz-cubuk genis">
              <i style={{ width: `${(oge.ilerleme.simdi / oge.ilerleme.hedef) * 100}%` }} />
            </span>
            <p className="rz-kademe">
              {sayiYaz(oge.ilerleme.simdi)} / {sayiYaz(oge.ilerleme.hedef)}
            </p>
          </>
        )}
        <p className="rz-tarih">
          {oge.tarih
            ? `${oge.sayi > 1 ? `${oge.sayi} kez kazandın · son: ` : "Kazandığın gün: "}${tarihYaz(oge.tarih)}`
            : "Henüz kazanılmadı"}
        </p>
        <button className="btn" onClick={onKapat}>
          Tamam
        </button>
      </div>
    </div>
  );
}

/** Yeni kazanılan rozetin kutlaması (sırayla, her biri ayrı). */
export function RozetKutlama() {
  const sira = useKutlamalar();
  const id = sira[0];
  if (!id) return null;
  const b = rozetBul(id);
  if (!b) return null; // kuyruğa yalnız katalogdaki rozetler girer
  const kademe = Number(id.split("@")[1]) || 0;
  return (
    <div className="uyg-modal rz-kutlama" data-testid="rozet-kutlama">
      <div className="mc rz-mc" role="dialog" aria-modal="true" aria-label="Yeni rozet">
        <small className="rz-yeni">YENİ ROZET</small>
        <span className="rz-parilti">
          <RozetResmi id={id} boyut={96} />
        </span>
        <h2>{kutlamaBasligi(id)}</h2>
        {b.stages && kademe > 0 && (
          <p className="rz-kademe">
            {b.name} · {kademe}/{b.stages.length}. kademe
          </p>
        )}
        <p>{b.desc}</p>
        <button className="btn" onClick={kutlamaKapat} autoFocus>
          {sira.length > 1 ? "Sıradaki rozet" : "Devam"}
        </button>
      </div>
    </div>
  );
}

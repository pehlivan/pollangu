"use client";

import { MADALYA_SIMGE, podyumAnahtari, podyumMetni, type Podyum } from "@/lib/lig/kutlama";
import { tx, yerel } from "@/lib/arayuz/dil";
import { useState } from "react";
import type { PaketIskeleti } from "@/lib/icerik/sema";
import { rozetBul, rozetGorseli } from "@/lib/rozet/rozet";
import { kutlamaBasligi, rozetVerisi } from "@/lib/rozet/rozetKaydi";
import { kazanilanSayisi, rozetVitrini, type VitrinOgesi } from "@/lib/rozet/vitrin";
import type { Kayit } from "@/lib/uygulama/kayit";
import type { DonemOzeti } from "@/lib/rozet/ozet";
import { kutlamaKapat, ozetGoruldu, podyumGoruldu, useKutlamalar } from "./depo";
import { konusmaKullanilamaz } from "./ses";
import { ozetKarti, rozetKarti } from "@/lib/paylasim/kart";
import { PaylasDugmesi } from "./PaylasDugmesi";
import { aniOku, rozetAniAnahtari, type Ani } from "@/lib/rozet/ani";
import { ozellikAcik } from "@/lib/ayar/ozellikler";

const tarihYaz = (t: string) =>
  new Date(`${t}T12:00:00`).toLocaleDateString(yerel(), { day: "numeric", month: "long", year: "numeric" });
const sayiYaz = (n: number) => n.toLocaleString(yerel());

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
        <small>{tx("BADGES")}</small>
        <b>{tx("Rozetler")}</b>
      </span>
      <span className="kb-profil-say">
        <b>{kazanilanSayisi(kayit.rozet, kayit.lang || "en")}</b>
        <small>{tx("rozet")}</small>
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
        <button className="kb-geri" onClick={onGeri} aria-label={tx("Profile dön")}>
          ←
        </button>
        <div className="kb-baslik">
          <small>{tx("BADGES")}</small>
          <h2>{tx("Rozetler")}</h2>
        </div>
        <div className="kb-ozet">
          <span className="kb-say">
            <b data-testid="rozet-toplam">{kazanilanSayisi(kayit.rozet, kayit.lang || "en")}</b>
            <small>{tx("kazanılan")}</small>
          </span>
        </div>
      </div>
      {gruplar.map((g) => (
        <section key={g.ad} className="rz-grup">
          <h3>{tx(g.ad)}</h3>
          <div className="rz-izgara">
            {g.ogeler.map((o) => {
              const kilitli = !o.sayi;
              return (
                <button
                  key={o.rozet.id}
                  className={`rz-oge${kilitli ? " kilitli" : ""}`}
                  onClick={() => setSecili(o)}
                  data-testid={`rozet-${o.rozet.id}`}
                  aria-label={`${tx(o.rozet.name)}${kilitli ? tx(" (kilitli)") : ""}`}
                >
                  <span className="rz-resim">
                    <RozetResmi id={o.gorsel} kilitli={kilitli} boyut={80} />
                    {o.sayi > 1 && <i className="rz-sayi">×{o.sayi}</i>}
                  </span>
                  <b>{tx(o.baslik)}</b>
                  {o.rozet.stages && o.kademe > 0 && <small>{tx(o.rozet.name)}</small>}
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
      {secili && (
        <RozetAyrinti
          oge={secili}
          ani={secili.sayi && ozellikAcik("aniMuhru") ? aniOku(kayit.rozet?.a, rozetAniAnahtari(secili.gorsel)) : null}
          onKapat={() => setSecili(null)}
        />
      )}
    </div>
  );
}

function RozetAyrinti({ oge, ani, onKapat }: { oge: VitrinOgesi; ani: Ani | null; onKapat: () => void }) {
  const b = oge.rozet;
  const kilitli = !oge.sayi;
  return (
    <div className="uyg-modal" onClick={(e) => e.target === e.currentTarget && onKapat()}>
      <div className="mc rz-mc" role="dialog" aria-modal="true" aria-label={tx(b.name)}>
        <RozetResmi id={oge.gorsel} kilitli={kilitli} boyut={96} />
        <h2>{tx(oge.baslik)}</h2>
        {b.stages && oge.kademe > 0 && (
          <p className="rz-kademe">
            {tx(b.name)} · {oge.kademe}/{b.stages.length}
            {tx(". kademe")}
          </p>
        )}
        <p>{tx(b.desc)}</p>
        <p className="rz-kural">
          <b>{tx("Nasıl kazanılır:")}</b> {tx(b.ruleText)}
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
            ? `${oge.sayi > 1 ? tx("{sayi} kez kazandın · son: ", { sayi: oge.sayi }) : tx("Kazandığın gün: ")}${tarihYaz(oge.tarih)}`
            : tx("Henüz kazanılmadı")}
        </p>
        {ani && <AniSatiri ani={ani} />}
        {!kilitli && <PaylasDugmesi kart={() => rozetKarti(oge.gorsel)} />}
        <button className="btn" onClick={onKapat}>
          {tx("Tamam")}
        </button>
      </div>
    </div>
  );
}

/** Anı mührü: o günün tarihi ve o an çalışılan cümle, tek satır. */
export function AniSatiri({ ani, kisa }: { ani: Ani; kisa?: boolean }) {
  return (
    <span className={`ani-satir${kisa ? " kisa" : ""}`} data-testid="ani-muhru">
      <span aria-hidden>🔖</span> {tarihYaz(ani.tarih)} ·{" "}
      <q lang={ani.dil} dir={ani.dil === "ar" ? "rtl" : undefined}>
        {ani.cumle}
      </q>
    </span>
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
      <div className="mc rz-mc" role="dialog" aria-modal="true" aria-label={tx("Yeni rozet")}>
        <small className="rz-yeni">{tx("YENİ ROZET")}</small>
        <span className="rz-parilti">
          <RozetResmi id={id} boyut={96} />
        </span>
        <h2>{kutlamaBasligi(id)}</h2>
        {b.stages && kademe > 0 && (
          <p className="rz-kademe">
            {tx(b.name)} · {kademe}/{b.stages.length}
            {tx(". kademe")}
          </p>
        )}
        <p>{tx(b.desc)}</p>
        <PaylasDugmesi kart={() => rozetKarti(id)} />
        <button className="btn" onClick={kutlamaKapat} autoFocus>
          {sira.length > 1 ? tx("Sıradaki rozet") : tx("Devam")}
        </button>
      </div>
    </div>
  );
}

/**
 * Geçen haftanın ilk 3'üne kişisel tebrik ("Pollangu ekibinden"). Rozet kutlamaları bitince,
 * özet kartından önce gösterilir; kapatılınca bu cihazda o hafta için bir daha çıkmaz.
 */
export function PodyumKarti({ podyum, onKapat }: { podyum: Podyum; onKapat: () => void }) {
  const sira = useKutlamalar();
  if (sira.length) return null;
  const m = podyumMetni(podyum);
  const kapat = () => {
    podyumGoruldu(podyumAnahtari(podyum.bas));
    onKapat();
  };
  return (
    <div className="uyg-modal" onClick={(e) => e.target === e.currentTarget && kapat()} data-testid="podyum-karti">
      <div className="mc rz-ozet rz-podyum" role="dialog" aria-modal="true" aria-label={m.baslik}>
        <small className="rz-yeni">{tx("POLLANGU EKİBİNDEN")}</small>
        <div className="rz-podyum-madalya" aria-hidden>
          {MADALYA_SIMGE[podyum.sira - 1]}
        </div>
        <h2>{m.baslik}</h2>
        <p data-testid="podyum-metni">{m.metin}</p>
        <p className="rz-kademe">{m.alt}</p>
        <button className="btn" onClick={kapat} autoFocus>
          {tx("Teşekkürler!")}
        </button>
      </div>
    </div>
  );
}

/**
 * Özet kartı: pazartesi geçen hafta, ayın 1'inde geçen ay. Rozet kutlamaları bitince gösterilir;
 * kapatılınca bu cihazda o dönem için bir daha çıkmaz.
 */
export function OzetKarti({ ozet, onKapat }: { ozet: DonemOzeti; onKapat: () => void }) {
  const sira = useKutlamalar();
  if (sira.length) return null;
  const kapat = () => {
    ozetGoruldu(ozet.anahtar);
    onKapat();
  };
  return (
    <div className="uyg-modal" onClick={(e) => e.target === e.currentTarget && kapat()} data-testid="ozet-karti">
      <div className="mc rz-ozet" role="dialog" aria-modal="true" aria-label={ozet.baslik}>
        <small className="rz-yeni">{ozet.tur === "ay" ? tx("AYLIK ÖZET") : tx("HAFTALIK ÖZET")}</small>
        <h2>{ozet.baslik}</h2>
        <p className="rz-kademe">{ozet.aralik}</p>
        <div className="rz-ozet-sayilar">
          <div>
            <b data-testid="ozet-rozet">{sayiYaz(ozet.rozetSayisi)}</b>
            {tx("rozet")}
          </div>
          <div>
            <b>{sayiYaz(ozet.cicek)}</b>
            {tx("çiçek 🌸")}
          </div>
          <div>
            <b>{sayiYaz(ozet.gunes)}</b>
            {tx("güneş ☀️")}
          </div>
          <div>
            <b data-testid="ozet-sira">{ozet.enIyiSira ? `${ozet.enIyiSira.sira}.` : "–"}</b>
            {ozet.enIyiSira
              ? tx("ligde en iyi sıra ({oyuncu} kişi)", { oyuncu: ozet.enIyiSira.oyuncu })
              : tx("ligde sıra yok")}
          </div>
        </div>
        {ozet.rozetler.length > 0 && (
          <div className="rz-ozet-rozetler">
            {ozet.rozetler.map((id, i) => (
              <span key={`${id}-${i}`} title={tx(rozetBul(id)?.name ?? "")}>
                <RozetResmi id={id} boyut={52} />
              </span>
            ))}
          </div>
        )}
        {ozet.siradaki && (
          <p className="rz-kural" data-testid="ozet-siradaki">
            <b>{tx("Sıradaki rozet:")}</b> {ozet.siradaki.ad} · {sayiYaz(ozet.siradaki.kalan)} {tx(ozet.siradaki.birim)}{" "}
            {tx("kaldı")}
          </p>
        )}
        <PaylasDugmesi kart={() => ozetKarti(ozet)} />
        <button className="btn" onClick={kapat} autoFocus>
          {tx("Devam")}
        </button>
      </div>
    </div>
  );
}

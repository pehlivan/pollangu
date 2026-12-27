"use client";

import { tx, yerel } from "@/lib/arayuz/dil";
import Link from "next/link";
import { Fragment, useEffect, useState } from "react";
import type { PaketIskeleti } from "@/lib/icerik/sema";
import type { Kayit } from "@/lib/uygulama/kayit";
import { gunNo } from "@/lib/ogrenme/gunluk";
import { tamamlananCicekler } from "@/lib/kelime/bahce";
import { AVATARLAR, avatarBul, avatarOner } from "@/lib/lig/avatarlar";
import { ozellikAcik } from "@/lib/ayar/ozellikler";
import {
  golgeHafta,
  gorunenAd,
  guncelSeri,
  haftalikXp,
  kendiniYerlestir,
  yenilenmeyeKalan,
  ZIRVE_SAYISI,
  type LigTuru,
  type LigSatiri,
} from "@/lib/lig/lig";
import { KADEME_ADI, type Kademe } from "@/lib/lig/kademe";
import { KUTLAMA_EN_AZ_OYUNCU, MADALYA_SIMGE } from "@/lib/lig/kutlama";
import type { OturumOzeti } from "@/app/giris/eylemler";
import { Avatar, AvatarGovde } from "./Avatar";
import { ligAyarla } from "./depo";
import { ligGetir, type LigCevabi } from "./ligEylem";

const TURLER: { tur: LigTuru; ad: string; simge: string; birim: string }[] = [
  { tur: "hafta", ad: "Bu hafta", simge: "☀️", birim: "XP" },
  { tur: "seri", ad: "Seri", simge: "💧", birim: "gün" },
  { tur: "cicek", ad: "Çiçek", simge: "🌸", birim: "çiçek" },
];

/** Dağdaki 10 durak: zirvede 1., aşağı indikçe sıra büyür (viewBox 360×300). */
const DURAK: [number, number][] = [
  [180, 50],
  [134, 96],
  [226, 96],
  [100, 146],
  [180, 150],
  [260, 146],
  [66, 200],
  [140, 206],
  [220, 206],
  [294, 200],
];
const MADALYA = ["#ffcc4d", "#cfd8dc", "#e9a46a"];
const KADEME_SIMGE: Record<Kademe, string> = { papatya: "🌼", lale: "🌷", gul: "🌹", orkide: "🌺", lotus: "🪷" };

/** Kullanıcının kendi (yerel, en güncel) değerleri. */
export function benimDegerlerim(paket: PaketIskeleti, kayit: Kayit): Record<LigTuru, number> {
  const bugun = gunNo(new Date());
  return {
    hafta: haftalikXp(kayit.istat, bugun),
    seri: guncelSeri(kayit.streak, bugun),
    cicek: tamamlananCicekler(paket, kayit.done, bugun).length,
  };
}

export const benimAvatarim = (kayit: Kayit) => kayit.lig?.a ?? avatarOner(kayit.profile);

export function Lig({
  paket,
  kayit,
  hesap,
  onAvatar,
}: {
  paket: PaketIskeleti;
  kayit: Kayit;
  hesap: OturumOzeti;
  onAvatar: () => void;
}) {
  const [tur, setTur] = useState<LigTuru>("hafta");
  const [cevap, setCevap] = useState<LigCevabi | undefined>(undefined);
  const [liste, setListe] = useState(false);
  useEffect(() => {
    let iptal = false;
    ligGetir()
      .then((c) => !iptal && setCevap(c))
      .catch(() => !iptal && setCevap(null));
    return () => {
      iptal = true;
    };
  }, []);

  const t = TURLER.find((x) => x.tur === tur)!;
  const gizli = kayit.lig?.g === true;
  const degerim = benimDegerlerim(paket, kayit)[tur];
  const uid = hesap?.uid ?? "misafir";
  const ben: LigSatiri = {
    uid,
    ad: kayit.profile?.u || hesap?.ad ? gorunenAd(kayit.profile?.u || hesap?.ad, uid) : "Sen",
    avatar: benimAvatarim(kayit),
    deger: gizli ? 0 : degerim,
  };
  // Kademeli lig: "Bu hafta" sekmesi kullanıcının grubunu gösterir (girişli ve görünürse).
  const kademe = tur === "hafta" && !gizli ? (cevap?.kademe ?? null) : null;
  const tablo = kademe ? kademe.grup : (cevap?.veri[tur] ?? { ilk: [], degerler: [] });
  const y = kendiniYerlestir(tablo, ben, cevap?.ben?.deger?.[tur], kademe ? Infinity : undefined);
  const yukselen = kademe?.yukselen ?? 0;
  const kalan = yenilenmeyeKalan(gunNo(new Date()));

  return (
    <div className="lig">
      <div className="lig-ust">
        <div>
          <div className="eyebrow">{tx("LEADERBOARD • LİG")}</div>
          <h2>{tx("Zirvedeki çiçekler")}</h2>
        </div>
        <button className="lig-ben-avatar" onClick={onAvatar} aria-label={tx("Avatarını değiştir")}>
          <Avatar id={ben.avatar} boyut={40} />
          <small>{tx("Değiştir")}</small>
        </button>
      </div>
      <div className="lig-sekme" role="tablist">
        {TURLER.map((x) => (
          <button
            key={x.tur}
            role="tab"
            aria-selected={x.tur === tur}
            className={x.tur === tur ? "on" : ""}
            onClick={() => setTur(x.tur)}
          >
            {x.simge} {tx(x.ad)}
          </button>
        ))}
      </div>
      {kademe && (
        <p className="lig-kademe" data-testid="lig-kademe">
          <b>
            {KADEME_SIMGE[kademe.kademe]} {tx(KADEME_ADI[kademe.kademe])}
          </b>{" "}
          · {tx("{n} kişi", { n: y.toplam })}
          {kademe.degisim === "yukseldi" && <span className="lig-kademe-degisim">{tx("Bu hafta yükseldin! 🎉")}</span>}
          {kademe.degisim === "dustu" && (
            <span className="lig-kademe-degisim">
              {tx("Bu hafta bir alt lige indin; ilk sıralara girersen geri çıkarsın.")}
            </span>
          )}
        </p>
      )}
      <p className="lig-not">
        {tur === "hafta"
          ? tx("Her pazartesi sıfırlanır · yenilenmeye {kalan} gün", { kalan })
          : tur === "seri"
            ? tx("Her gün bir yaprak sula, serin bozulmasın.")
            : tx("Sekiz yaprağı da açılan her çiçek sayılır.")}
      </p>

      <div className={`lig-govde${liste ? " liste-acik" : ""}`}>
        <Dag satirlar={y.ilk} birim={tx(t.birim)} yukleniyor={cevap === undefined} />
        <div className="lig-sag">
          <ol className="lig-liste" data-testid="lig-liste">
            {y.ilk.map((s, i) => (
              <Fragment key={s.uid}>
                {yukselen > 0 && i === y.ilk.length - yukselen && i >= yukselen && (
                  <li className="lig-cizgi asagi" data-testid="lig-cizgi-asagi">
                    {tx("↓ Son {n} kişi bir alt lige iner", { n: yukselen })}
                  </li>
                )}
                <li className={s.ben ? "ben" : ""}>
                  <span className="sira" style={s.no <= 3 ? { background: MADALYA[s.no - 1] } : undefined}>
                    {s.no}
                  </span>
                  <Avatar id={s.avatar} boyut={34} hareketli={false} />
                  <span className="ad">{s.ben ? tx("{ad} (sen)", { ad: s.ad }) : s.ad}</span>
                  <b>
                    {s.deger} <small>{tx(t.birim)}</small>
                  </b>
                </li>
                {yukselen > 0 && i === yukselen - 1 && y.ilk.length > yukselen && (
                  <li className="lig-cizgi yukari" data-testid="lig-cizgi-yukari">
                    {tx("↑ İlk {n} kişi bir üst lige çıkar", { n: yukselen })}
                  </li>
                )}
              </Fragment>
            ))}
            {!y.ilk.length && cevap !== undefined && <li className="bos">{tx("Henüz kimse yok. İlk sen ol!")}</li>}
          </ol>
          <div className="lig-durum" data-testid="lig-durum">
            <Avatar id={ben.avatar} boyut={44} hareketli={false} />
            <div>
              {gizli ? (
                <>
                  <b>{tx("Sıralamada gizlisin")}</b>
                  <small>{tx('Profilden "Sıralamada görün"ü açabilirsin.')}</small>
                </>
              ) : y.sira ? (
                <>
                  <b>
                    {hesap ? tx("Sıran") : tx("Giriş yapsan sıran")}: {y.sira}. / {y.toplam}
                  </b>
                  {!hesap && (
                    <Link className="lig-katil" href="/giris?devam=/app">
                      {tx("Giriş yap, lige katıl →")}
                    </Link>
                  )}
                  <small>
                    {y.zirveyeFark
                      ? tx("İlk {ZIRVE_SAYISI}'a girmek için {zirveyeFark} {birim} daha.", {
                          ZIRVE_SAYISI,
                          zirveyeFark: y.zirveyeFark,
                          birim: tx(t.birim),
                        })
                      : y.ustSirayaFark
                        ? tx("Bir üst sıraya {ustSirayaFark} {birim} kaldı.", {
                            ustSirayaFark: y.ustSirayaFark,
                            birim: tx(t.birim),
                          })
                        : tx("Zirvedesin! 🏔️")}
                  </small>
                </>
              ) : (
                <>
                  <b>{tx("Henüz listede değilsin")}</b>
                  <small>
                    {tur === "seri" ? tx("Bugün bir yaprak sula, listeye gir.") : tx("Bir yaprak aç, listeye gir.")}
                  </small>
                  {!hesap && (
                    <Link className="lig-katil" href="/giris?devam=/app">
                      {tx("Giriş yap, lige katıl →")}
                    </Link>
                  )}
                </>
              )}
            </div>
            <button className="btn sm ghost lig-liste-dugme" onClick={() => setListe((l) => !l)}>
              {liste ? tx("Dağ") : tx("Liste")}
            </button>
          </div>
        </div>
      </div>

      {cevap?.gecenHafta &&
        cevap.gecenHafta.oyuncu >= KUTLAMA_EN_AZ_OYUNCU &&
        cevap.gecenHafta.kazananlar.length > 0 && (
          <GecenHaftaKazananlari
            kazananlar={cevap.gecenHafta.kazananlar}
            oyuncu={cevap.gecenHafta.oyuncu}
            benimUid={hesap?.uid}
          />
        )}
      {cevap === null && <p className="lig-not">{tx("Sıralama şu an yüklenemedi; biraz sonra tekrar dene.")}</p>}
      {ozellikAcik("golgeLig") && <GolgeLig kayit={kayit} />}
    </div>
  );
}

/** Geçen haftanın ilk 3'ü: bütün hafta Lig'de durur; kazananlar emeklerinin görüldüğünü bilsin. */
function GecenHaftaKazananlari({
  kazananlar,
  oyuncu,
  benimUid,
}: {
  kazananlar: LigSatiri[];
  oyuncu: number;
  benimUid?: string;
}) {
  return (
    <section className="lig-kazanan" data-testid="lig-kazananlar" aria-label={tx("Geçen haftanın kazananları")}>
      <h3>🏆 {tx("Geçen haftanın kazananları")}</h3>
      <ol>
        {kazananlar.map((k, i) => (
          <li key={k.uid} className={k.uid === benimUid ? "ben" : ""}>
            <span className="lig-kazanan-madalya" aria-hidden>
              {MADALYA_SIMGE[i]}
            </span>
            <Avatar id={k.avatar} boyut={38} hareketli={false} />
            <span className="ad">{k.uid === benimUid ? tx("{ad} (sen)", { ad: k.ad }) : k.ad}</span>
            <b>
              {k.deger.toLocaleString(yerel())} <small>XP</small>
            </b>
          </li>
        ))}
      </ol>
      <p>{tx("{oyuncu} kişilik ligde zirveye çıktılar. Tebrikler, emeğinizi görüyoruz! 🌸", { oyuncu })}</p>
    </section>
  );
}

/** Gölge lig: "Geçen haftaki sen". Bu haftanın XP'si ile geçen haftanın aynı gününe kadarki XP. */
function GolgeLig({ kayit }: { kayit: Kayit }) {
  const g = golgeHafta(kayit.istat, gunNo(new Date()));
  const enCok = Math.max(g.bu, g.gecen, 1);
  const fark = g.bu - g.gecen;
  return (
    <section className="lig-golge" data-testid="golge-lig" aria-label={tx("Geçen haftaki sen")}>
      <h3>{tx("Geçen haftaki sen")}</h3>
      <div className="lig-golge-satir">
        <span>{tx("Bu hafta")}</span>
        <span className="lig-golge-cubuk">
          <i style={{ width: `${(g.bu / enCok) * 100}%` }} />
        </span>
        <b data-testid="golge-bu">{g.bu} ☀️</b>
      </div>
      <div className="lig-golge-satir gecen">
        <span>{tx("Geçen hafta bu zamana kadar")}</span>
        <span className="lig-golge-cubuk">
          <i style={{ width: `${(g.gecen / enCok) * 100}%` }} />
        </span>
        <b data-testid="golge-gecen">{g.gecen} ☀️</b>
      </div>
      <p data-testid="golge-mesaj">
        {g.bu === 0 && g.gecen === 0
          ? tx("Geçen hafta bu zamana kadar çalışmamıştın. Bugün bir yaprak aç, yeni sen önde başlasın.")
          : fark > 0
            ? tx("Geçen haftaki seni {fark} güneş geçtin! 🌱", { fark })
            : fark === 0
              ? tx("Geçen haftaki senle başa baş gidiyorsun.")
              : tx("Geçen haftaki sene yetişmek için {a} güneş daha.", { a: -fark })}
        {g.gecenTam > 0 && tx(" Geçen hafta toplam {gecenTam} güneş toplamıştın.", { gecenTam: g.gecenTam })}
      </p>
    </section>
  );
}

function Dag({
  satirlar,
  birim,
  yukleniyor,
}: {
  satirlar: (LigSatiri & { ben?: boolean; no: number })[];
  birim: string;
  yukleniyor: boolean;
}) {
  return (
    <svg className="lig-dag" viewBox="0 0 360 300" role="img" aria-label={tx("Lig dağı: zirvede birinci")}>
      <defs>
        <linearGradient id="lig-gok" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4c8fa1" />
          <stop offset="1" stopColor="#7cc3c4" />
        </linearGradient>
        <linearGradient id="lig-dag" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6cbcb6" />
          <stop offset="1" stopColor="#3f8f8f" />
        </linearGradient>
      </defs>
      <rect width="360" height="300" rx="22" fill="url(#lig-gok)" />
      <g className="lig-gunes">
        <circle cx="312" cy="44" r="18" fill="#ffcc4d" />
        {Array.from({ length: 8 }, (_, i) => (
          <rect
            key={i}
            x="310"
            y="14"
            width="4"
            height="8"
            rx="2"
            fill="#ffe08a"
            transform={`rotate(${i * 45} 312 44)`}
          />
        ))}
      </g>
      <g className="lig-bulut" fill="#fff" opacity=".75">
        <ellipse cx="60" cy="40" rx="24" ry="8" />
        <ellipse cx="76" cy="34" rx="14" ry="8" />
      </g>
      {/* uzak tepeler */}
      <path d="M0 210 Q60 150 120 196 T240 186 T360 200 V300 H0z" fill="#35546a" opacity=".35" />
      {/* ana dağ */}
      <path d="M10 268 L150 46 Q180 18 210 46 L350 268z" fill="url(#lig-dag)" />
      <path d="M150 46 Q180 18 210 46 L196 62 L182 52 L168 64z" fill="#fff6be" opacity=".9" />
      {/* zirveye kıvrılan patika */}
      <path
        d="M180 272 C120 252 70 236 96 214 C122 194 250 206 262 176 C274 146 120 160 118 132 C116 104 230 116 214 84 C204 64 186 62 180 54"
        fill="none"
        stroke="#fff6be"
        strokeWidth="3"
        strokeDasharray="2 7"
        strokeLinecap="round"
        opacity=".85"
      />
      {/* dağdaki çiçekler */}
      {CICEKLER.map(([x, y, r], i) => (
        <g key={i} className="lig-cicek" style={{ animationDelay: `${(i % 5) * 0.4}s` }}>
          {[0, 1, 2, 3, 4].map((k) => (
            <circle
              key={k}
              cx={x + Math.cos((k * 2 * Math.PI) / 5) * r}
              cy={y + Math.sin((k * 2 * Math.PI) / 5) * r}
              r={r * 0.75}
              fill={i % 3 ? "#f57a9b" : "#fba5bf"}
            />
          ))}
          <circle cx={x} cy={y} r={r * 0.7} fill="#ffe066" />
        </g>
      ))}
      {/* orman */}
      {CAMLAR.map(([x, s], i) => (
        <g key={i} transform={`translate(${x} ${300 - 14 * s}) scale(${s})`}>
          <rect x="-1.5" y="10" width="3" height="5" fill="#5a4636" />
          <path d="M0 -18 L10 2 H4 L12 12 H-12 L-4 2 H-10z" fill={i % 2 ? "#2f6f6a" : "#28605c"} />
        </g>
      ))}
      {/* duraklar */}
      {DURAK.map(([x, yy], i) => {
        const s = satirlar[i];
        const r = i === 0 ? 24 : 19;
        return (
          <g key={i} className={`lig-durak${s?.ben ? " ben" : ""}`} transform={`translate(${x} ${yy})`}>
            <ellipse cx="0" cy={r - 2} rx={r + 4} ry="5" fill="#2f6f6a" opacity=".35" />
            {s ? (
              <>
                {s.ben && <circle r={r + 4} fill="none" stroke="#ffcc4d" strokeWidth="3" className="lig-halka" />}
                <g className="lig-zipla" style={{ animationDelay: `${i * 0.25}s` }}>
                  <svg x={-r} y={-r} width={r * 2} height={r * 2} viewBox="0 0 100 100" className="avatar av-canli">
                    <AvatarGovde id={s.avatar} />
                  </svg>
                </g>
                <circle
                  cx={r - 3}
                  cy={-r + 3}
                  r="7.5"
                  fill={MADALYA[s.no - 1] ?? "#fff"}
                  stroke="#fff"
                  strokeWidth="1.5"
                />
                <text x={r - 3} y={-r + 6} textAnchor="middle" className="lig-no">
                  {s.no}
                </text>
              </>
            ) : (
              <g opacity={yukleniyor ? 0.5 : 0.35}>
                <circle r={r - 4} fill="#fff6be" />
                <text y="4" textAnchor="middle" className="lig-no bos">
                  {i + 1}
                </text>
              </g>
            )}
          </g>
        );
      })}
      {/* adlar en üstte: komşu durakların altında kalmasın */}
      {DURAK.map(([x, yy], i) => {
        const s = satirlar[i];
        if (!s) return null;
        const r = i === 0 ? 24 : 19;
        return (
          <g key={i} className={`lig-etiket${s.ben ? " ben" : ""}`} transform={`translate(${x} ${yy})`}>
            <text y={r + 12} textAnchor="middle" className="lig-ad">
              {s.ben ? tx("Sen") : s.ad.length > 10 ? s.ad.slice(0, 9) + "…" : s.ad}
            </text>
            <text y={r + 22} textAnchor="middle" className="lig-deger">
              {s.deger} {birim}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const CICEKLER: [number, number, number][] = [
  [164, 40, 2.6],
  [198, 38, 2.4],
  [172, 70, 2.2],
  [120, 120, 2.4],
  [246, 118, 2.6],
  [70, 176, 2.4],
  [300, 172, 2.2],
  [160, 178, 2.2],
  [40, 236, 2.8],
  [320, 236, 2.8],
  [208, 236, 2.4],
  [110, 240, 2.6],
];
const CAMLAR: [number, number][] = [
  [8, 1.6],
  [26, 1.2],
  [46, 1.5],
  [314, 1.4],
  [336, 1.7],
  [354, 1.2],
  [150, 1],
  [214, 1.1],
];

/** Avatar seçici: yaşa ve mesleğe göre iki grup; "Sıralamada görün" anahtarı. */
export function AvatarSecici({ kayit, onKapat }: { kayit: Kayit; onKapat: () => void }) {
  const secili = benimAvatarim(kayit);
  const gorunur = kayit.lig?.g !== true;
  return (
    <div className="uyg-modal" onClick={(e) => e.target === e.currentTarget && onKapat()}>
      <div className="mc av-secici" role="dialog" aria-modal="true" aria-label={tx("Avatarını seç")}>
        <Avatar id={secili} boyut={96} />
        <h2>{tx(avatarBul(secili).ad)}</h2>
        {(["yas", "meslek"] as const).map((g) => (
          <section key={g}>
            <h3>{g === "yas" ? tx("Yaşa göre") : tx("Mesleğe göre")}</h3>
            <div className="av-izgara">
              {AVATARLAR.filter((a) => a.grup === g).map((a) => (
                <button
                  key={a.id}
                  className={a.id === secili ? "on" : ""}
                  aria-pressed={a.id === secili}
                  onClick={() => ligAyarla({ a: a.id })}
                  title={tx(a.aciklama)}
                >
                  <Avatar id={a.id} boyut={56} hareketli={a.id === secili} />
                  <span>{tx(a.ad)}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
        <label className="av-gorun">
          <input type="checkbox" checked={gorunur} onChange={(e) => ligAyarla({ g: !e.target.checked })} />
          {tx("Sıralamada görün (yalnız adın ve avatarın görünür, e-postan asla)")}
        </label>
        <button className="btn" onClick={onKapat}>
          {tx("Tamam")}
        </button>
      </div>
    </div>
  );
}

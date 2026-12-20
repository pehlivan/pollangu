"use client";

import { useState } from "react";
import { calisilanGunler, SOZ_SURELERI, sozDurumu, sozVerilebilir } from "@/lib/ogrenme/bahceSozu";
import { GOREV_ODULU, gorevDurumlari, HEPSI_ODULU } from "@/lib/ogrenme/gorevler";
import { sayiEki } from "@/lib/sinav/defter";
import type { Kayit } from "@/lib/uygulama/kayit";
import { gorevOdulu, sozVer } from "./depo";

/** Bugünün 3 görevi (günlük hedefin altında). Biten görevin ödülü "Topla" ile alınır. */
export function GunlukGorevler({ kayit, gun, konusmaYok }: { kayit: Kayit; gun: number; konusmaYok: boolean }) {
  const [kutla, setKutla] = useState(false);
  const { gorevler, hepsiAlindi } = gorevDurumlari(kayit, kayit.rozet?.g, gun, { konusmaYok });
  return (
    <section
      className={`bg-gorevler${hepsiAlindi ? " bitti" : ""}`}
      data-testid="gorevler"
      aria-label="Bugünün görevleri"
    >
      <h3>
        <span aria-hidden>🎯</span> Bugünün görevleri
      </h3>
      <ul>
        {gorevler.map((d, i) => (
          <li key={d.gorev.id} className={d.alindi ? "alindi" : d.tamam ? "tamam" : undefined} data-testid="gorev">
            <span className="bg-gorev-yazi">
              <b>{d.gorev.metin}</b>
              <small>
                {d.deger}/{d.gorev.hedef}
              </small>
              <i className="bg-bar">
                <i style={{ width: `${(d.deger / d.gorev.hedef) * 100}%` }} />
              </i>
            </span>
            {d.alindi ? (
              <span className="bg-gorev-tik" aria-label="Ödül alındı">
                ✓
              </span>
            ) : d.tamam ? (
              <button
                className="bg-gorev-topla"
                data-testid="gorev-topla"
                onClick={() => {
                  if (gorevOdulu(i, { konusmaYok }).hepsi) setKutla(true);
                }}
              >
                Topla +{GOREV_ODULU} ☀️
              </button>
            ) : (
              <span className="bg-gorev-odul" aria-label={`Ödül: ${GOREV_ODULU} güneş`}>
                +{GOREV_ODULU} ☀️
              </span>
            )}
          </li>
        ))}
      </ul>
      {hepsiAlindi ? (
        <p className={`bg-gorev-hepsi${kutla ? " kutla" : ""}`} data-testid="gorev-hepsi" role="status">
          🎉 Üçü de tamam! +{HEPSI_ODULU} ☀️ ek güneş bahçende.
        </p>
      ) : (
        <p className="bg-gorev-not">Üçü de bitince +{HEPSI_ODULU} ☀️ ek güneş.</p>
      )}
    </section>
  );
}

/** Bahçe sözü kartı: söz yoksa ya da bittiyse 7/14/30 seçimi; sürüyorsa günler. */
export function BahceSozuKarti({ kayit, gun }: { kayit: Kayit; gun: number }) {
  const soz = kayit.rozet?.z;
  const durum = soz && sozDurumu(soz, calisilanGunler(kayit), gun);
  const secim = sozVerilebilir(soz, gun);
  return (
    <section className="bg-soz" data-testid="soz-karti" aria-label="Bahçe sözü">
      <div className="bg-soz-ust">
        <span className="bg-soz-ikon" aria-hidden>
          🤝
        </span>
        <div>
          <small>BAHÇE SÖZÜ{durum && !durum.bitti ? ` • ${durum.n} GÜN` : ""}</small>
          {durum && !durum.bitti ? (
            <b data-testid="soz-durum">
              {durum.gun}. gün • {durum.tutulan}/{durum.n} gün tutuldu
            </b>
          ) : durum ? (
            <b data-testid="soz-durum">
              {durum.tamam
                ? `Sözünü tuttun! ${durum.n} günün hepsinde suladın. 🏅`
                : `Sözün bitti: ${durum.n} günün ${gununde(durum.tutulan)} suladın.`}
            </b>
          ) : (
            <b>Bahçene bir söz ver: her gün en az bir yaprak sula.</b>
          )}
        </div>
      </div>
      {durum && !durum.bitti && (
        <ol className={`bg-soz-gunler n${durum.n}`} aria-label={`${durum.n} günün durumu`}>
          {durum.gunler.map((g, i) => (
            <li
              key={i}
              className={`${g === true ? "tutuldu" : g === false ? "kacti" : "bekliyor"}${i + 1 === durum.gun ? " simdi" : ""}`}
              title={`${i + 1}. gün: ${g === true ? "tutuldu" : g === false ? "kaçtı" : "bekliyor"}`}
            />
          ))}
        </ol>
      )}
      {durum && !durum.bitti && <p className="bg-soz-not">Kaçırdığın gün sözü bozmaz, yalnız sayılmaz.</p>}
      {secim && (
        <div className="bg-soz-sec">
          <span>{durum ? "Yeni söz:" : "Kaç gün?"}</span>
          {SOZ_SURELERI.map((n) => (
            <button key={n} className="bg-soz-btn" data-testid={`soz-sec-${n}`} onClick={() => sozVer(n)}>
              {n} gün
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

/** "5'inde", "3'ünde", "6'sında": sayının iyelik eki + bulunma hâli. */
function gununde(n: number): string {
  const ek = sayiEki(n);
  return `${ek}${/[ıu]$/.test(ek) ? "nda" : "nde"}`;
}

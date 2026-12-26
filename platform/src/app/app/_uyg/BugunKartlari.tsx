"use client";

import { tx } from "@/lib/arayuz/dil";
import Image from "next/image";
import { useState } from "react";
import { calisilanGunler, SOZ_SURELERI, sozDurumu, sozVerilebilir } from "@/lib/ogrenme/bahceSozu";
import { GOREV_ODULU, gorevDurumlari, HEPSI_ODULU } from "@/lib/ogrenme/gorevler";
import { sayiEki } from "@/lib/sinav/defter";
import type { Kayit } from "@/lib/uygulama/kayit";
import { gorevOdulu, seriyiCanlandir, sozVer } from "./depo";
import type { CanlandirmaDurumu } from "@/lib/ogrenme/canlandirma";

/** Bugünün 3 görevi (günlük hedefin altında). Biten görevin ödülü "Topla" ile alınır. */
export function GunlukGorevler({ kayit, gun, konusmaYok }: { kayit: Kayit; gun: number; konusmaYok: boolean }) {
  const [kutla, setKutla] = useState(false);
  const { gorevler, hepsiAlindi } = gorevDurumlari(kayit, kayit.rozet?.g, gun, { konusmaYok });
  return (
    <section
      className={`bg-gorevler${hepsiAlindi ? " bitti" : ""}`}
      data-testid="gorevler"
      aria-label={tx("Bugünün görevleri")}
    >
      <h3>
        <span aria-hidden>🎯</span> {tx("Bugünün görevleri")}
      </h3>
      <ul>
        {gorevler.map((d, i) => (
          <li key={d.gorev.id} className={d.alindi ? "alindi" : d.tamam ? "tamam" : undefined} data-testid="gorev">
            <span className="bg-gorev-yazi">
              <b>{tx(d.gorev.metin)}</b>
              <small>
                {d.deger}/{d.gorev.hedef}
              </small>
              <i className="bg-bar">
                <i style={{ width: `${(d.deger / d.gorev.hedef) * 100}%` }} />
              </i>
            </span>
            {d.alindi ? (
              <span className="bg-gorev-tik" aria-label={tx("Ödül alındı")}>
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
                {tx("Topla +")}
                {GOREV_ODULU} ☀️
              </button>
            ) : (
              <span className="bg-gorev-odul" aria-label={tx("Ödül: {GOREV_ODULU} güneş", { GOREV_ODULU })}>
                +{GOREV_ODULU} ☀️
              </span>
            )}
          </li>
        ))}
      </ul>
      {hepsiAlindi ? (
        <p className={`bg-gorev-hepsi${kutla ? " kutla" : ""}`} data-testid="gorev-hepsi" role="status">
          {tx("🎉 Üçü de tamam! +")}
          {HEPSI_ODULU} {tx("☀️ ek güneş bahçende.")}
        </p>
      ) : (
        <p className="bg-gorev-not">
          {tx("Üçü de bitince +")}
          {HEPSI_ODULU} {tx("☀️ ek güneş.")}
        </p>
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
    <section className="bg-soz" data-testid="soz-karti" aria-label={tx("Bahçe sözü")}>
      <div className="bg-soz-ust">
        <span className="bg-soz-ikon" aria-hidden>
          🤝
        </span>
        <div>
          <small>
            {tx("BAHÇE SÖZÜ")}
            {durum && !durum.bitti ? tx(" • {n} GÜN", { n: durum.n }) : ""}
          </small>
          {durum && !durum.bitti ? (
            <b data-testid="soz-durum">
              {tx("{gun}. gün • {tutulan}/{n} gün tutuldu", { gun: durum.gun, tutulan: durum.tutulan, n: durum.n })}
            </b>
          ) : durum ? (
            <b data-testid="soz-durum">
              {durum.tamam
                ? tx("Sözünü tuttun! {n} günün hepsinde suladın. 🏅", { n: durum.n })
                : tx("Sözün bitti: {n} günün {b} suladın.", { n: durum.n, b: gununde(durum.tutulan) })}
            </b>
          ) : (
            <b>{tx("Bahçene bir söz ver: her gün en az bir yaprak sula.")}</b>
          )}
        </div>
      </div>
      {durum && !durum.bitti && (
        <ol className={`bg-soz-gunler n${durum.n}`} aria-label={tx("{n} günün durumu", { n: durum.n })}>
          {durum.gunler.map((g, i) => (
            <li
              key={i}
              className={`${g === true ? "tutuldu" : g === false ? "kacti" : "bekliyor"}${i + 1 === durum.gun ? " simdi" : ""}`}
              title={tx("{a}. gün: {b}", {
                a: i + 1,
                b: g === true ? "tutuldu" : g === false ? tx("kaçtı") : "bekliyor",
              })}
            />
          ))}
        </ol>
      )}
      {durum && !durum.bitti && <p className="bg-soz-not">{tx("Kaçırdığın gün sözü bozmaz, yalnız sayılmaz.")}</p>}
      {secim && (
        <div className="bg-soz-sec">
          <span>{durum ? tx("Yeni söz:") : tx("Kaç gün?")}</span>
          {SOZ_SURELERI.map((n) => (
            <button key={n} className="bg-soz-btn" data-testid={`soz-sec-${n}`} onClick={() => sozVer(n)}>
              {n} {tx("gün")}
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

/**
 * Nazik canlandırma kartı: seri yalnız dün kaçırıldığı için kırılacaksa ve otomatik dondurma dünü
 * kapatamıyorsa çıkar. 50 güneşle dün kapanır; bakiye yetmezse ya da bu hafta kullanıldıysa düğme kapalı.
 */
export function CanlandirmaKarti({ durum }: { durum: CanlandirmaDurumu }) {
  const engel = !durum.hakVar
    ? tx(
        "Bu hafta bir kez kurtardın; {hakaKalan} gün sonra yeniden kullanabilirsin. Bugün bir yaprak sula, yeni serin başlasın.",
        { hakaKalan: durum.hakaKalan },
      )
    : !durum.yeterli
      ? tx(
          "Kurtarmak için {bedel} güneş gerekiyor, sende {bakiye} var. {c} güneş daha topladığında kullanabilirsin; bugün bir yaprak sulamak yeni bir seri başlatır.",
          { bedel: durum.bedel, bakiye: durum.bakiye, c: durum.bedel - durum.bakiye },
        )
      : null;
  return (
    <section className="bg-canlandir" data-testid="canlandirma-karti" aria-label={tx("Seriyi kurtar")}>
      {/* eslint-disable-next-line @next/next/no-img-element -- küçük statik SVG */}
      <img src="/img/canlandirma.svg" alt="" width={72} height={72} />
      <div className="bg-canlandir-yazi">
        <small>{tx("DÜN BAHÇENİ SULAYAMADIN")}</small>
        <b>{tx("{seri} günlük serinde bir yaprak soldu", { seri: durum.seri })}</b>
        <p>
          {tx(
            "Dondurma hakkını bu hafta kullandın. Dünü {bedel} güneşle sulayıp serini kurtarabilirsin; toplam güneşin ve ligdeki yerin değişmez.",
            { bedel: durum.bedel },
          )}
        </p>
        <p className="bg-canlandir-bakiye" data-testid="canlandirma-bakiye">
          {tx("☀️ Harcanabilir güneşin:")} <b>{durum.bakiye}</b>
        </p>
        {engel && (
          <p className="bg-canlandir-engel" data-testid="canlandirma-engel">
            {engel}
          </p>
        )}
        <button
          className="btn bg-canlandir-btn"
          disabled={!!engel}
          onClick={() => seriyiCanlandir()}
          data-testid="canlandir"
        >
          {tx("Sula ve kurtar ·")} {durum.bedel} ☀️
        </button>
      </div>
    </section>
  );
}

/**
 * "Kelimelerini tazele": Kelime Bahçem'in Bugün'deki girişi. Tekrar zamanı gelen kelime varsa sayı
 * rozeti çıkar ve dokununca doğrudan tekrar başlar; yoksa Kelime Bahçem açılır.
 */
export function TazeleKarti({
  ozet,
  onKelimeler,
  onTekrar,
}: {
  ozet: { toplam: number; tekrar: number; yarin: number };
  onKelimeler: () => void;
  onTekrar: () => void;
}) {
  const hal = ozet.toplam === 0 ? "bos" : ozet.tekrar > 0 ? "tekrar" : "taze";
  return (
    <button
      type="button"
      className={`bg-tazele ${hal}`}
      data-testid="tazele-karti"
      onClick={hal === "tekrar" ? onTekrar : onKelimeler}
    >
      <span className="bg-tazele-ikon" aria-hidden>
        <Image
          unoptimized
          src={
            hal === "bos"
              ? "/img/kelime/tohum.svg"
              : hal === "tekrar"
                ? "/img/kelime/tazele.svg"
                : "/img/kelime/kelime-bahcem.svg"
          }
          alt=""
          width={64}
          height={64}
        />
        {hal === "tekrar" && (
          <b className="bg-tazele-sayi" data-testid="tazele-sayi">
            {ozet.tekrar}
          </b>
        )}
      </span>
      <span className="bg-tazele-yazi">
        <small>{hal === "tekrar" ? tx("KELİME BAHÇEM • TEKRAR ZAMANI") : tx("KELİME BAHÇEM")}</small>
        <b>
          {hal === "bos"
            ? tx("Bahçen seni bekliyor")
            : hal === "tekrar"
              ? tx("Kelimelerini tazele")
              : tx("Kelimelerin taze")}
        </b>
        <span>
          {hal === "bos"
            ? tx("İlk çiçeğin açınca kelimeleri buraya geçer, sonra burada tekrar edersin.")
            : hal === "tekrar"
              ? tx("{n} kelime tekrar bekliyor", { n: ozet.tekrar })
              : ozet.yarin > 0
                ? tx("{n} kelime bahçende. Yarın {y} kelime tekrar zamanına girer.", {
                    n: ozet.toplam,
                    y: ozet.yarin,
                  })
                : tx("{n} kelime bahçende.", { n: ozet.toplam })}
        </span>
        {hal !== "bos" && <i>{hal === "tekrar" ? tx("Tazele →") : tx("Kelimelerim →")}</i>}
      </span>
    </button>
  );
}

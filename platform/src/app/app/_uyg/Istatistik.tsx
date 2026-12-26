"use client";

import { arayuzDili, tx, yerel } from "@/lib/arayuz/dil";
import type { PaketIskeleti } from "@/lib/icerik/sema";
import { gunNo } from "@/lib/ogrenme/gunluk";
import { BECERI_ADI } from "@/lib/uygulama/beceri";
import type { Kayit } from "@/lib/uygulama/kayit";
import { kisiselIstat } from "@/lib/uygulama/kisiselIstat";
import { konusmaKullanilamaz } from "./ses";
import { seviyeAcikMi } from "@/lib/ogrenme/ilerleme";
import { ilerlemeKarti } from "@/lib/paylasim/kart";
import { DILLER } from "@/lib/uygulama/yardimci";
import { PaylasDugmesi } from "./PaylasDugmesi";
import { guncelSeri } from "@/lib/lig/lig";

const ASAMA_GORSEL = ["seed", "sprout", "flower", "tree", "forest"];

const GUN_ADI = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const gunAdi = (gun: number) => tx(GUN_ADI[(new Date(gun * 864e5).getUTCDay() + 6) % 7]!);
const sayi = (n: number) => n.toLocaleString(yerel());
const yuzde = (o: number) => (arayuzDili() === "en" ? `${Math.round(o * 100)}%` : `%${Math.round(o * 100)}`);

/** Profil kartı: İstatistiklerim ekranına geçiş. */
export function IstatistikKarti({ kayit, onAc }: { kayit: Kayit; onAc: () => void }) {
  const bugun = gunNo(new Date());
  const hafta = Object.entries(kayit.istat ?? {}).reduce(
    (t, [g, v]) => (Number(g) > bugun - 7 ? t + (v.x ?? 0) : t),
    0,
  );
  return (
    <button className="kb-profil" onClick={onAc} data-testid="istatistik-ac">
      <span className="kb-profil-ikon" aria-hidden>
        📊
      </span>
      <span>
        <small>{tx("MY PROGRESS")}</small>
        <b>{tx("İstatistiklerim")}</b>
      </span>
      <span className="kb-profil-say">
        <b>{sayi(hafta)}</b>
        <small>{tx("XP / 7 gün")}</small>
      </span>
    </button>
  );
}

export function Istatistik({ paket, kayit, onGeri }: { paket: PaketIskeleti; kayit: Kayit; onGeri: () => void }) {
  const bugun = gunNo(new Date());
  const r = kisiselIstat(paket, kayit, kayit.istat, bugun, { konusmaYok: konusmaKullanilamaz() });
  const enCok = Math.max(1, ...r.yediGun.map((g) => g.xp));
  const zayif = r.enZayif ? r.beceriler.find((b) => b.beceri === r.enZayif)! : null;
  return (
    <div className="ist" data-testid="istatistik">
      <div className="kb-ust">
        <button className="kb-geri" onClick={onGeri} aria-label={tx("Profile dön")}>
          ←
        </button>
        <div className="kb-baslik">
          <small>{tx("MY PROGRESS")}</small>
          <h2>{tx("İstatistiklerim")}</h2>
        </div>
      </div>

      <section className="ist-kart ist-hafta">
        <p className="ist-manset" data-testid="ist-manset">
          {r.hafta.dogru > 0 ? (
            <>
              {tx("Bu hafta")} <b>{sayi(r.hafta.dogru)}</b> {tx("doğru cevap verdin")}
              {r.hafta.yaprak > 0 && (
                <>
                  , <b>{sayi(r.hafta.yaprak)}</b> {tx("yaprak suladın")}
                </>
              )}
              .
            </>
          ) : (
            tx("Bu hafta henüz çalışmadın. Bir çiçekle başla, ilerlemen burada görünsün.")
          )}
        </p>
        <div className="ist-kutular">
          <div>
            <small>{tx("BU HAFTA XP")}</small>
            <b>{sayi(r.hafta.xp)}</b>
          </div>
          <div>
            <small>{tx("ÇALIŞMA")}</small>
            <b>
              {sayi(r.hafta.dakika)} {tx("dk")}
            </b>
          </div>
          <div>
            <small>{tx("AKTİF GÜN")}</small>
            <b>{r.hafta.gun} / 7</b>
          </div>
        </div>
      </section>

      <section className="ist-kart">
        <h3>{tx("Son 7 gün")}</h3>
        <div className="ist-grafik" role="list" aria-label={tx("Son 7 günün XP'si")}>
          {r.yediGun.map((g) => {
            const etiket = `${gunAdi(g.gun)}: ${sayi(g.xp)} XP`;
            return (
              <div
                key={g.gun}
                className={`ist-sutun${g.gun === bugun ? " ist-bugun" : ""}`}
                role="listitem"
                title={etiket}
              >
                <span className="ist-deger">{g.xp > 0 ? sayi(g.xp) : ""}</span>
                <span className="ist-cubuk-alan">
                  <i style={{ height: `${(g.xp / enCok) * 100}%` }} aria-hidden />
                </span>
                <span className="ist-gun" aria-label={etiket}>
                  {g.gun === bugun ? tx("Bugün") : gunAdi(g.gun)}
                </span>
              </div>
            );
          })}
        </div>
        {r.enIyiGun > 0 && (
          <p className="ist-not">
            {tx("En iyi günün:")} {sayi(r.enIyiGun)} {tx("XP")}
          </p>
        )}
      </section>

      <section className="ist-kart">
        <h3>{tx("Becerilerin (son 30 gün)")}</h3>
        <ul className="ist-beceriler">
          {r.beceriler.map((b) => (
            <li key={b.beceri} className={b.beceri === r.enZayif ? "zayif" : ""}>
              <span className="ist-b-ad">{tx(BECERI_ADI[b.beceri])}</span>
              <span className="ist-b-bar" aria-hidden>
                <i style={{ width: `${(b.oran ?? 0) * 100}%` }} />
              </span>
              <span className="ist-b-oran">{b.oran === null ? "–" : yuzde(b.oran)}</span>
            </li>
          ))}
        </ul>
        <p className="ist-not" data-testid="ist-zayif">
          {zayif
            ? tx(
                "En çok zorlandığın beceri: {a} ({b} doğru, {c} yanlış). Bir sonraki çiçekte bu yaprağa biraz daha zaman ayır.",
                { a: tx(BECERI_ADI[zayif.beceri]), b: sayi(zayif.dogru), c: sayi(zayif.yanlis) },
              )
            : tx("Becerilerini karşılaştırmak için biraz daha çalışman gerekiyor.")}
        </p>
      </section>

      <section className="ist-kart ist-paylas">
        <PaylasDugmesi
          className="btn pink"
          etiket={tx("İlerlemeni paylaş")}
          kart={() => {
            let lv = 0;
            paket.seviyeler.forEach((_, i) => {
              if (seviyeAcikMi(paket, kayit, i)) lv = i;
            });
            const s = paket.seviyeler[lv]!;
            return ilerlemeKarti({
              dilAdi: tx(DILLER[paket.hedefDil]?.ad ?? paket.hedefDil),
              seviyeAd: tx(s.ad),
              cef: s.cef,
              gorsel: `/img/stage-${ASAMA_GORSEL[lv] ?? "forest"}-3.webp`,
              xp: kayit.xp,
              cicek: r.kalip,
              seri: guncelSeri(kayit.streak, bugun),
            });
          }}
        />
      </section>

      <section className="ist-kart ist-kutular">
        <div>
          <small>{tx("AÇTIRILAN ÇİÇEK")}</small>
          <b>{sayi(r.kalip)}</b>
        </div>
        <div>
          <small>{tx("TAMAMLANAN CÜMLE")}</small>
          <b>{sayi(r.cumle)}</b>
        </div>
        <div>
          <small>{tx("TOPLAM XP")}</small>
          <b>{sayi(kayit.xp)}</b>
        </div>
      </section>
    </div>
  );
}

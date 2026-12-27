"use client";

import { tx, yerel } from "@/lib/arayuz/dil";
import Image from "next/image";
import type { PaketIskeleti } from "@/lib/icerik/sema";
import { grupBasligi } from "@/lib/icerik/yardimci";
import { bugunkuXp, devamHedefi, gunlukOzet, gunNo, GUNLUK_HEDEF_CICEK } from "@/lib/ogrenme/gunluk";
import { dondurmaHazirMi, dondurmayaKalan, kalipBitenSayisi, tarihKaydir } from "@/lib/ogrenme/ilerleme";
import { susayanCicekler } from "@/lib/ogrenme/solma";
import type { Kayit } from "@/lib/uygulama/kayit";
import { acilanCicekler } from "@/lib/rozet/rozetKaydi";
import { BahceSozuKarti, CanlandirmaKarti, GunlukGorevler, TazeleKarti } from "./BugunKartlari";
import { dilBahcesi, tazeleOzeti } from "@/lib/kelime/bahce";
import { BildirimOnerisi, HatirlatmaDugmesi } from "./BildirimOnerisi";
import { EpostaSorusu } from "./EpostaIzniKarti";
import { canlandirmaDurumu, gunesBakiyesi } from "@/lib/ogrenme/canlandirma";
import {
  seriKorumaKarti,
  seriKorumaKartiGorunsunMu,
  seriTehlikesi,
  type SeriTehlikesi,
} from "@/lib/ogrenme/seriKoruma";
import { ozellikAcik } from "@/lib/ayar/ozellikler";
import { konusmaKullanilamaz } from "./ses";
import { geriDonusArasi } from "@/lib/ogrenme/geriDonus";

/** "Kaldığın yer" kartında seviyenin yeni çizimi (Bahçe seviye kartlarıyla aynı, `public/img/seviye/`). */
const SEVIYE_SVG = ["tohum", "filiz", "cicek", "agac", "orman"];

function selam(saat: number) {
  if (saat >= 5 && saat < 12) return tx("Günaydın");
  if (saat >= 12 && saat < 18) return tx("İyi günler");
  return tx("İyi akşamlar");
}

/** "Bugün" sekmesi: günlük hedef halkası, seri, bugünkü XP ve kaldığın yerden devam. */
export function Bugun({
  paket,
  kayit,
  dil,
  onDevam,
  onBahce,
  onKelimeler,
  onKelimeTekrar,
  uid,
}: {
  paket: PaketIskeleti;
  kayit: Kayit;
  dil: string;
  onDevam: (lv: number, k: number) => void;
  onBahce: () => void;
  onKelimeler: () => void;
  onKelimeTekrar: () => void;
  /** Girişli kullanıcının kimliği (bildirim önerisi için); misafirde yok. */
  uid?: string;
}) {
  const simdi = new Date();
  const gun = gunNo(simdi);
  const o = gunlukOzet(kayit, gun);
  const konusmaYok = konusmaKullanilamaz();
  const hedef = devamHedefi(paket, kayit, kayit.last, { konusmaYok });
  // Bahçe sözü ilk çiçek açıldıktan sonra çıkar.
  const cicekActi = acilanCicekler(kayit, paket, { konusmaYok }).toplam > 0;
  const sozVar = !!kayit.rozet?.z || cicekActi;
  const seviye = paket.seviyeler[hedef.lv]!;
  const kalip = seviye.kaliplar[hedef.k]!;
  const biten = kalipBitenSayisi(kayit, hedef.lv, kalip);
  const susayan = susayanCicekler(paket, kayit, gunNo(simdi));
  const ilkSusayan = susayan[0];
  const susayanKalip = ilkSusayan && paket.seviyeler[ilkSusayan.lv]!.kaliplar[ilkSusayan.k]!;
  const kalan = o.hedef - o.yaprak;
  const bugunStr = simdi.toLocaleDateString("sv-SE");
  const seriBugun = kayit.streak?.last === bugunStr;
  const xpBugun = bugunkuXp(kayit.bugun, bugunStr);
  const seri = kayit.streak?.n ?? 0;
  // Seri dondurma (bkz. ilerleme.ts): dün kaçırıldıysa bugün çalışınca seri korunur.
  const dun = tarihKaydir(bugunStr, -1);
  const korundu = seriBugun && kayit.streak?.d === dun;
  const koruyor =
    !seriBugun && seri > 0 && kayit.streak?.last === tarihKaydir(bugunStr, -2) && dondurmaHazirMi(kayit.streak, dun);
  const dondurmaKalan = dondurmayaKalan(kayit.streak, bugunStr);
  // Nazik canlandırma ve harcanabilir güneş (bkz. lib/ogrenme/canlandirma.ts).
  const canlandirmaAcik = ozellikAcik("nazikCanlandirma");
  const canlandirma = canlandirmaAcik ? canlandirmaDurumu(kayit.streak, kayit.xp, kayit.rozet?.h, bugunStr, gun) : null;
  // Seri koruma: akşam (18:00 sonrası), bugün çalışılmadıysa ve seri ≥3 ise küçük uyarı kartı.
  const tehlike = ozellikAcik("seriKoruma") ? seriTehlikesi(kayit.streak, bugunStr) : null;
  const kurtarildi = canlandirmaAcik && !seriBugun && kayit.rozet?.h?.c === gun && kayit.streak?.last === dun;
  const ad = kayit.profile?.u;
  // Ara verip dönene (3+ gün) kaldığı yer hatırlatılır; bugün çalışınca `streak.last` bugün olur, kart gider.
  const donusArasi = seriBugun ? null : geriDonusArasi(kayit.streak?.last, bugunStr);
  // Halka: r=52 → çevre ≈ 326,7
  const cevre = 2 * Math.PI * 52;

  return (
    <div className="bugun">
      <div className="bg-sol">
        <div
          className={`bg-halka${o.tamam ? " tamam" : ""}`}
          role="img"
          aria-label={tx("Günlük hedef: {yaprak} / {hedef} yaprak", { yaprak: o.yaprak, hedef: o.hedef })}
        >
          <svg viewBox="0 0 120 120" aria-hidden>
            <circle className="iz" cx="60" cy="60" r="52" />
            <circle
              className="dolu"
              cx="60"
              cy="60"
              r="52"
              strokeDasharray={cevre}
              strokeDashoffset={cevre * (1 - o.oran)}
            />
          </svg>
          <Image
            className="bg-maskot"
            src="/img/cicek-maskot.svg"
            unoptimized
            alt=""
            width={160}
            height={160}
            priority
          />
        </div>
        <div className="bg-sayilar">
          <p className="bg-sayi" data-testid="gunluk">
            <b>{o.yaprak}</b> / {o.hedef} {tx("yaprak")}
          </p>
          <p className="bg-hedef">
            {tx("Günlük hedef:")} {GUNLUK_HEDEF_CICEK} {tx("çiçek")}
          </p>
        </div>
        <GunlukGorevler kayit={kayit} gun={gun} konusmaYok={konusmaYok} />
      </div>

      <div className="bg-sag">
        <div className="eyebrow">
          {tx("BUGÜN •")} {simdi.toLocaleDateString(yerel(), { day: "numeric", month: "long", weekday: "long" })}
        </div>
        <h2>
          {selam(simdi.getHours())}
          {ad ? `, ${ad}` : ""}!
        </h2>
        <p className="bg-mesaj">
          {korundu && tx("Dün ara verdin ama 🧊 seri dondurma serini korudu. ")}
          {kurtarildi && tx("Dünü güneşle suladın, serin kurtuldu. 🌱 ")}
          {koruyor
            ? tx(
                "Dün ara verdin; 🧊 seri dondurma {seri} günlük serini koruyor. Bugün bir yaprak sula, seri devam etsin.",
                { seri },
              )
            : o.tamam
              ? tx(
                  "Bugünkü hedef tamam! Bahçen pırıl pırıl. Devam etmek istersen en çok XP konuşmada: yaprak başına +20.",
                )
              : o.yaprak === 0
                ? seri && !seriBugun
                  ? tx("Serin {seri} gün. Bugün bir yaprak aç, seri devam etsin.", { seri })
                  : tx("Bugün ilk yaprağını aç, bahçeni sula.")
                : tx("Harika gidiyorsun! Hedefe {kalan} yaprak kaldı.", { kalan })}
        </p>

        <div className="bg-kartlar">
          <div className="bg-kart seri">
            <span aria-hidden>💧</span>
            <b data-testid="bugun-seri">{seri}</b>
            <small>{tx("günlük seri")}</small>
            <small
              className="bg-dondurma"
              data-testid="dondurma"
              title={tx("Seri dondurma: kaçırılan tek bir günü 7 günde bir kendiliğinden kapatır")}
            >
              🧊 {dondurmaKalan ? tx("{dondurmaKalan} gün sonra", { dondurmaKalan }) : tx("dondurma hazır")}
            </small>
          </div>
          <div className="bg-kart xp">
            <span aria-hidden>☀️</span>
            <b>+{xpBugun}</b>
            <small>{tx("bugünkü XP")}</small>
            {canlandirmaAcik && (
              <small
                className="bg-bakiye"
                data-testid="gunes-bakiye"
                title={tx(
                  "Harcanabilir güneş: toplam güneşinden harcadıkların düşülür; toplam güneşin ve ligin değişmez",
                )}
              >
                {gunesBakiyesi(kayit.xp, kayit.rozet?.h)} {tx("harcanabilir")}
              </small>
            )}
          </div>
          <div className="bg-kart cicek">
            <span aria-hidden>🌸</span>
            <b>
              {Math.min(o.cicek, GUNLUK_HEDEF_CICEK)}/{GUNLUK_HEDEF_CICEK}
            </b>
            <small>{tx("bugünkü çiçek")}</small>
          </div>
        </div>
        <BildirimOnerisi uid={uid} cicekActi={cicekActi} gun={gun} geriDonus={donusArasi !== null} />
        <EpostaSorusu uid={uid} cicekActi={cicekActi} />
        {canlandirma && <CanlandirmaKarti durum={canlandirma} />}
        {seriKorumaKartiGorunsunMu(tehlike, simdi.getHours()) && <SeriKorumaKarti tehlike={tehlike!} />}
        <div className="bg-ikili">
          {sozVar && <BahceSozuKarti kayit={kayit} gun={gun} />}
          <TazeleKarti
            ozet={tazeleOzeti(dilBahcesi(kayit.kelime ?? {}, paket.hedefDil), gun)}
            onKelimeler={onKelimeler}
            onTekrar={onKelimeTekrar}
          />
        </div>

        {donusArasi !== null && (
          <div className="bg-geri-donus" data-testid="geri-donus">
            <b>{tx("Tekrar hoş geldin! 🌷")}</b>
            <span>
              {tx("{gun} gün ara verdin. Kaldığın yer aşağıda; bir yaprakla başla, gerisi gelir.", {
                gun: donusArasi,
              })}
            </span>
            <HatirlatmaDugmesi uid={uid} />
          </div>
        )}
        <div className="bg-devam">
          <Image
            className="stg"
            src={`/img/seviye/${SEVIYE_SVG[hedef.lv] ?? "orman"}.svg`}
            unoptimized
            alt=""
            width={64}
            height={64}
          />
          <div className="bg-devam-yazi">
            <small>
              {tx("KALDIĞIN YER •")} {tx(seviye.ad).toLocaleUpperCase(yerel())}
            </small>
            <b lang={dil}>{kalip.kalip}</b>
            <span>
              {grupBasligi(kalip.grup)} {tx("• Çiçek")} {hedef.k + 1}/{seviye.kaliplar.length} • {biten}/
              {kalip.ogeler.length} {tx("yaprak")}
            </span>
            <i className="bg-bar">
              <i style={{ width: `${(biten / kalip.ogeler.length) * 100}%` }} />
            </i>
          </div>
        </div>
        {ilkSusayan && susayanKalip && (
          <button
            className={`bg-susayan ${ilkSusayan.durum}`}
            onClick={() => onDevam(ilkSusayan.lv, ilkSusayan.k)}
            data-testid="susayan-cicek"
          >
            <span className="bg-susayan-ikon" aria-hidden>
              {ilkSusayan.durum === "soldu" ? "🥀" : "💧"}
            </span>
            <span className="bg-susayan-yazi">
              <small>
                {susayan.length > 1
                  ? tx("{length} ÇİÇEĞİN SUSADI", { length: susayan.length })
                  : tx("BİR ÇİÇEĞİN SUSADI")}{" "}
                {tx("• TEKRAR ZAMANI")}
              </small>
              <b lang={dil}>{susayanKalip.kalip}</b>
              <span>
                {tx("{gun} gündür sulanmadı. Yapraklarının yarısını sula, yeniden canlansın.", {
                  gun: ilkSusayan.gecen,
                })}
              </span>
            </span>
            <span className="bg-susayan-git" aria-hidden>
              {tx("Sula →")}
            </span>
          </button>
        )}
        <div className="bg-dugmeler">
          <button className="btn" onClick={() => onDevam(hedef.lv, hedef.k)}>
            {biten ? tx("Kaldığın yerden devam et") : tx("Çiçeğe başla")}
          </button>
          <button className="btn ghost" onClick={onBahce}>
            {tx("Bahçeye git")}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Seri koruma kartı: akşam bildirimiyle aynı cümle; bildirimi kapalı olana da ulaşır. */
function SeriKorumaKarti({ tehlike }: { tehlike: SeriTehlikesi }) {
  const m = seriKorumaKarti(tehlike);
  return (
    <div
      className={`bg-seri-koruma${tehlike.dondurmaKurtarir ? " dondurma" : ""}`}
      data-testid="seri-koruma"
      role="status"
    >
      <b>{m.baslik}</b>
      <p>{m.govde}</p>
    </div>
  );
}

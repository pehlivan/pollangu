import Link from "next/link";
import { Suspense } from "react";
import { siralamalar, type Donem } from "@/lib/admin/metrikler";
import type { KullaniciOzeti } from "@/lib/admin/ozet";
import { bugunNo } from "@/lib/admin/zaman";
import { BECERI_ADI, BECERI_SIRASI } from "@/lib/uygulama/beceri";
import { BECERI_RENK, BECERI_SIMGE, sayi, yuzde } from "../_ortak/bicim";
import { AdminKapisi, Bos, Iskelet, Kart, OlcumYok, Ust, VeriZamani } from "../_ortak/ortak";

export const metadata = { title: "Sıralama" };

export default function SiralamaSayfasi({ searchParams }: PageProps<"/admin/siralama">) {
  return (
    <Suspense fallback={<Iskelet />}>
      <Icerik sp={searchParams} />
    </Suspense>
  );
}

const DONEMLER: { kod: Donem; ad: string }[] = [
  { kod: "7", ad: "Bu hafta (7 gün)" },
  { kod: "30", ad: "Bu ay (30 gün)" },
  { kod: "tum", ad: "Tüm zamanlar" },
];

function Liste({
  satirlar,
  birim,
  ek,
}: {
  satirlar: { o: KullaniciOzeti; deger: number; basari?: number | null }[];
  birim: string;
  ek?: boolean;
}) {
  if (!satirlar.length) return <Bos>Bu dönemde veri yok</Bos>;
  return (
    <ol style={{ display: "grid", gap: 6 }}>
      {satirlar.map((s, i) => (
        <li key={s.o.uid} style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <span
            style={{
              width: 24,
              textAlign: "center",
              fontFamily: "var(--font-marka)",
              fontSize: 16,
              color: i < 3 ? "#e0507a" : "var(--adm-soluk)",
            }}
          >
            {i + 1}
          </span>
          <Link
            className="ad"
            href={`/admin/kullanicilar/${s.o.uid}`}
            style={{ flex: 1, color: "var(--adm-teal)", fontWeight: 600 }}
          >
            {s.o.ad ?? s.o.eposta ?? s.o.uid}
            <span className="alt" style={{ fontWeight: 400, marginLeft: 6 }}>
              {s.o.cef}
            </span>
          </Link>
          <b style={{ fontVariantNumeric: "tabular-nums" }}>
            {sayi(s.deger)} {birim}
          </b>
          {ek && <span className="alt">{yuzde(s.basari)}</span>}
        </li>
      ))}
    </ol>
  );
}

async function Icerik({ sp }: { sp: PageProps<"/admin/siralama">["searchParams"] }) {
  const p = await sp;
  return (
    <AdminKapisi devam="/admin/siralama">
      {(_, veri) => {
        const tek = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
        const donem = (DONEMLER.find((d) => d.kod === tek(p.donem))?.kod ?? "7") as Donem;
        const svHam = tek(p.seviye);
        const seviye = svHam && /^[0-4]$/.test(svHam) ? Number(svHam) : undefined;
        const s = siralamalar(veri.kullanicilar, bugunNo(), donem, seviye);
        const bag = (d: Donem, sv?: number) => `/admin/siralama?donem=${d}${sv !== undefined ? `&seviye=${sv}` : ""}`;
        const donemAdi = DONEMLER.find((d) => d.kod === donem)!.ad;
        return (
          <>
            <Ust
              baslik="Başarılı öğrenciler"
              aciklama={<VeriZamani zaman={veri.zaman} />}
              sag={
                <div className="adm-segmentli" role="group" aria-label="Dönem">
                  {DONEMLER.map((d) => (
                    <Link key={d.kod} href={bag(d.kod, seviye)} aria-current={d.kod === donem ? "true" : undefined}>
                      {d.ad}
                    </Link>
                  ))}
                </div>
              }
            />
            <div className="adm-segmentli" role="group" aria-label="Seviye" style={{ marginBottom: 14 }}>
              <Link href={bag(donem)} aria-current={seviye === undefined ? "true" : undefined}>
                Tüm seviyeler
              </Link>
              {veri.dizin.seviyeler.map((x, i) => (
                <Link key={i} href={bag(donem, i)} aria-current={seviye === i ? "true" : undefined}>
                  {x.cef} · {x.ad}
                </Link>
              ))}
            </div>
            <p className="alt" style={{ marginBottom: 14, color: "var(--adm-soluk)" }}>
              Toplam XP, seri, yaprak ve çiçek sıralamaları tüm zamanlara aittir. Dönemlik ve beceri sıralamaları beceri
              kaydından gelir (kayıt başlamadan önceki çalışmalar dahil değildir).
            </p>
            <div className="adm-izgara genis">
              <Kart baslik="Genel ilk 10 · en yüksek XP">
                <Liste satirlar={s.xp} birim="XP" />
              </Kart>
              <Kart baslik={`En çok XP kazananlar · ${donemAdi}`}>
                <Liste satirlar={s.donemXp} birim="XP" />
              </Kart>
              <Kart baslik="En uzun güncel seri">
                <Liste satirlar={s.seri} birim="gün" />
              </Kart>
              <Kart baslik="En çok ders (yaprak) tamamlayanlar">
                <Liste satirlar={s.yaprak} birim="yaprak" />
              </Kart>
              <Kart baslik="En çok çiçek bitirenler">
                <Liste satirlar={s.cicek} birim="çiçek" />
              </Kart>
              <Kart baslik={`En düzenli çalışanlar · ${donemAdi}`} alt="Çalışılan farklı gün sayısı">
                <Liste satirlar={s.duzenli} birim="gün" />
              </Kart>
              <Kart baslik="En hızlı seviye atlayanlar">
                <OlcumYok neden="Seviye açılma tarihleri kaydedilmiyor" />
                <p className="alt" style={{ marginTop: 8 }}>
                  Seviyenin hangi gün açıldığı kaydedilmediği için hesaplanamıyor.
                </p>
              </Kart>
            </div>
            <h2 className="adm-bolum">Beceri sıralamaları · {donemAdi}</h2>
            <div className="adm-izgara genis">
              {BECERI_SIRASI.map((b) => (
                <Kart
                  key={b}
                  baslik={`${BECERI_SIMGE[b]} En başarılı ${BECERI_ADI[b]}`}
                  alt="Doğru cevap sayısı · sağda başarı oranı"
                  sag={<span style={{ width: 10, height: 10, borderRadius: 3, background: BECERI_RENK[b] }} />}
                >
                  <Liste satirlar={s.beceri[b]} birim="doğru" ek />
                </Kart>
              ))}
            </div>
          </>
        );
      }}
    </AdminKapisi>
  );
}

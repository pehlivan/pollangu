import Link from "next/link";
import { Suspense } from "react";
import { bildirimOzeti, type BildirimSatiri } from "@/lib/admin/bildirimOzeti";
import { bugunNo, tarihGun } from "@/lib/admin/zaman";
import { bildirimKayitlari } from "@/lib/bildirim/sunucu";
import { gunOnce, sayi, tarih, yuzde } from "../_ortak/bicim";
import { AdminKapisi, Bos, Iskelet, Kart, Stat, Ust, VeriZamani } from "../_ortak/ortak";

export const metadata = { title: "Bildirimler" };

/** Listede en fazla bu kadar satır gösterilir (en son aktif olanlar önce). */
const AZAMI_SATIR = 300;

export default function BildirimlerSayfasi({ searchParams }: PageProps<"/admin/bildirimler">) {
  return (
    <Suspense fallback={<Iskelet satir={1} />}>
      <Icerik sp={searchParams} />
    </Suspense>
  );
}

async function Icerik({ sp }: { sp: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await sp;
  const liste = p.liste === "kapali" ? "kapali" : "acik";
  return (
    <AdminKapisi devam="/admin/bildirimler">
      {async (_, veri) => {
        const kayitlar = await bildirimKayitlari().catch((e: Error) => {
          console.error("admin bildirim", e.message);
          return null;
        });
        if (!kayitlar) return <Bos>Bildirim abonelikleri okunamadı (servis hesabı?).</Bos>;
        const bugun = bugunNo();
        const o = bildirimOzeti(veri.kullanicilar, kayitlar, bugun);
        const satirlar = liste === "acik" ? o.acikListe : o.kapaliListe;
        return (
          <>
            <Ust
              baslik="Bildirimler"
              aciklama={
                <>
                  Web push bildirimlerini açan ve açmayan hesaplar. <VeriZamani zaman={veri.zaman} />
                </>
              }
            />
            <p className="adm-uyari" style={{ marginBottom: 14 }}>
              Bildirimler yalnız giriş yapmış ve profilinden (ya da ilk çiçekten sonra çıkan karttan) izin vermiş
              kullanıcıya gider. Misafirler, Android uygulaması ve ana ekrana eklenmemiş iPhone bu sayılarda yoktur.
            </p>
            <div className="adm-izgara">
              <Stat etiket="Bildirimi açık" deger={sayi(o.acik)} not={`${yuzde(o.oran)} · ${sayi(o.cihaz)} cihaz`} />
              <Stat etiket="Bildirimi kapalı" deger={sayi(o.kapali)} not={`${sayi(o.hesap)} hesabın`} />
              <Stat
                etiket="Son 7 günde aktif"
                deger={`${sayi(o.aktif7.acik)} / ${sayi(o.aktif7.acik + o.aktif7.kapali)}`}
                not={`açık / toplam · ${sayi(o.aktif7.kapali)} aktif kişi kapalı`}
              />
              <Stat
                etiket="Son 7 gün"
                deger={sayi(o.yeni7)}
                not={`yeni açan · ${sayi(o.hatirlatma7)} kişi akşam hatırlatması aldı`}
              />
            </div>
            <Kart
              baslik={liste === "acik" ? "Bildirimi açık olanlar" : "Bildirimi açmamış olanlar"}
              alt={
                satirlar.length > AZAMI_SATIR
                  ? `En son aktif ${sayi(AZAMI_SATIR)} kişi gösteriliyor (toplam ${sayi(satirlar.length)}).`
                  : `${sayi(satirlar.length)} kişi · en son aktif olan önce`
              }
              sag={
                <div className="adm-segmentli" role="group" aria-label="Liste">
                  <Link href="/admin/bildirimler?liste=acik" aria-current={liste === "acik" ? "true" : undefined}>
                    Açık ({sayi(o.acik)})
                  </Link>
                  <Link href="/admin/bildirimler?liste=kapali" aria-current={liste === "kapali" ? "true" : undefined}>
                    Kapalı ({sayi(o.kapali)})
                  </Link>
                </div>
              }
            >
              {satirlar.length ? (
                <Tablo satirlar={satirlar.slice(0, AZAMI_SATIR)} acik={liste === "acik"} bugun={bugun} />
              ) : (
                <Bos>{liste === "acik" ? "Henüz kimse bildirimleri açmadı." : "Herkes bildirimleri açmış."}</Bos>
              )}
            </Kart>
          </>
        );
      }}
    </AdminKapisi>
  );
}

function Tablo({ satirlar, acik, bugun }: { satirlar: BildirimSatiri[]; acik: boolean; bugun: number }) {
  return (
    <div className="adm-tablo-kap">
      <table className="adm-tablo">
        <thead>
          <tr>
            <th>Ad</th>
            <th>E-posta</th>
            <th>Son aktif</th>
            <th className="sag">Seri</th>
            <th className="sag">Çiçek</th>
            {acik && (
              <>
                <th className="sag">Cihaz</th>
                <th>Açtığı tarih</th>
                <th>Son akşam hatırlatması</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {satirlar.map((s) => (
            <tr key={s.uid}>
              <td>
                <Link className="ad" href={`/admin/kullanicilar/${s.uid}`}>
                  {s.ad ?? "(adsız)"}
                </Link>
              </td>
              <td>{s.eposta ?? "—"}</td>
              <td>{gunOnce(s.sonAktifGun, bugun)}</td>
              <td className="sag">{s.seri ? `${s.seri} 💧` : "—"}</td>
              <td className="sag">{sayi(s.cicek)}</td>
              {acik && (
                <>
                  <td className="sag">{sayi(s.cihaz)}</td>
                  <td>{tarih(s.acilis)}</td>
                  <td>{s.sonHatirlatma ? gunOnce(tarihGun(s.sonHatirlatma), bugun) : "—"}</td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

import Link from "next/link";
import { Suspense } from "react";
import { ogrenmeAnalizi } from "@/lib/admin/metrikler";
import { bugunNo, HAFTA_GUNLERI } from "@/lib/admin/zaman";
import { gunOnce, sayi, yuzde } from "../_ortak/bicim";
import { AdminKapisi, Bos, Iskelet, Kart, OlcumYok, Stat, Ust, VeriZamani, Yatay } from "../_ortak/ortak";

export const metadata = { title: "Öğrenme analitiği" };

export default function OgrenmeSayfasi() {
  return (
    <Suspense fallback={<Iskelet />}>
      <Icerik />
    </Suspense>
  );
}

function CicekTablosu({
  satirlar,
}: {
  satirlar: {
    id: string;
    ad: string;
    kalip: string;
    seviyeAdi: string;
    sira: number;
    baslayan: number;
    biten: number;
    oran: number | null;
  }[];
}) {
  if (!satirlar.length) return <Bos>Henüz veri yok</Bos>;
  return (
    <table className="adm-tablo">
      <thead>
        <tr>
          <th>Çiçek</th>
          <th className="sag">Başlayan</th>
          <th className="sag">Bitiren</th>
          <th className="sag">Oran</th>
        </tr>
      </thead>
      <tbody>
        {satirlar.map((c) => (
          <tr key={c.id}>
            <td title={c.kalip}>
              {c.seviyeAdi} #{c.sira + 1} · {c.ad}
              <div className="alt" lang="en">
                {c.kalip}
              </div>
            </td>
            <td className="sag">{sayi(c.baslayan)}</td>
            <td className="sag">{sayi(c.biten)}</td>
            <td className="sag">{yuzde(c.oran)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

async function Icerik() {
  return (
    <AdminKapisi devam="/admin/ogrenme">
      {(_, veri) => {
        const bugun = bugunNo();
        const a = ogrenmeAnalizi(veri.kullanicilar, veri.dizin, bugun);
        const enYogun = [...a.seviyeDagilimi].sort((x, y) => y.deger - x.deger)[0];
        const enAktifGun = a.haftaIstat.some(Boolean)
          ? HAFTA_GUNLERI[a.haftaIstat.indexOf(Math.max(...a.haftaIstat))]
          : null;
        return (
          <>
            <Ust baslik="Öğrenme analitiği" aciklama={<VeriZamani zaman={veri.zaman} />} />
            <div className="adm-izgara">
              <Stat
                etiket="En yoğun seviye"
                kucuk
                deger={enYogun && enYogun.deger ? enYogun.etiket : "—"}
                not={enYogun ? `${sayi(enYogun.deger)} kullanıcı` : undefined}
              />
              <Stat
                etiket="Başlanmış çiçek"
                deger={`${sayi(a.baslananCicekSayisi)} / ${sayi(a.toplamCicek)}`}
                not="En az bir kullanıcının yaprak açtığı çiçek"
              />
              <Stat
                etiket="Günlük ortalama öğrenen"
                deger={a.gunlukOgrenen === null ? <OlcumYok /> : sayi(a.gunlukOgrenen, 1)}
                not={
                  a.istatGunSayisi
                    ? `Son 30 günün kayıtlı ${a.istatGunSayisi} gününden`
                    : "Beceri kaydı başlayınca dolar"
                }
              />
              <Stat
                etiket="Günlük ortalama yaprak"
                deger={a.gunlukYaprak === null ? <OlcumYok /> : sayi(a.gunlukYaprak, 1)}
              />
              <Stat
                etiket="En aktif gün"
                kucuk
                deger={enAktifGun ?? <OlcumYok />}
                not="Beceri kaydındaki çalışma günlerine göre"
              />
              <Stat
                etiket="İlerlemesi durmuş"
                deger={sayi(a.durmus.length)}
                not={
                  <Link href="/admin/kullanicilar?pasifGun=14&sirala=yaprak">Başlamış, 14+ gündür çalışmıyor →</Link>
                }
              />
              <Stat
                etiket="En hızlı seviye atlayanlar"
                kucuk
                deger={<OlcumYok neden="Seviye açılma tarihleri kaydedilmiyor" />}
                not="Seviye açılma tarihleri kaydedilmiyor"
              />
            </div>

            <h2 className="adm-bolum">Seviyeler ve aşamalar</h2>
            <div className="adm-izgara genis">
              <Kart baslik="Seviyelere göre kullanıcı" alt="Açık olan en yüksek seviye (testle ya da %70 kuralıyla)">
                <Yatay veri={a.seviyeDagilimi} />
              </Kart>
              <Kart baslik="Seviyeler arası geçiş" alt="Her seviyeye ulaşmış kullanıcı sayısı">
                <Yatay veri={a.seviyeDagilimi.map((s) => ({ etiket: s.etiket, deger: s.ulasan }))} renk="#5b5fc7" />
              </Kart>
              <Kart baslik="Öğrenme aşamaları" alt="XP'ye göre: Tohum 0, Filiz 100, Çiçek 300, Ağaç 600, Orman 1000">
                <Yatay veri={a.asamaDagilimi} renk="#e0507a" />
              </Kart>
              <Kart baslik="XP dağılımı">
                <Yatay veri={a.xpDagilimi} renk="#b97f00" />
              </Kart>
            </div>

            <h2 className="adm-bolum">Çiçekler (dersler)</h2>
            <div className="adm-izgara genis">
              <Kart baslik="En çok tamamlanan çiçekler">
                <CicekTablosu satirlar={a.enCokBiten} />
              </Kart>
              <Kart baslik="En az tamamlanan çiçekler" alt="Başlanmış çiçekler arasında bitirme oranı en düşük olanlar">
                <CicekTablosu satirlar={a.enAzBiten} />
              </Kart>
              <Kart baslik="Sorunlu çiçekler" alt="En az 3 kişinin başladığı, bitirme oranı en düşük çiçekler">
                <CicekTablosu satirlar={a.sorunlu} />
              </Kart>
              <Kart
                baslik="Bırakma noktaları"
                alt={`7+ gündür çalışmayan ${sayi(a.birakanSayisi)} kişinin kaldığı en ileri çiçek`}
              >
                <Yatay
                  veri={a.birakma.map((b) => ({ etiket: `${b.seviyeAdi} #${b.sira + 1} · ${b.ad}`, deger: b.n }))}
                />
              </Kart>
            </div>

            <h2 className="adm-bolum">Çalışma alışkanlıkları</h2>
            <div className="adm-izgara genis">
              <Kart baslik="Haftanın günleri (kesin)" alt="Beceri kaydında çalışılan gün sayısı">
                {a.haftaIstat.some(Boolean) ? (
                  <Yatay veri={HAFTA_GUNLERI.map((h, i) => ({ etiket: h, deger: a.haftaIstat[i]! }))} />
                ) : (
                  <OlcumYok />
                )}
              </Kart>
              <Kart baslik="Haftanın günleri (yaklaşık)" alt="Yaprakların son sulandığı güne göre">
                <Yatay veri={HAFTA_GUNLERI.map((h, i) => ({ etiket: h, deger: a.haftaSulama[i]! }))} />
              </Kart>
              <Kart
                baslik="İlerlemesi durmuş kullanıcılar"
                alt="Başlamış, 14+ gündür çalışmıyor (en çok yaprak açanlar)"
              >
                {a.durmus.length ? (
                  <table className="adm-tablo">
                    <tbody>
                      {a.durmus.slice(0, 10).map((u) => (
                        <tr key={u.uid}>
                          <td>
                            <Link className="ad" href={`/admin/kullanicilar/${u.uid}`}>
                              {u.ad ?? u.eposta ?? u.uid}
                            </Link>
                          </td>
                          <td>
                            {u.cef} · {u.seviyeAdi}
                          </td>
                          <td className="sag">{sayi(u.yaprak)} yaprak</td>
                          <td className="sag">{gunOnce(u.sonOgrenmeGun, bugun)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <Bos>Durmuş kullanıcı yok</Bos>
                )}
              </Kart>
            </div>
          </>
        );
      }}
    </AdminKapisi>
  );
}

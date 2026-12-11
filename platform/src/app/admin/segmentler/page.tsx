import Link from "next/link";
import { Suspense } from "react";
import { filtreAciklamasi, filtreCoz, filtrele, HAZIR_GRUPLAR } from "@/lib/admin/filtre";
import { segmentler } from "@/lib/admin/sunucu/yonetim";
import { bugunNo } from "@/lib/admin/zaman";
import { sayi, tarih } from "../_ortak/bicim";
import { AdminKapisi, Bos, Iskelet, Kart, Ust, VeriZamani } from "../_ortak/ortak";
import { SegmentSil } from "./SegmentSil";

export const metadata = { title: "Segmentler" };

export default function SegmentlerSayfasi() {
  return (
    <Suspense fallback={<Iskelet satir={1} />}>
      <Icerik />
    </Suspense>
  );
}

async function Icerik() {
  return (
    <AdminKapisi devam="/admin/segmentler">
      {async (_, veri) => {
        const bugun = bugunNo();
        const kayitli = await segmentler();
        const adlar = veri.dizin.seviyeler.map((s) => `${s.ad} (${s.cef})`);
        return (
          <>
            <Ust
              baslik="Kullanıcı segmentleri"
              aciklama={
                <>
                  Yeni segment: <Link href="/admin/kullanicilar">Kullanıcılar</Link> sayfasında filtreleri seç,
                  &quot;Segment olarak kaydet&quot;e bas. Sayılar her açılışta güncel veriden hesaplanır. ·{" "}
                  <VeriZamani zaman={veri.zaman} />
                </>
              }
            />
            <Kart baslik="Kaydedilmiş segmentler" alt={`${kayitli.length} segment`}>
              {kayitli.length ? (
                <div className="adm-tablo-kap">
                  <table className="adm-tablo">
                    <thead>
                      <tr>
                        <th>Ad</th>
                        <th>Filtreler</th>
                        <th className="sag">Kişi</th>
                        <th>Oluşturan</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {kayitli.map((s) => {
                        const f = filtreCoz(s.filtre, bugun);
                        const n = filtrele(veri.kullanicilar, f, bugun).length;
                        const grup = HAZIR_GRUPLAR.find((g) => g.kod === s.filtre.grup);
                        return (
                          <tr key={s.id}>
                            <td>
                              <Link className="ad" href={`/admin/kullanicilar?${new URLSearchParams(s.filtre)}`}>
                                {s.ad}
                              </Link>
                              {s.aciklama && <div className="alt">{s.aciklama}</div>}
                            </td>
                            <td style={{ whiteSpace: "normal" }}>
                              {grup && <span className="adm-cip pembe">{grup.ad}</span>}{" "}
                              {filtreAciklamasi(f, adlar).map((c) => (
                                <span key={c} className="adm-cip" style={{ margin: 2 }}>
                                  {c}
                                </span>
                              ))}
                            </td>
                            <td className="sag">
                              <b>{sayi(n)}</b>
                            </td>
                            <td>
                              {s.olusturan ?? "—"}
                              <div className="alt">{tarih(s.zaman)}</div>
                            </td>
                            <td className="sag">
                              <SegmentSil id={s.id} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Bos>Henüz kayıtlı segment yok.</Bos>
              )}
            </Kart>

            <h2 className="adm-bolum">Hazır gruplar</h2>
            <div className="adm-izgara">
              {HAZIR_GRUPLAR.map((g) => {
                const n = filtrele(veri.kullanicilar, g.filtre(bugun), bugun).length;
                return (
                  <Link key={g.kod} href={`/admin/kullanicilar?grup=${g.kod}`} className="adm-kart adm-stat">
                    <div className="etiket">{g.ad}</div>
                    <div className="deger">{sayi(n)}</div>
                    <div className="not">{g.aciklama}</div>
                  </Link>
                );
              })}
            </div>
            <p className="alt" style={{ marginTop: 10, color: "var(--adm-soluk)" }}>
              Beceriye dayalı gruplar (odaklı, zorlanan) beceri kaydı başladıktan sonraki verilerle dolar.
            </p>
          </>
        );
      }}
    </AdminKapisi>
  );
}

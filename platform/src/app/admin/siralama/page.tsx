import Link from "next/link";
import { Suspense } from "react";
import { SIRALAMA_OLCUTLERI, siralamaTablosu, type Donem, type SiralamaOlcutu } from "@/lib/admin/metrikler";
import { sayilanKullanicilar } from "@/lib/admin/ozet";
import { bugunNo } from "@/lib/admin/zaman";
import { BECERI_SIRASI } from "@/lib/uygulama/beceri";
import { BECERI_SIMGE, sayi, yuzde } from "../_ortak/bicim";
import { AdminKapisi, Bos, Iskelet, Kart, Ust, VeriZamani } from "../_ortak/ortak";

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

async function Icerik({ sp }: { sp: PageProps<"/admin/siralama">["searchParams"] }) {
  const p = await sp;
  return (
    <AdminKapisi devam="/admin/siralama">
      {(_, veri) => {
        const tek = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
        const donem = (DONEMLER.find((d) => d.kod === tek(p.donem))?.kod ?? "7") as Donem;
        const svHam = tek(p.seviye);
        const seviye = svHam && /^[0-4]$/.test(svHam) ? Number(svHam) : undefined;
        const olcut = (SIRALAMA_OLCUTLERI.find((o) => o.kod === tek(p.olcut))?.kod ?? "xp") as SiralamaOlcutu;
        const satirlar = siralamaTablosu(sayilanKullanicilar(veri.kullanicilar), bugunNo(), donem, olcut, seviye);
        const bag = (d: Donem, sv: number | undefined, o: SiralamaOlcutu) =>
          `/admin/siralama?donem=${d}&olcut=${o}${sv !== undefined ? `&seviye=${sv}` : ""}`;
        const donemAdi = DONEMLER.find((d) => d.kod === donem)!.ad;
        const Baslik = ({ kod, children }: { kod: SiralamaOlcutu; children: React.ReactNode }) => (
          <th className="sag">
            <Link href={bag(donem, seviye, kod)} aria-current={olcut === kod ? "true" : undefined}>
              {children}
              {olcut === kod ? " ▼" : ""}
            </Link>
          </th>
        );
        return (
          <>
            <Ust
              baslik="Başarılı öğrenciler"
              aciklama={<VeriZamani zaman={veri.zaman} />}
              sag={
                <div className="adm-segmentli" role="group" aria-label="Dönem">
                  {DONEMLER.map((d) => (
                    <Link
                      key={d.kod}
                      href={bag(d.kod, seviye, olcut)}
                      aria-current={d.kod === donem ? "true" : undefined}
                    >
                      {d.ad}
                    </Link>
                  ))}
                </div>
              }
            />
            <div className="adm-segmentli" role="group" aria-label="Seviye" style={{ marginBottom: 14 }}>
              <Link href={bag(donem, undefined, olcut)} aria-current={seviye === undefined ? "true" : undefined}>
                Tüm seviyeler
              </Link>
              {veri.dizin.seviyeler.map((x, i) => (
                <Link key={i} href={bag(donem, i, olcut)} aria-current={seviye === i ? "true" : undefined}>
                  {x.cef} · {x.ad}
                </Link>
              ))}
            </div>
            <Kart
              baslik={`İlk ${satirlar.length || 50} · ${SIRALAMA_OLCUTLERI.find((o) => o.kod === olcut)!.ad}`}
              alt={`Sıralamak için sütun başlığına dokun. Toplam XP, seri, yaprak ve çiçek tüm zamanlara; dönem XP, çalışılan gün ve beceriler "${donemAdi}" dönemine ait (beceri kaydından). Yönetici, editör ve "test" etiketliler sayılmaz.`}
            >
              {satirlar.length ? (
                <div className="adm-tablo-kap">
                  <table className="adm-tablo" data-testid="siralama-tablo">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Ad</th>
                        <Baslik kod="xp">XP</Baslik>
                        <Baslik kod="donemXp">Dönem XP</Baslik>
                        <Baslik kod="seri">Seri</Baslik>
                        <Baslik kod="yaprak">Yaprak</Baslik>
                        <Baslik kod="cicek">Çiçek</Baslik>
                        <Baslik kod="gun">Gün</Baslik>
                        {BECERI_SIRASI.map((b) => (
                          <Baslik key={b} kod={b}>
                            {BECERI_SIMGE[b]}
                          </Baslik>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {satirlar.map((r, i) => (
                        <tr key={r.o.uid}>
                          <td>{i + 1}</td>
                          <td>
                            <Link className="ad" href={`/admin/kullanicilar/${r.o.uid}`}>
                              {r.o.ad ?? r.o.eposta ?? r.o.uid}
                            </Link>
                            <span className="alt" style={{ marginLeft: 6 }}>
                              {r.o.cef}
                            </span>
                          </td>
                          <td className="sag">{sayi(r.xp)}</td>
                          <td className="sag">{sayi(r.donemXp)}</td>
                          <td className="sag">{sayi(r.seri)}</td>
                          <td className="sag">{sayi(r.yaprak)}</td>
                          <td className="sag">{sayi(r.cicek)}</td>
                          <td className="sag">{sayi(r.gun)}</td>
                          {BECERI_SIRASI.map((b) => (
                            <td key={b} className="sag" title={`Başarı ${yuzde(r.beceri[b].basari)}`}>
                              {sayi(r.beceri[b].dogru)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Bos>Bu dönemde ve seviyede veri yok</Bos>
              )}
            </Kart>
          </>
        );
      }}
    </AdminKapisi>
  );
}

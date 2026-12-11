import Link from "next/link";
import { Suspense } from "react";
import { genelBakis } from "@/lib/admin/metrikler";
import { aralikCoz, gunEtiketi, bugunNo } from "@/lib/admin/zaman";
import { CizgiGrafik, CubukGrafik } from "./_ortak/Grafik";
import { gunOnce, sayi, tarih } from "./_ortak/bicim";
import { AdminKapisi, AralikSecici, Iskelet, Kart, OlcumYok, Stat, Ust, VeriZamani, Yatay } from "./_ortak/ortak";

export const metadata = { title: "Genel bakış" };

export default function GenelBakisSayfasi({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<Iskelet />}>
      <Icerik sp={searchParams} />
    </Suspense>
  );
}

async function Icerik({ sp }: { sp: PageProps<"/admin">["searchParams"] }) {
  const p = await sp;
  return (
    <AdminKapisi devam="/admin">
      {(_, veri) => {
        const bugun = bugunNo();
        const tek = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
        const aralik = aralikCoz({ aralik: tek(p.aralik), bas: tek(p.bas), bit: tek(p.bit) }, bugun);
        const m = genelBakis(veri.kullanicilar, aralik, bugun);
        const k = m.kullanici;
        const o = m.ogrenme;
        const istatNotu = o.istatBaslangici
          ? `Beceri kaydı ${gunEtiketi(o.istatBaslangici, true)} tarihinde başladı; öncesi için bu veri yok.`
          : "Beceri kaydı henüz hiç veri almadı (yeni sürüm yayına girdikten ve kural yayınlandıktan sonra dolmaya başlar).";
        return (
          <>
            <Ust
              baslik="Genel bakış"
              aciklama={<VeriZamani zaman={veri.zaman} />}
              sag={<AralikSecici aralik={aralik} yol="/admin" />}
            />

            <div className="adm-izgara">
              <Stat
                etiket="Toplam kayıtlı kullanıcı"
                deger={sayi(k.toplam)}
                not={`${sayi(k.bulutlu)} kişinin ilerlemesi bulutta`}
              />
              <Stat
                etiket="Bugün kayıt olan"
                deger={sayi(k.bugun)}
                not={`Son 7 gün: ${sayi(k.son7)} · Son 30 gün: ${sayi(k.son30)}`}
              />
              <Stat
                etiket={`Yeni kayıt (${aralik.etiket.toLocaleLowerCase("tr")})`}
                deger={sayi(k.aralik)}
                not={
                  k.artis === null
                    ? "Önceki dönemde kayıt yok, oran hesaplanamaz"
                    : `Önceki döneme göre ${k.artis >= 0 ? "+" : "−"}%${sayi(Math.abs(k.artis), 1)} (${sayi(k.onceki)} → ${sayi(k.aralik)})`
                }
              />
              <Stat
                etiket="Bugün İngilizce çalışan"
                deger={sayi(k.bugunCalisan)}
                not="Bugün en az bir yaprak sulayan kullanıcı"
              />
              <Stat etiket="Günlük aktif (DAU)" deger={sayi(k.dau)} not="Bugün giriş yapan ya da çalışan" />
              <Stat etiket="Haftalık aktif (WAU)" deger={sayi(k.wau)} not="Son 7 gün" />
              <Stat etiket="Aylık aktif (MAU)" deger={sayi(k.mau)} not="Son 30 gün" />
              <Stat
                etiket="Aktif / pasif"
                deger={`${sayi(k.aktif)} / ${sayi(k.pasif)}`}
                not={`Aktif: son 30 günde gelen.${k.kapali ? ` Kapalı hesap: ${sayi(k.kapali)}` : ""}`}
              />
            </div>

            <h2 className="adm-bolum">Öğrenme</h2>
            <div className="adm-izgara">
              <Stat
                etiket="Tamamlanan yaprak (ders)"
                deger={sayi(o.yaprak)}
                not="Her yaprak bir cümle; tüm kullanıcılar"
              />
              <Stat etiket="Tamamlanan çiçek" deger={sayi(o.cicek)} not="8 yaprağı da açılmış çiçekler" />
              <Stat etiket="Toplam XP" deger={sayi(o.xp)} not={`Kullanıcı başına ortalama ${sayi(o.ortXp, 1)}`} />
              <Stat
                etiket="Ortalama ilerleme"
                deger={o.ortSeviyeOrani === null ? "—" : `%${sayi(o.ortSeviyeOrani, 1)}`}
                not={`Mevcut seviyede. Tüm içerikte: %${sayi(o.ortGenelOran, 2)}`}
              />
              <Stat
                etiket={`Çiçek oturumu (${aralik.etiket.toLocaleLowerCase("tr")})`}
                deger={o.istatBaslangici ? sayi(o.oturum) : <OlcumYok />}
                not={o.istatBaslangici ? "Başlanan çiçek sayısı (beceri kaydından)" : "Beceri kaydı başlayınca dolar"}
              />
              <Stat
                etiket="Ortalama çalışma sıklığı"
                deger={o.ortCalismaGunu === null ? <OlcumYok /> : `${sayi(o.ortCalismaGunu, 1)} gün`}
                not={`Seçili aralıkta çalışan kişi başına çalışılan gün`}
              />
              <Stat
                etiket="Günlük seri"
                deger={o.ortSeri === null ? "—" : `${sayi(o.ortSeri, 1)} gün`}
                not={`Serisi olanların ortalaması · En uzun: ${sayi(o.enUzunSeri)} gün`}
              />
              <Stat
                etiket="Geri dönüş (7. gün)"
                deger={o.geriDonus.g7.oran === null ? "—" : `%${sayi(o.geriDonus.g7.oran, 1)}`}
                not={`1. gün: ${o.geriDonus.g1.oran === null ? "—" : `%${sayi(o.geriDonus.g1.oran, 1)}`} · 30. gün: ${o.geriDonus.g30.oran === null ? "—" : `%${sayi(o.geriDonus.g30.oran, 1)}`}`}
              />
            </div>

            <h2 className="adm-bolum">Grafikler · {aralik.etiket}</h2>
            <div className="adm-izgara genis">
              <Kart baslik="Yeni kayıtlar" alt="Firebase Authentication kayıt tarihine göre (kesin)">
                <CubukGrafik veri={m.grafik.kayit} birim="kayıt" />
              </Kart>
              <Kart baslik="Toplam kullanıcı" alt="Dönem sonunda kayıtlı kullanıcı sayısı">
                <CizgiGrafik
                  etiketler={m.grafik.toplamKullanici.map((n) => n.etiket)}
                  seriler={[
                    { ad: "Kullanıcı", renk: "#287677", degerler: m.grafik.toplamKullanici.map((n) => n.deger) },
                  ]}
                />
              </Kart>
              <Kart baslik="Öğrenen kullanıcı" alt={istatNotu}>
                <CubukGrafik veri={m.grafik.ogrenen} birim="kişi" renk="#5b5fc7" />
              </Kart>
              <Kart baslik="Kazanılan XP" alt={istatNotu}>
                <CubukGrafik veri={m.grafik.xp} birim="XP" renk="#b97f00" />
              </Kart>
              <Kart baslik="Tamamlanan yaprak" alt={istatNotu}>
                <CubukGrafik veri={m.grafik.yaprak} birim="yaprak" renk="#e0507a" />
              </Kart>
              <Kart
                baslik="Yaprak sulama (yaklaşık)"
                alt="Her yaprağın SON sulandığı güne göre. Tekrar sulanan yaprak eski gününden düşer; geçmiş eksik görünebilir."
              >
                <CubukGrafik veri={m.grafik.sulama} birim="yaprak" />
              </Kart>
            </div>

            <div className="adm-izgara genis" style={{ marginTop: 14 }}>
              <Kart baslik="Günlük seri dağılımı" alt="Güncel seri (son çalışma bugün ya da dünse)">
                <Yatay veri={o.seriDagilimi} />
              </Kart>
              <Kart
                baslik="Bağlılık"
                alt="Kayıttan en az N gün sonra hâlâ gelen kullanıcıların oranı (son aktiviteye göre)"
              >
                <Yatay
                  bicim={(n) => `%${sayi(n, 1)}`}
                  veri={(
                    [
                      ["1. gün", o.geriDonus.g1],
                      ["7. gün", o.geriDonus.g7],
                      ["30. gün", o.geriDonus.g30],
                    ] as const
                  ).map(([e, g]) => ({
                    etiket: `${e} (${sayi(g.taban)} kişi)`,
                    deger: g.oran ?? 0,
                  }))}
                />
              </Kart>
              <Kart baslik="Son giriş yapanlar" sag={<Link href="/admin/kullanicilar?sirala=sonAktif">Tümü →</Link>}>
                {k.sonGirisler.length ? (
                  <table className="adm-tablo">
                    <tbody>
                      {k.sonGirisler.map((u) => (
                        <tr key={u.uid}>
                          <td>
                            <Link className="ad" href={`/admin/kullanicilar/${u.uid}`}>
                              {u.ad ?? u.eposta ?? u.uid}
                            </Link>
                          </td>
                          <td className="sag">{tarih(u.sonGiris, true)}</td>
                          <td className="sag" style={{ color: "var(--adm-soluk)" }}>
                            Çalışma: {gunOnce(u.sonOgrenmeGun, bugun)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="adm-bos">Henüz giriş yok</p>
                )}
              </Kart>
            </div>
          </>
        );
      }}
    </AdminKapisi>
  );
}

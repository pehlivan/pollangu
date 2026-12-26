import Link from "next/link";
import { Suspense } from "react";
import { GRUPLAR } from "@/lib/admin/geriCagirma";
import { beceriAnalizi, genelBakis, ogrenmeAnalizi } from "@/lib/admin/metrikler";
import { bugunOnerileri, ZAYIF_BECERI_DENEME } from "@/lib/admin/oneriler";
import { geriCagirmaVerisi } from "@/lib/admin/sunucu/geriCagirma";
import { sayilanKullanicilar } from "@/lib/admin/ozet";
import { aralikCoz, gunEtiketi, bugunNo } from "@/lib/admin/zaman";
import { BECERI_ADI } from "@/lib/uygulama/beceri";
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
      {async (_, veri) => {
        const bugun = bugunNo();
        const tek = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
        const aralik = aralikCoz({ aralik: tek(p.aralik), bas: tek(p.bas), bit: tek(p.bit) }, bugun);
        const liste = sayilanKullanicilar(veri.kullanicilar);
        const m = genelBakis(liste, aralik, bugun);
        const oneriler = bugunOnerileri(await oneriGirdisi(liste, veri.dizin, bugun));
        const k = m.kullanici;
        const o = m.ogrenme;
        const istatNotu = o.istatBaslangici
          ? `Beceri kaydı ${gunEtiketi(o.istatBaslangici, true)} tarihinde başladı; öncesi için bu veri yok.`
          : "Beceri kaydı henüz hiç veri almadı (yeni sürüm yayına girdikten ve kural yayınlandıktan sonra dolmaya başlar).";
        return (
          <>
            <Ust
              baslik="Genel bakış"
              aciklama={
                <>
                  <VeriZamani zaman={veri.zaman} />
                  <span className="alt" style={{ color: "var(--adm-soluk)", fontSize: 12, marginLeft: 8 }}>
                    Yönetici, editör ve &quot;test&quot; etiketli hesaplar sayılmaz.
                  </span>
                </>
              }
              sag={<AralikSecici aralik={aralik} yol="/admin" />}
            />

            <section className="adm-kart adm-oneriler" data-testid="bugun-oneriler">
              <header>
                <div>
                  <h2>Bugün ne yapmalı?</h2>
                  <div className="alt">Veriden kurala dayalı en fazla 3 öneri</div>
                </div>
              </header>
              {oneriler.length ? (
                <ol>
                  {oneriler.map((o) => (
                    <li key={o.baslik}>
                      <span className="simge" aria-hidden>
                        {o.simge}
                      </span>
                      <div>
                        <b>{o.baslik}</b>
                        <p className="alt">{o.aciklama}</p>
                      </div>
                      <Link className="adm-dugme" href={o.bag}>
                        {o.dugme} →
                      </Link>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="adm-bos">Bugün acil bir şey görünmüyor 🌷</p>
              )}
            </section>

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
                not={`1. gün: ${donusYazi(o.geriDonus.g1.oran)} · 30. gün: ${donusYazi(o.geriDonus.g30.oran, 30)}`}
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
                  )
                    .filter(([, g]) => g.oran !== null)
                    .map(([e, g]) => ({
                      etiket: `${e} (${sayi(g.taban)} kişi)`,
                      deger: g.oran!,
                    }))}
                />
                {[o.geriDonus.g1, o.geriDonus.g7, o.geriDonus.g30].some((g) => g.oran === null) && (
                  <p className="alt" style={{ marginTop: 8 }}>
                    Boş kalan günler: kayıt tarihinden o kadar gün geçmiş kullanıcı henüz yok.
                  </p>
                )}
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

/** Geri dönüş oranı yazısı; o kadar gün geçmiş kullanıcı yoksa "—" yerine açıklama. */
function donusYazi(oran: number | null, gun?: number) {
  if (oran !== null) return `%${sayi(oran, 1)}`;
  return gun ? `henüz ${gun} günü dolan kullanıcı yok` : "—";
}

/** "Bugün ne yapmalı?" kartının girdisi: geri çağırma grupları, kayıt eğilimi, sorunlu çiçek, zayıf beceri. */
async function oneriGirdisi(
  liste: Parameters<typeof genelBakis>[0],
  dizin: Parameters<typeof ogrenmeAnalizi>[1],
  bugun: number,
) {
  const gc = await geriCagirmaVerisi().catch(() => null);
  const geriCagirma =
    gc && gc.bildirimOkundu
      ? (Object.fromEntries(
          GRUPLAR.map((g) => [
            g.kod,
            gc.satirlar.filter((x) => x.grup === g.kod && x.uygun && (x.kanal.push || x.kanal.eposta)).length,
          ]),
        ) as Record<(typeof GRUPLAR)[number]["kod"], number>)
      : null;
  const kayitArasi = (bas: number, bit: number) =>
    liste.filter((o) => o.kayitGun !== null && o.kayitGun > bas && o.kayitGun <= bit).length;
  const beceri = beceriAnalizi(liste, dizin, aralikCoz({ aralik: "30" }, bugun));
  const zayif = beceri.satirlar
    .filter((s) => s.dogru + s.yanlis >= ZAYIF_BECERI_DENEME && s.oran.basari !== null)
    .sort((a, b) => a.oran.basari! - b.oran.basari!)[0];
  return {
    geriCagirma,
    kayit: { son7: kayitArasi(bugun - 7, bugun), onceki7: kayitArasi(bugun - 14, bugun - 7) },
    sorunluCicek: ogrenmeAnalizi(liste, dizin, bugun).sorunluSayisi,
    zayifBeceri: zayif
      ? { ad: BECERI_ADI[zayif.beceri], basari: zayif.oran.basari!, deneme: zayif.dogru + zayif.yanlis }
      : null,
  };
}

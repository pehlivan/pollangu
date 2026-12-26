import Link from "next/link";
import { Suspense } from "react";
import { beceriAnalizi, istatBaslangici } from "@/lib/admin/metrikler";
import { baskinBeceri, sayilanKullanicilar } from "@/lib/admin/ozet";
import { aralikCoz, gunEtiketi, bugunNo } from "@/lib/admin/zaman";
import { BECERI_ADI, BECERI_SIRASI } from "@/lib/uygulama/beceri";
import type { Beceri } from "@/lib/uygulama/kayit";
import { CizgiGrafik } from "../_ortak/Grafik";
import { BECERI_EN, BECERI_RENK, BECERI_SIMGE, sayi, sure, yuzde } from "../_ortak/bicim";
import { AdminKapisi, AralikSecici, Iskelet, Kart, OlcumYok, Stat, Ust, VeriZamani, Yatay } from "../_ortak/ortak";

export const metadata = { title: "Dört beceri" };

export default function BecerilerSayfasi({ searchParams }: PageProps<"/admin/beceriler">) {
  return (
    <Suspense fallback={<Iskelet />}>
      <Icerik sp={searchParams} />
    </Suspense>
  );
}

const ad = (b: Beceri) => `${BECERI_SIMGE[b]} ${BECERI_ADI[b]}`;
const EN_AZ_DENEME = 20;

async function Icerik({ sp }: { sp: PageProps<"/admin/beceriler">["searchParams"] }) {
  const p = await sp;
  return (
    <AdminKapisi devam="/admin/beceriler">
      {(_, veri) => {
        const tek = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
        const bugun = bugunNo();
        const aralik = aralikCoz({ aralik: tek(p.aralik), bas: tek(p.bas), bit: tek(p.bit) }, bugun);
        const svHam = tek(p.seviye);
        const seviye = svHam && /^[0-4]$/.test(svHam) ? Number(svHam) : undefined;
        const liste = sayilanKullanicilar(veri.kullanicilar);
        const a = beceriAnalizi(liste, veri.dizin, aralik, seviye);
        const bas = istatBaslangici(liste);
        const ek: Record<string, string> = seviye === undefined ? {} : { seviye: String(seviye) };
        const svBag = (s?: number) => {
          const q = new URLSearchParams({ aralik: aralik.kod });
          if (aralik.kod === "ozel") {
            q.set("bas", tek(p.bas) ?? "");
            q.set("bit", tek(p.bit) ?? "");
          }
          if (s !== undefined) q.set("seviye", String(s));
          return `/admin/beceriler?${q}`;
        };

        const yaprak = (b: Beceri) => a.satirlar.find((x) => x.beceri === b)!;
        const toplamYaprak = a.satirlar.reduce((t, s) => t + s.dogru + s.atlanan, 0);
        const enCok = [...a.satirlar].sort((x, y) => y.dogru + y.atlanan - (x.dogru + x.atlanan))[0]!;
        const yeterli = a.satirlar.filter((s) => s.dogru + s.yanlis >= EN_AZ_DENEME && s.oran.basari !== null);
        const enZor = [...yeterli].sort((x, y) => x.oran.basari! - y.oran.basari!)[0];
        const enYarim = a.satirlar
          .filter((s) => s.baslanan >= 5 && s.oran.yarim !== null)
          .sort((x, y) => y.oran.yarim! - x.oran.yarim!)[0];
        const enHizli = a.satirlar
          .filter((s) => s.dogru + s.atlanan >= EN_AZ_DENEME && s.oran.yaprakSn !== null)
          .sort((x, y) => x.oran.yaprakSn! - y.oran.yaprakSn!)[0];
        const tercihEn = [...a.tercih].sort((x, y) => y.deger - x.deger)[0]!;

        // Bağlılık: en çok çalıştığı beceriye göre, son 7 günde gelenlerin oranı (ilişki, neden değil).
        const baglilik = BECERI_SIRASI.map((b) => {
          const grup = liste.filter((u) => baskinBeceri(u) === b);
          const gelen = grup.filter((u) => u.sonAktifGun !== null && u.sonAktifGun > bugun - 7).length;
          return { b, n: grup.length, oran: grup.length ? gelen / grup.length : null };
        });
        const enBagli = baglilik.filter((x) => x.n >= 5).sort((x, y) => y.oran! - x.oran!)[0];

        // İçerik önerisi: en az 20 denemesi olan seviye × beceri hücrelerinde başarısı en düşük olan.
        const hucreler = a.matris.flatMap((s) => s.hucreler.map((h) => ({ ...h, seviyeAdi: `${s.ad} (${s.cef})` })));
        const zorHucre = hucreler
          .filter((h) => h.oran.basari !== null && h.yaprak >= EN_AZ_DENEME)
          .sort((x, y) => x.oran.basari! - y.oran.basari!)[0];

        const veriYok = toplamYaprak === 0;

        return (
          <>
            <Ust
              baslik="Dört beceri"
              aciklama={<VeriZamani zaman={veri.zaman} />}
              sag={<AralikSecici aralik={aralik} yol="/admin/beceriler" ekParametreler={ek} />}
            />
            <div className="adm-uyari" style={{ marginBottom: 14 }}>
              Beceri verisi uygulamanın yeni beceri kaydından gelir:{" "}
              {bas ? (
                <>
                  ilk kayıt <b>{gunEtiketi(bas, true)}</b>. Öncesine ait beceri verisi yok ve tahmin edilmedi.
                </>
              ) : (
                <>
                  henüz hiç kayıt yok. Yeni sürüm yayına girip Firestore kuralı yayınlandıktan sonra girişli
                  kullanıcıların her cevabıyla dolmaya başlar.
                </>
              )}{" "}
              Misafir (girişsiz) çalışmalar sunucuya gelmez. Seviye, yaprağın çalışıldığı seviyedir.
            </div>

            <div className="adm-segmentli" role="group" aria-label="Seviye" style={{ marginBottom: 14 }}>
              <Link href={svBag()} aria-current={seviye === undefined ? "true" : undefined}>
                Tüm seviyeler
              </Link>
              {veri.dizin.seviyeler.map((s, i) => (
                <Link key={i} href={svBag(i)} aria-current={seviye === i ? "true" : undefined}>
                  {s.cef} · {s.ad}
                </Link>
              ))}
            </div>

            <div className="adm-izgara">
              {BECERI_SIRASI.map((b) => {
                const s = yaprak(b);
                return (
                  <div key={b} className="adm-kart adm-stat" style={{ borderTop: `3px solid ${BECERI_RENK[b]}` }}>
                    <div className="etiket">
                      {ad(b)} <span style={{ opacity: 0.7 }}>· {BECERI_EN[b]}</span>
                    </div>
                    <div className="deger">{sayi(s.dogru + s.atlanan)}</div>
                    <div className="not">
                      yaprak · {sayi(s.kullanici)} kişi · başarı {yuzde(s.oran.basari)}
                      <br />
                      <Link href={`/admin/kullanicilar?beceri=${b}${seviye !== undefined ? `&seviye=${seviye}` : ""}`}>
                        Kullanıcıları gör →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            <h2 className="adm-bolum">İçgörüler</h2>
            <div className="adm-izgara">
              <Stat
                etiket="En çok çalışılan beceri"
                kucuk
                deger={veriYok ? <OlcumYok /> : ad(enCok.beceri)}
                not={
                  veriYok ? undefined : `Yaprakların %${sayi(((enCok.dogru + enCok.atlanan) / toplamYaprak) * 100)}'i`
                }
              />
              <Stat
                etiket="En çok seçilen beceri (uygulamadaki tercih)"
                kucuk
                deger={tercihEn.deger ? ad(tercihEn.beceri) : "—"}
                not={`${sayi(tercihEn.deger)} kişinin şu an seçili becerisi`}
              />
              <Stat
                etiket="En çok zorlanılan beceri"
                kucuk
                deger={enZor ? ad(enZor.beceri) : <OlcumYok neden={`En az ${EN_AZ_DENEME} deneme gerekir`} />}
                not={enZor ? `Başarı ${yuzde(enZor.oran.basari)}` : `Her beceride en az ${EN_AZ_DENEME} deneme gerekir`}
              />
              <Stat
                etiket="En çok yarım bırakılan"
                kucuk
                deger={enYarim ? ad(enYarim.beceri) : <OlcumYok />}
                not={
                  enYarim
                    ? `Başlanan çiçeklerin ${yuzde(enYarim.oran.yarim)}'i bitmedi`
                    : "En az 5 başlanan çiçek gerekir"
                }
              />
              <Stat
                etiket="En hızlı ilerlenen"
                kucuk
                deger={enHizli ? ad(enHizli.beceri) : <OlcumYok />}
                not={enHizli ? `Yaprak başına ~${sure(enHizli.oran.yaprakSn)}` : undefined}
              />
              <Stat
                etiket="Bağlılıkla en ilişkili"
                kucuk
                deger={enBagli ? ad(enBagli.b) : <OlcumYok neden="Her grupta en az 5 kişi gerekir" />}
                not={
                  enBagli
                    ? `Bu beceriye odaklananların ${yuzde(enBagli.oran)}'i son 7 günde geldi (ilişki, neden değil)`
                    : "Her beceri grubunda en az 5 kişi gerekir"
                }
              />
              <Stat
                etiket="İçerik geliştirme önceliği"
                kucuk
                deger={zorHucre ? `${zorHucre.seviyeAdi} · ${BECERI_ADI[zorHucre.beceri]}` : <OlcumYok />}
                not={
                  zorHucre
                    ? `En düşük başarı: ${yuzde(zorHucre.oran.basari)}`
                    : `En az ${EN_AZ_DENEME} yapraklı hücre gerekir`
                }
              />
            </div>

            <h2 className="adm-bolum">Dağılım ve karşılaştırma</h2>
            <div className="adm-izgara genis">
              <Kart baslik="Kullanım dağılımı" alt="Çalışılan yaprak sayısı">
                <Yatay
                  veri={BECERI_SIRASI.map((b) => ({
                    etiket: ad(b),
                    deger: yaprak(b).dogru + yaprak(b).atlanan,
                    renk: BECERI_RENK[b],
                  }))}
                />
              </Kart>
              <Kart baslik="Beceri bazında kullanıcı" alt="Bu beceride en az bir yaprak çalışan kişi">
                <Yatay
                  veri={BECERI_SIRASI.map((b) => ({ etiket: ad(b), deger: yaprak(b).kullanici, renk: BECERI_RENK[b] }))}
                />
              </Kart>
              <Kart
                baslik="Tercih edilen beceri"
                alt={`Uygulamada şu an seçili beceri (kayıttaki "mode"; geçmişi de kapsar). Seçmemiş: ${sayi(a.tercihYok)}`}
              >
                <Yatay
                  veri={a.tercih.map((t) => ({ etiket: ad(t.beceri), deger: t.deger, renk: BECERI_RENK[t.beceri] }))}
                />
              </Kart>
              <Kart baslik="Başarı oranı" alt="Doğru cevap / tüm denemeler (yanlış denemeler dahil)">
                <Yatay
                  bicim={(n) => `%${sayi(n, 1)}`}
                  veri={BECERI_SIRASI.map((b) => ({
                    etiket: ad(b),
                    deger: (yaprak(b).oran.basari ?? 0) * 100,
                    renk: BECERI_RENK[b],
                  }))}
                />
              </Kart>
            </div>

            <div className="adm-kart" style={{ marginTop: 14 }}>
              <h2 style={{ fontSize: 19, color: "var(--adm-teal)", marginBottom: 10 }}>
                Beceri bazında gelişim ve başarı
              </h2>
              <div className="adm-tablo-kap">
                <table className="adm-tablo">
                  <thead>
                    <tr>
                      <th>Beceri</th>
                      <th className="sag">Kullanıcı</th>
                      <th className="sag">Tamamlanan egzersiz</th>
                      <th className="sag">Doğru</th>
                      <th className="sag">Yanlış deneme</th>
                      <th className="sag">Atlanan</th>
                      <th className="sag">Başarı</th>
                      <th className="sag">Yarım bırakılan çiçek</th>
                      <th className="sag">Toplam süre</th>
                      <th className="sag">Yaprak başına</th>
                      <th>Ortalama puan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.satirlar.map((s) => (
                      <tr key={s.beceri}>
                        <td>
                          <span style={{ color: BECERI_RENK[s.beceri] }}>●</span> {ad(s.beceri)}
                        </td>
                        <td className="sag">{sayi(s.kullanici)}</td>
                        <td className="sag">{sayi(s.dogru + s.atlanan)}</td>
                        <td className="sag">{sayi(s.dogru)}</td>
                        <td className="sag">{sayi(s.yanlis)}</td>
                        <td className="sag">{sayi(s.atlanan)}</td>
                        <td className="sag">{yuzde(s.oran.basari, 1)}</td>
                        <td className="sag">{yuzde(s.oran.yarim)}</td>
                        <td className="sag">{s.saniye ? `~${sure(s.saniye)}` : "—"}</td>
                        <td className="sag">{s.oran.yaprakSn === null ? "—" : `~${sure(s.oran.yaprakSn)}`}</td>
                        <td>
                          <OlcumYok neden="Uygulama puan vermiyor; cevap doğru/yanlış değerlendiriliyor" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="alt" style={{ marginTop: 8 }}>
                Yazma ve Konuşma için ayrı bir puanlama yok: başarı, uygulamanın kendi doğru/yanlış kontrolüdür
                (toleranslı yazım karşılaştırması ve tarayıcının konuşma tanıması). Süre, iki cevap arası (en fazla 90
                sn) toplanarak yaklaşık ölçülür.
              </p>
            </div>

            <h2 className="adm-bolum">Seviye × beceri</h2>
            <div className="adm-kart">
              <div className="adm-tablo-kap">
                <table className="adm-tablo adm-isi">
                  <thead>
                    <tr>
                      <th>Seviye</th>
                      {BECERI_SIRASI.map((b) => (
                        <th key={b} style={{ textAlign: "center" }}>
                          {ad(b)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {a.matris.map((s) => {
                      const enYuksek = Math.max(1, ...a.matris.flatMap((m) => m.hucreler.map((h) => h.yaprak)));
                      const populer = [...s.hucreler].sort((x, y) => y.yaprak - x.yaprak)[0]!;
                      return (
                        <tr key={s.seviye}>
                          <td>
                            <b>{s.cef}</b> · {s.ad}
                            {populer.yaprak > 0 && <div className="alt">En popüler: {BECERI_ADI[populer.beceri]}</div>}
                          </td>
                          {s.hucreler.map((h) => (
                            <td
                              key={h.beceri}
                              className="hucre"
                              style={{
                                background: `color-mix(in oklab, ${BECERI_RENK[h.beceri]} ${Math.round((h.yaprak / enYuksek) * 28)}%, white)`,
                              }}
                            >
                              <Link href={`/admin/kullanicilar?seviye=${s.seviye}&beceri=${h.beceri}`}>
                                {sayi(h.kullanici)} kişi
                              </Link>
                              <div className="alt">
                                {sayi(h.yaprak)} yaprak · {yuzde(h.oran.basari)}
                              </div>
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="alt" style={{ marginTop: 8 }}>
                Seviyeler içerikteki CEFR karşılığıyla gösterilir (Tohum A1 … Orman C1). C2 seviyesinde içerik yok.
                Hücreye tıklayınca o seviyedeki ve o beceride çalışmış kullanıcılar listelenir. Bu tablo seviye
                seçiminden etkilenmez.
              </p>
            </div>

            <h2 className="adm-bolum">Trend · {aralik.etiket}</h2>
            <div className="adm-izgara genis">
              <Kart baslik="Beceri kullanım trendi" alt="Dönemde çalışılan yaprak">
                <CizgiGrafik
                  etiketler={a.trend.map((t) => t.etiket)}
                  birim="yaprak"
                  seriler={BECERI_SIRASI.map((b) => ({
                    ad: BECERI_ADI[b],
                    renk: BECERI_RENK[b],
                    degerler: a.trend.map((t) => t.degerler[b]),
                  }))}
                />
              </Kart>
              <Kart baslik="Bağlılık ve beceri" alt="En çok çalıştığı beceriye göre son 7 günde gelenler">
                <Yatay
                  bicim={(n) => `%${sayi(n)}`}
                  veri={baglilik.map((x) => ({
                    etiket: `${ad(x.b)} (${sayi(x.n)} kişi)`,
                    deger: (x.oran ?? 0) * 100,
                    renk: BECERI_RENK[x.b],
                  }))}
                />
              </Kart>
            </div>
          </>
        );
      }}
    </AdminKapisi>
  );
}

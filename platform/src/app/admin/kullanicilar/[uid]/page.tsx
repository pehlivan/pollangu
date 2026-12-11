import Link from "next/link";
import { Suspense } from "react";
import { DURUM_ADI } from "@/lib/admin/filtre";
import { aralikIstat, beceriOranlari } from "@/lib/admin/ozet";
import { islemKaydet, notlariOku } from "@/lib/admin/sunucu/yonetim";
import { gunEtiketi, bugunNo, haftaGunu, HAFTA_GUNLERI } from "@/lib/admin/zaman";
import { BECERI_ADI, BECERI_SIRASI } from "@/lib/uygulama/beceri";
import { HARF_BECERI } from "@/lib/uygulama/istat";
import { CubukGrafik } from "../../_ortak/Grafik";
import { BECERI_EN, BECERI_RENK, BECERI_SIMGE, gunOnce, sayi, sure, tarih, yuzde } from "../../_ortak/bicim";
import { AdminKapisi, Bos, Iskelet, Kart, OlcumYok, Stat, Ust, VeriZamani, Yatay } from "../../_ortak/ortak";
import { EtiketFormu, NotFormu, NotSil } from "./Formlar";

export const metadata = { title: "Kullanıcı profili" };

export default function ProfilSayfasi({ params }: PageProps<"/admin/kullanicilar/[uid]">) {
  return (
    <Suspense fallback={<Iskelet />}>
      <Icerik params={params} />
    </Suspense>
  );
}

const SAGLAYICI: Record<string, string> = { "google.com": "Google", password: "E-posta", "apple.com": "Apple" };

async function Icerik({ params }: { params: Promise<{ uid: string }> }) {
  const { uid } = await params;
  return (
    <AdminKapisi devam={`/admin/kullanicilar/${uid}`}>
      {async (admin, veri) => {
        const u = veri.kullanicilar.find((x) => x.uid === uid);
        if (!u)
          return (
            <div className="adm-kart">
              <Bos>
                Kullanıcı bulunamadı (veri {tarih(veri.zaman, true)} itibarıyla).{" "}
                <Link href="/admin/kullanicilar">Listeye dön</Link>
              </Bos>
            </div>
          );
        const [notlar] = await Promise.all([notlariOku(uid), islemKaydet(admin, "profil-goruntule", uid)]);
        const bugun = bugunNo();
        const d = veri.dizin;
        const son30 = aralikIstat(u.istat, bugun - 29, bugun);
        const istatVar = Object.keys(u.istat).length > 0;

        const beceriSatirlari = BECERI_SIRASI.map((b) => ({ b, t: u.beceri[b], o: beceriOranlari(u.beceri[b]) }));
        const olculen = beceriSatirlari.filter((x) => x.t.dogru + x.t.yanlis >= 10 && x.o.basari !== null);
        const enIyi = [...olculen].sort((a, b) => b.o.basari! - a.o.basari!)[0];
        const enZor = [...olculen].sort((a, b) => a.o.basari! - b.o.basari!)[0];

        const gunler = Array.from({ length: 30 }, (_, i) => bugun - 29 + i);
        const hafta = new Array<number>(7).fill(0);
        for (const [g, n] of Object.entries(u.sulama)) hafta[haftaGunu(Number(g))]! += n;
        const devamEden = u.baslananCicekler
          .filter((i) => !u.bitenCicekler.includes(i))
          .map((i) => ({ c: d.cicekler[i]!, n: u.cicekYapraklari[i] ?? 0 }));
        const sonAktiviteler = Object.entries(u.istat)
          .sort(([a], [b]) => Number(b) - Number(a))
          .slice(0, 10);

        return (
          <>
            <p style={{ marginBottom: 8 }}>
              <Link href="/admin/kullanicilar" className="alt">
                ← Kullanıcılar
              </Link>
            </p>
            <Ust
              baslik={u.ad ?? "(adsız kullanıcı)"}
              aciklama={
                <>
                  {u.eposta ?? "e-posta yok"} · <VeriZamani zaman={veri.zaman} />
                </>
              }
              sag={
                <>
                  <span className={`adm-cip${u.durum === "aktif" ? "" : " gri"}`}>{DURUM_ADI[u.durum]}</span>
                  {u.rol && <span className="adm-cip pembe">{u.rol}</span>}
                  <span className={`adm-cip${u.dogrulandi ? "" : " pembe"}`}>
                    {u.dogrulandi ? "E-posta doğrulandı" : "E-posta doğrulanmadı"}
                  </span>
                  {u.saglayicilar.map((s) => (
                    <span key={s} className="adm-cip gri">
                      {SAGLAYICI[s] ?? s}
                    </span>
                  ))}
                </>
              }
            />

            {!u.bulut && (
              <p className="adm-uyari" style={{ marginBottom: 14 }}>
                Bu hesabın bulutta ilerleme belgesi yok: henüz uygulamada girişli çalışmamış olabilir. Misafir
                (girişsiz) ilerleme yalnızca kullanıcının tarayıcısında durur ve panelde görünmez.
              </p>
            )}

            <div className="adm-izgara">
              <Stat etiket="Kayıt tarihi" deger={tarih(u.kayit)} kucuk />
              <Stat etiket="Son giriş" deger={tarih(u.sonGiris, true)} kucuk />
              <Stat etiket="Son öğrenme" deger={gunOnce(u.sonOgrenmeGun, bugun)} kucuk />
              <Stat
                etiket="Seviye"
                deger={`${u.cef} · ${u.seviyeAdi}`}
                kucuk
                not={`Bu seviyenin %${u.seviyeOrani}'i bitti${u.placementLevel !== null ? ` · Seviye testi: ${d.seviyeler[u.placementLevel]?.ad ?? "?"}` : ""}`}
              />
              <Stat etiket="Toplam XP" deger={sayi(u.xp)} not={`Aşama: ${u.asama}`} />
              <Stat
                etiket="Günlük seri"
                deger={`${u.seri} 💧`}
                not={u.seriSon ? `Son seri günü: ${u.seriSon}` : "Seri yok"}
              />
              <Stat
                etiket="Çiçek / yaprak"
                deger={`${sayi(u.cicek)} / ${sayi(u.yaprak)}`}
                not={`Tüm içeriğin %${sayi(u.genelOran, 1)}'i`}
              />
              <Stat
                etiket="Kazanılan başarılar"
                deger={<OlcumYok neden="Uygulamada rozet/başarı sistemi henüz yok" />}
                kucuk
              />
            </div>

            <h2 className="adm-bolum">Öğrenme geçmişi</h2>
            <div className="adm-izgara genis">
              <Kart baslik="Seviye ilerlemesi" alt="Bir seviyenin %70'i bitince sonraki açılır">
                <Yatay
                  bicim={(n) => `%${sayi(n)}`}
                  veri={d.seviyeler.map((s, i) => ({
                    etiket: `${s.ad} (${s.cef})`,
                    deger: s.yaprak ? Math.round(((u.seviyeYaprak[i] ?? 0) / s.yaprak) * 100) : 0,
                    renk: i === u.seviye ? "#e0507a" : "#287677",
                  }))}
                />
                <p className="alt" style={{ marginTop: 8 }}>
                  Pembe: mevcut seviye. Seviyeler içerikteki CEFR karşılıklarıyla eşleşir (C2 içeriği yok).
                </p>
              </Kart>
              <Kart baslik="Devam eden çiçekler" alt={`${devamEden.length} çiçek başlanmış ama bitmemiş`}>
                {devamEden.length ? (
                  <Yatay
                    bicim={(n) => `${n}/8`}
                    veri={devamEden.slice(-8).map(({ c, n }) => ({
                      etiket: `${d.seviyeler[c.seviye]!.ad} #${c.sira + 1} · ${c.ad}`,
                      deger: n,
                    }))}
                  />
                ) : (
                  <Bos>Devam eden çiçek yok</Bos>
                )}
              </Kart>
              <Kart baslik="Tamamlanan çiçekler" alt={`${u.bitenCicekler.length} çiçek; son 10`}>
                {u.bitenCicekler.length ? (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {u.bitenCicekler.slice(-10).map((i) => {
                      const c = d.cicekler[i]!;
                      return (
                        <span key={i} className="adm-cip" title={c.kalip}>
                          🌸 {d.seviyeler[c.seviye]!.ad} #{c.sira + 1} · {c.ad}
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <Bos>Henüz biten çiçek yok</Bos>
                )}
              </Kart>
              <Kart
                baslik="XP kazanımı · son 30 gün"
                alt={istatVar ? "Beceri kaydından" : "Beceri kaydı başladıktan sonra dolar"}
              >
                {istatVar ? (
                  <CubukGrafik
                    birim="XP"
                    renk="#b97f00"
                    veri={gunler.map((g) => ({ etiket: gunEtiketi(g), deger: u.istat[g]?.x ?? 0 }))}
                  />
                ) : (
                  <OlcumYok />
                )}
              </Kart>
              <Kart baslik="Yaprak sulama · son 30 gün" alt="Yaprakların son sulandığı güne göre (yaklaşık)">
                <CubukGrafik
                  birim="yaprak"
                  veri={gunler.map((g) => ({ etiket: gunEtiketi(g), deger: u.sulama[g] ?? 0 }))}
                />
              </Kart>
              <Kart baslik="Çalışma alışkanlığı" alt="Haftanın günlerine göre sulanan yaprak (yaklaşık)">
                <Yatay veri={HAFTA_GUNLERI.map((h, i) => ({ etiket: h, deger: hafta[i]! }))} />
                <p className="alt" style={{ marginTop: 8 }}>
                  Son 30 günde çalışılan gün: {istatVar ? sayi(son30.gun) : "henüz ölçülmüyor"}
                </p>
              </Kart>
            </div>

            <h2 className="adm-bolum">Dört beceri</h2>
            <div className="adm-kart">
              {!istatVar && (
                <p className="adm-uyari" style={{ marginBottom: 10 }}>
                  Bu kullanıcı için henüz beceri kaydı yok. Kayıt, yeni sürümle girişli çalışmalarda başlar.
                </p>
              )}
              <div className="adm-tablo-kap">
                <table className="adm-tablo">
                  <thead>
                    <tr>
                      <th>Beceri</th>
                      <th className="sag">Yaprak</th>
                      <th className="sag">Doğru</th>
                      <th className="sag">Yanlış deneme</th>
                      <th className="sag">Atlanan</th>
                      <th className="sag">Başarı</th>
                      <th className="sag">Yarım bırakılan çiçek</th>
                      <th className="sag">Çalışma süresi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {beceriSatirlari.map(({ b, t, o }) => (
                      <tr key={b}>
                        <td>
                          <span style={{ color: BECERI_RENK[b] }}>●</span> {BECERI_SIMGE[b]} {BECERI_ADI[b]}{" "}
                          <span className="alt">({BECERI_EN[b]})</span>
                          {u.mod === b && (
                            <span className="adm-cip" style={{ marginLeft: 6 }}>
                              seçili
                            </span>
                          )}
                        </td>
                        <td className="sag">{sayi(t.dogru + t.atlanan)}</td>
                        <td className="sag">{sayi(t.dogru)}</td>
                        <td className="sag">{sayi(t.yanlis)}</td>
                        <td className="sag">{sayi(t.atlanan)}</td>
                        <td className="sag">{yuzde(o.basari)}</td>
                        <td className="sag">{yuzde(o.yarim)}</td>
                        <td className="sag">{t.saniye ? `~${sure(t.saniye)}` : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="adm-izgara" style={{ marginTop: 12 }}>
                <Stat
                  etiket="En iyi olduğu beceri"
                  kucuk
                  deger={enIyi ? `${BECERI_ADI[enIyi.b]} · ${yuzde(enIyi.o.basari)}` : "Yeterli veri yok"}
                  not="En az 10 denemesi olan beceriler arasında"
                />
                <Stat
                  etiket="En çok zorlandığı beceri"
                  kucuk
                  deger={
                    enZor && enZor !== enIyi ? `${BECERI_ADI[enZor.b]} · ${yuzde(enZor.o.basari)}` : "Yeterli veri yok"
                  }
                  not="Başarı = doğru cevap / tüm denemeler"
                />
                <Stat
                  etiket="Ortalama puan"
                  kucuk
                  deger={<OlcumYok neden="Uygulama puan vermiyor; cevap doğru/yanlış olarak değerlendiriliyor" />}
                />
              </div>
            </div>

            <h2 className="adm-bolum">Son aktiviteler</h2>
            <div className="adm-kart">
              {sonAktiviteler.length ? (
                <table className="adm-tablo">
                  <tbody>
                    {sonAktiviteler.map(([g, v]) => (
                      <tr key={g}>
                        <td>{gunEtiketi(Number(g), true)}</td>
                        <td>
                          {Object.entries(v.b ?? {}).map(([a, s]) => {
                            const b = HARF_BECERI[a[1]!]!;
                            return (
                              <span key={a} className="adm-cip gri" style={{ marginRight: 4 }}>
                                {d.seviyeler[Number(a[0])]?.ad} · {BECERI_ADI[b]}: {s[0]} doğru, {s[1]} yanlış
                                {s[4] ? `, ${s[4]} çiçek bitti` : ""}
                              </span>
                            );
                          })}
                        </td>
                        <td className="sag">{sayi(v.x ?? 0)} XP</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <Bos>Beceri kaydında aktivite yok. Son öğrenme günü: {gunOnce(u.sonOgrenmeGun, bugun)}</Bos>
              )}
            </div>

            <h2 className="adm-bolum">Yönetici notları ve etiketler</h2>
            <div className="adm-izgara genis">
              <Kart baslik="Etiketler" alt="Virgülle ayır (en fazla 20). Kullanıcı listesinde filtrelenebilir.">
                <EtiketFormu uid={uid} etiketler={notlar.etiketler} />
              </Kart>
              <Kart baslik="Notlar" alt="Yalnızca yöneticiler görür; kullanıcıya gösterilmez.">
                <NotFormu uid={uid} />
                <ul style={{ display: "grid", gap: 8, marginTop: 12 }}>
                  {notlar.notlar.map((n) => (
                    <li key={n.id} className="adm-kart" style={{ padding: "10px 12px" }}>
                      <p style={{ whiteSpace: "pre-wrap" }}>{n.metin}</p>
                      <p className="alt" style={{ marginTop: 4, display: "flex", justifyContent: "space-between" }}>
                        <span>
                          {tarih(n.zaman, true)} · {n.yazan ?? "?"}
                        </span>
                        <NotSil uid={uid} notId={n.id} />
                      </p>
                    </li>
                  ))}
                  {!notlar.notlar.length && <li className="alt">Henüz not yok.</li>}
                </ul>
              </Kart>
            </div>
          </>
        );
      }}
    </AdminKapisi>
  );
}

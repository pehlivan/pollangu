import Link from "next/link";
import { Suspense } from "react";
import { olcumGunleri } from "@/lib/admin/sunucu/yonetim";
import { DILLER } from "@/lib/uygulama/yardimci";
import { KAYNAKLI_OLAYLAR, OLAY_ADI, huniOzeti, kaynakHunisi } from "@/lib/olcum/olcum";
import { sayi } from "../_ortak/bicim";
import { AdminKapisi, Iskelet, Kart, Stat, Ust } from "../_ortak/ortak";

export const metadata = { title: "Huni" };

const ARALIKLAR = [7, 30, 90] as const;

export default function HuniSayfasi({ searchParams }: PageProps<"/admin/huni">) {
  return (
    <Suspense fallback={<Iskelet />}>
      <Icerik sp={searchParams} />
    </Suspense>
  );
}

async function Icerik({ sp }: { sp: PageProps<"/admin/huni">["searchParams"] }) {
  const p = await sp;
  const ham = Number(Array.isArray(p.gun) ? p.gun[0] : p.gun);
  const gun = (ARALIKLAR as readonly number[]).includes(ham) ? ham : 30;
  return (
    <AdminKapisi devam="/admin/huni">
      {async () => {
        const gunler = await olcumGunleri(gun);
        const satirlar = huniOzeti(gunler);
        const kaynaklar = kaynakHunisi(gunler);
        const t = Object.fromEntries(satirlar.map((s) => [s.ad, s.toplam])) as Record<string, number>;
        const oran = (a: number, b: number) => (b ? `%${Math.round((a / b) * 100)}` : "—");
        const deger = (ad: string, d: string) =>
          ad.startsWith("dil_") || ad.startsWith("test_") || ad.startsWith("ilk_cicek") || ad === "cicek_bitti"
            ? (DILLER[d]?.ad ?? d)
            : d;
        return (
          <>
            <Ust
              baslik="Huni"
              aciklama="Ziyaretçinin ilk adımlardan kayda ve ertesi gün dönüşe kadar yolu. Yalnız günlük toplamlar sayılır; kim olduğu, e-posta ya da cihaz kimliği saklanmaz. Yönetim sayfaları ve önizlemeler sayılmaz. 26 Aralık 2026'dan beri dil seçimi, seviye testi ve ilk çiçek cihaz + dil başına bir kez sayılır (öncesinde dil seçimi her seçişte, ilk çiçek cihaz başına bir kez)."
              sag={
                <div className="adm-segmentli" role="group" aria-label="Tarih aralığı">
                  {ARALIKLAR.map((g) => (
                    <Link key={g} href={`/admin/huni?gun=${g}`} aria-current={g === gun ? "true" : undefined}>
                      Son {g} gün
                    </Link>
                  ))}
                </div>
              }
            />
            <div className="adm-izgara">
              <Stat etiket="Dil seçti" deger={sayi(t.dil_secti ?? 0)} />
              <Stat
                etiket="Seviye testine başladı"
                deger={sayi(t.test_basladi ?? 0)}
                not={`dil seçenlerin ${oran(t.test_basladi ?? 0, t.dil_secti ?? 0)} · bitiren ${sayi(t.test_bitti ?? 0)} (${oran(t.test_bitti ?? 0, t.test_basladi ?? 0)})`}
              />
              <Stat
                etiket="İlk çiçeğe başladı"
                deger={sayi(t.ilk_cicek_basladi ?? 0)}
                not={`dil seçenlerin ${oran(t.ilk_cicek_basladi ?? 0, t.dil_secti ?? 0)}`}
              />
              <Stat
                etiket="İlk çiçeği bitirdi"
                deger={sayi(t.ilk_cicek_bitti ?? 0)}
                not={`başlayanların ${oran(t.ilk_cicek_bitti ?? 0, t.ilk_cicek_basladi ?? 0)}`}
              />
              <Stat etiket="Kayıt oldu" deger={sayi(t.kayit_oldu ?? 0)} />
              <Stat
                etiket="Ertesi gün döndü (D1)"
                deger={sayi(t.ertesi_gun_dondu ?? 0)}
                not={`ilk çiçeğe başlayanların ${oran(t.ertesi_gun_dondu ?? 0, t.ilk_cicek_basladi ?? 0)}`}
              />
            </div>
            <Kart
              baslik="Kaynağa göre huni"
              alt="İlk ziyaretteki utm_source'a göre (yoksa “yok”). Bu sayaç 26 Aralık 2026'da başladı; öncesi burada görünmez. Oranlar dil seçenlere göredir."
            >
              {kaynaklar.length ? (
                <div className="adm-tablo-kap">
                  <table className="adm-tablo" data-testid="kaynak-hunisi">
                    <thead>
                      <tr>
                        <th>Kaynak</th>
                        {KAYNAKLI_OLAYLAR.map((o) => (
                          <th key={o} className="sag">
                            {OLAY_ADI[o]}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {kaynaklar.map((k) => (
                        <tr key={k.kaynak}>
                          <td>{k.kaynak}</td>
                          {KAYNAKLI_OLAYLAR.map((o) => (
                            <td key={o} className="sag">
                              {sayi(k.sayilar[o])}
                              {o !== "dil_secti" && k.sayilar.dil_secti > 0 && (
                                <small style={{ color: "var(--adm-soluk)" }}>
                                  {" "}
                                  {oran(k.sayilar[o], k.sayilar.dil_secti)}
                                </small>
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="adm-bos">Bu aralıkta kaynak sayacı henüz veri almadı.</p>
              )}
            </Kart>
            <div style={{ height: 14 }} />
            <Kart
              baslik="Bütün olaylar"
              alt="Dil seçimi, seviye testi ve ilk çiçek cihaz + dil başına; D1 ve Kovan/YDS/TOEFL/IELTS'e ilk giriş cihaz başına birdir. Profil'den dil değiştirme ayrı satırdır. Kayıt satırındaki kaynak ilk ziyaretteki utm_source/utm_medium/utm_campaign'dir. Giriş ve kayıt yöntemi: google / eposta; Android/iOS uygulamasından olanlar “_uygulama” ekli (2026-12-31'den beri)."
            >
              <div className="adm-tablo-kap">
                <table className="adm-tablo">
                  <thead>
                    <tr>
                      <th>Olay</th>
                      <th>Toplam</th>
                      <th>Kırılım</th>
                    </tr>
                  </thead>
                  <tbody>
                    {satirlar.map((s) => (
                      <tr key={s.ad} data-olay={s.ad}>
                        <td>{OLAY_ADI[s.ad]}</td>
                        <td>{sayi(s.toplam)}</td>
                        <td style={{ whiteSpace: "normal", color: "var(--adm-soluk)" }}>
                          {s.kirilim.length
                            ? s.kirilim
                                .slice(0, 12)
                                .map((k) => `${deger(s.ad, k.deger)}: ${sayi(k.sayi)}`)
                                .join(" · ")
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Kart>
          </>
        );
      }}
    </AdminKapisi>
  );
}

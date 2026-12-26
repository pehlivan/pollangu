import Link from "next/link";
import { Suspense } from "react";
import {
  DURUM_ADI,
  filtreAciklamasi,
  filtreCoz,
  filtrele,
  HAZIR_GRUPLAR,
  sayfala,
  sirala,
  type Filtre,
  type Parametreler,
} from "@/lib/admin/filtre";
import { segmentler } from "@/lib/admin/sunucu/yonetim";
import { bugunNo, gunTarihi } from "@/lib/admin/zaman";
import { BECERI_ADI, BECERI_SIRASI } from "@/lib/uygulama/beceri";
import { gunOnce, sayi, tarih } from "../_ortak/bicim";
import { AdminKapisi, Bos, Iskelet, Ust, VeriZamani } from "../_ortak/ortak";
import { SegmentKaydet } from "./SegmentKaydet";
import { SegmentSil } from "./SegmentSil";

export const metadata = { title: "Kullanıcılar" };

export default function KullanicilarSayfasi({ searchParams }: PageProps<"/admin/kullanicilar">) {
  return (
    <Suspense fallback={<Iskelet satir={1} />}>
      <Icerik sp={searchParams} />
    </Suspense>
  );
}

const SUTUNLAR: { alan?: string; ad: string; sag?: boolean }[] = [
  { alan: "ad", ad: "Ad" },
  { alan: "eposta", ad: "E-posta" },
  { alan: "kayit", ad: "Kayıt" },
  { alan: "sonAktif", ad: "Son aktif" },
  { alan: "seviye", ad: "Seviye" },
  { alan: "xp", ad: "XP", sag: true },
  { alan: "cicek", ad: "Çiçek", sag: true },
  { alan: "yaprak", ad: "Yaprak", sag: true },
  { alan: "oran", ad: "Seviye %", sag: true },
  { alan: "seri", ad: "Seri", sag: true },
  { ad: "Durum" },
  { ad: "Son öğrenme" },
];

async function Icerik({ sp }: { sp: Promise<Parametreler> }) {
  const p = await sp;
  return (
    <AdminKapisi devam="/admin/kullanicilar">
      {async (_, veri) => {
        const bugun = bugunNo();
        const kayitli = await segmentler().catch(() => []);
        const f = filtreCoz(p, bugun);
        const tek = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
        const sirAlan = tek(p.sirala) ?? "kayit";
        const yon = tek(p.yon) ?? "azalan";
        const sonuc = sirala(filtrele(veri.kullanicilar, f, bugun), sirAlan, yon);
        const s = sayfala(sonuc, Number(tek(p.sayfa) ?? 1));
        const seviyeAdlari = veri.dizin.seviyeler.map((x) => `${x.ad} (${x.cef})`);
        const cipler = filtreAciklamasi(f, seviyeAdlari);

        // Filtre ve sıralama parametreleri (sayfa hariç); bağlantılar bunları korur.
        const temel = new URLSearchParams();
        for (const [k, v] of Object.entries(p)) {
          const t = tek(v);
          if (t && k !== "sayfa") temel.set(k, t);
        }
        const bag = (deg: Record<string, string | null>) => {
          const q = new URLSearchParams(temel);
          for (const [k, v] of Object.entries(deg)) {
            if (v === null) q.delete(k);
            else q.set(k, v);
          }
          const m = q.toString();
          return `/admin/kullanicilar${m ? `?${m}` : ""}`;
        };
        const filtreSorgusu = new URLSearchParams(temel);
        filtreSorgusu.delete("sirala");
        filtreSorgusu.delete("yon");

        return (
          <>
            <Ust
              baslik="Kullanıcılar"
              aciklama={
                <>
                  {sayi(s.toplam)} / {sayi(veri.kullanicilar.length)} kullanıcı · <VeriZamani zaman={veri.zaman} />
                </>
              }
              sag={
                <>
                  <a className="adm-dugme ikincil" href={`/admin/kullanicilar/csv?${filtreSorgusu}`}>
                    ⬇ CSV ({sayi(s.toplam)})
                  </a>
                  <SegmentKaydet filtre={filtreSorgusu.toString()} />
                </>
              }
            />

            <div className="adm-kart" style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
                <span className="alt" style={{ alignSelf: "center", marginRight: 4 }}>
                  Hazır gruplar:
                </span>
                {HAZIR_GRUPLAR.map((g) => (
                  <Link
                    key={g.kod}
                    href={`/admin/kullanicilar?grup=${g.kod}`}
                    className={`adm-cip${tek(p.grup) === g.kod ? " pembe" : " gri"}`}
                    title={g.aciklama}
                  >
                    {g.ad}
                  </Link>
                ))}
              </div>
              <div id="segmentler" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
                <span className="alt" style={{ alignSelf: "center", marginRight: 4 }}>
                  Kayıtlı segmentler:
                </span>
                {kayitli.length ? (
                  kayitli.map((sg) => {
                    const sorgu = new URLSearchParams(sg.filtre).toString();
                    const secili = sorgu === filtreSorgusu.toString();
                    return (
                      <span key={sg.id} style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
                        <Link
                          href={`/admin/kullanicilar?${sorgu}`}
                          className={`adm-cip${secili ? " pembe" : " gri"}`}
                          title={[sg.aciklama, sg.olusturan, tarih(sg.zaman)].filter(Boolean).join(" · ")}
                        >
                          {sg.ad} ({sayi(filtrele(veri.kullanicilar, filtreCoz(sg.filtre, bugun), bugun).length)})
                        </Link>
                        {secili && <SegmentSil id={sg.id} />}
                      </span>
                    );
                  })
                ) : (
                  <span className="alt">yok. Filtreleri seçip &quot;Segment olarak kaydet&quot;e bas.</span>
                )}
              </div>
              <FiltreFormu f={f} seviyeAdlari={seviyeAdlari} grup={tek(p.grup)} />
              {cipler.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 12, alignItems: "center" }}>
                  {cipler.map((c) => (
                    <span key={c} className="adm-cip">
                      {c}
                    </span>
                  ))}
                  <Link href="/admin/kullanicilar" className="alt" style={{ marginLeft: 6 }}>
                    Filtreleri temizle
                  </Link>
                </div>
              )}
            </div>

            {s.ogeler.length === 0 ? (
              <div className="adm-kart">
                <Bos>
                  {veri.kullanicilar.length ? "Bu filtrelere uyan kullanıcı yok." : "Henüz kayıtlı kullanıcı yok."}
                </Bos>
              </div>
            ) : (
              <div className="adm-tablo-kap">
                <table className="adm-tablo">
                  <thead>
                    <tr>
                      {SUTUNLAR.map((c) => (
                        <th
                          key={c.ad}
                          className={c.sag ? "sag" : ""}
                          aria-sort={c.alan === sirAlan ? (yon === "artan" ? "ascending" : "descending") : undefined}
                        >
                          {c.alan ? (
                            <Link
                              href={bag({
                                sirala: c.alan,
                                yon: c.alan === sirAlan && yon === "azalan" ? "artan" : "azalan",
                              })}
                            >
                              {c.ad}
                              <span aria-hidden>{c.alan === sirAlan ? (yon === "artan" ? "▲" : "▼") : "↕"}</span>
                            </Link>
                          ) : (
                            c.ad
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {s.ogeler.map((u) => (
                      <tr key={u.uid}>
                        <td>
                          <Link className="ad" href={`/admin/kullanicilar/${u.uid}`}>
                            {u.ad ?? "(adsız)"}
                          </Link>
                          {u.rol && (
                            <span className="adm-cip pembe" style={{ marginLeft: 6 }}>
                              {u.rol}
                            </span>
                          )}
                          {u.etiketler.slice(0, 2).map((e) => (
                            <span key={e} className="adm-cip gri" style={{ marginLeft: 6 }}>
                              {e}
                            </span>
                          ))}
                        </td>
                        <td>{u.eposta ?? "—"}</td>
                        <td>{tarih(u.kayit)}</td>
                        <td>{gunOnce(u.sonAktifGun, bugun)}</td>
                        <td>
                          {u.cef} · {u.seviyeAdi}
                        </td>
                        <td className="sag">{sayi(u.xp)}</td>
                        <td className="sag">{sayi(u.cicek)}</td>
                        <td className="sag">{sayi(u.yaprak)}</td>
                        <td className="sag">%{u.seviyeOrani}</td>
                        <td className="sag">{u.seri ? `${u.seri} 💧` : "—"}</td>
                        <td>
                          <span className={`adm-cip${u.durum === "aktif" ? "" : " gri"}`}>{DURUM_ADI[u.durum]}</span>
                          {!u.bulut && (
                            <span
                              className="adm-cip gri"
                              style={{ marginLeft: 4 }}
                              title="Bulutta ilerleme belgesi yok"
                            >
                              ilerleme yok
                            </span>
                          )}
                        </td>
                        <td>{gunOnce(u.sonOgrenmeGun, bugun)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {s.sayfaSayisi > 1 && (
              <nav
                aria-label="Sayfalar"
                style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "center", marginTop: 14 }}
              >
                {s.sayfa > 1 && (
                  <Link className="adm-dugme ikincil" href={bag({ sayfa: String(s.sayfa - 1) })}>
                    ← Önceki
                  </Link>
                )}
                <span className="alt">
                  Sayfa {s.sayfa} / {s.sayfaSayisi}
                </span>
                {s.sayfa < s.sayfaSayisi && (
                  <Link className="adm-dugme ikincil" href={bag({ sayfa: String(s.sayfa + 1) })}>
                    Sonraki →
                  </Link>
                )}
              </nav>
            )}
          </>
        );
      }}
    </AdminKapisi>
  );
}

function FiltreFormu({ f, seviyeAdlari, grup }: { f: Filtre; seviyeAdlari: string[]; grup?: string }) {
  const tarihDeger = (g?: number) => (g === undefined ? undefined : gunTarihi(g));
  return (
    <form action="/admin/kullanicilar" className="adm-filtre">
      {grup && <input type="hidden" name="grup" value={grup} />}
      <label style={{ gridColumn: "span 2" }}>
        Ad veya e-posta
        <input type="search" name="q" defaultValue={f.q} placeholder="Ara…" />
      </label>
      <label>
        Seviye
        <select name="seviye" defaultValue={f.seviye ?? ""}>
          <option value="">Hepsi</option>
          {seviyeAdlari.map((a, i) => (
            <option key={i} value={i}>
              {a}
            </option>
          ))}
        </select>
      </label>
      <label>
        Durum
        <select name="durum" defaultValue={f.durum ?? ""}>
          <option value="">Hepsi</option>
          <option value="aktif">Aktif (30 gün)</option>
          <option value="pasif">Pasif</option>
          <option value="kapali">Kapalı hesap</option>
        </select>
      </label>
      <label>
        Kayıt (başlangıç)
        <input type="date" name="kayitBas" defaultValue={tarihDeger(f.kayitBas)} />
      </label>
      <label>
        Kayıt (bitiş)
        <input type="date" name="kayitBit" defaultValue={tarihDeger(f.kayitBit)} />
      </label>
      <label>
        XP en az
        <input type="number" name="xpMin" min={0} defaultValue={f.xpMin} />
      </label>
      <label>
        XP en çok
        <input type="number" name="xpMax" min={0} defaultValue={f.xpMax} />
      </label>
      <label>
        Son aktivite
        <select name="sonAktif" defaultValue={f.sonAktif ?? ""}>
          <option value="">Hepsi</option>
          <option value="1">Bugün</option>
          <option value="3">Son 3 gün</option>
          <option value="7">Son 7 gün</option>
          <option value="30">Son 30 gün</option>
        </select>
      </label>
      <label>
        Gelmeyen
        <select name="pasifGun" defaultValue={f.pasifGun ?? ""}>
          <option value="">—</option>
          <option value="3">3+ gündür</option>
          <option value="7">7+ gündür</option>
          <option value="14">14+ gündür</option>
          <option value="30">30+ gündür</option>
        </select>
      </label>
      <label>
        Seri en az
        <input type="number" name="seriMin" min={0} defaultValue={f.seriMin} />
      </label>
      <label>
        Seviye % en az
        <input type="number" name="oranMin" min={0} max={100} defaultValue={f.oranMin} />
      </label>
      <label>
        Seviye % en çok
        <input type="number" name="oranMax" min={0} max={100} defaultValue={f.oranMax} />
      </label>
      <label>
        Beceri (çalışmış)
        <select name="beceri" defaultValue={f.beceri ?? ""}>
          <option value="">Hepsi</option>
          {BECERI_SIRASI.map((b) => (
            <option key={b} value={b}>
              {BECERI_ADI[b]}
            </option>
          ))}
        </select>
      </label>
      <label>
        O beceride en az yaprak
        <input type="number" name="beceriMin" min={1} defaultValue={f.beceriMin} />
      </label>
      <label>
        En çok çalıştığı
        <select name="yogun" defaultValue={f.yogun ?? ""}>
          <option value="">Hepsi</option>
          {BECERI_SIRASI.map((b) => (
            <option key={b} value={b}>
              {BECERI_ADI[b]}
            </option>
          ))}
        </select>
      </label>
      <label>
        Etiket
        <input type="text" name="etiket" defaultValue={f.etiket} />
      </label>
      <label style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <input type="checkbox" name="cokBeceri" value="1" defaultChecked={f.cokBeceri} /> 2+ beceri
      </label>
      <label style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <input type="checkbox" name="dusuk" value="1" defaultChecked={f.dusuk} /> Beceride zorlanan
      </label>
      <div style={{ display: "flex", gap: 8 }}>
        <button className="adm-dugme">Filtrele</button>
      </div>
    </form>
  );
}

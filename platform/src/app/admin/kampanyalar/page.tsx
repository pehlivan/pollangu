import Link from "next/link";
import { Suspense } from "react";
import { filtreCoz, filtrele, HAZIR_GRUPLAR } from "@/lib/admin/filtre";
import { kampanyalar, segmentler } from "@/lib/admin/sunucu/yonetim";
import { kampanyaGorunenDurum } from "@/lib/admin/yonetimTipleri";
import { bugunNo, gunTarihi } from "@/lib/admin/zaman";
import { sayi, tarih } from "../_ortak/bicim";
import { AdminKapisi, Bos, Iskelet, Kart, Ust, VeriZamani } from "../_ortak/ortak";
import { KampanyaFormu, KampanyaSil } from "./KampanyaFormu";

export const metadata = { title: "Kampanyalar" };

export default function KampanyalarSayfasi({ searchParams }: PageProps<"/admin/kampanyalar">) {
  return (
    <Suspense fallback={<Iskelet satir={1} />}>
      <Icerik sp={searchParams} />
    </Suspense>
  );
}

async function Icerik({ sp }: { sp: PageProps<"/admin/kampanyalar">["searchParams"] }) {
  const p = await sp;
  return (
    <AdminKapisi devam="/admin/kampanyalar">
      {async (_, veri) => {
        const gun = bugunNo();
        const bugun = gunTarihi(gun);
        const [liste, segs] = await Promise.all([kampanyalar(), segmentler()]);
        const kisi = (f: Record<string, string>) => filtrele(veri.kullanicilar, filtreCoz(f, gun), gun).length;
        const secenekler = [
          ...segs.map((s) => ({ tur: "segment" as const, kod: s.id, ad: s.ad, kisi: kisi(s.filtre) })),
          ...HAZIR_GRUPLAR.map((g) => ({ tur: "grup" as const, kod: g.kod, ad: g.ad, kisi: kisi({ grup: g.kod }) })),
        ];
        const hedefAdi = (tur: string, kod: string) =>
          tur === "hepsi"
            ? { ad: "Tüm kullanıcılar", kisi: veri.kullanicilar.length, bag: "/admin/kullanicilar" }
            : (() => {
                const s = secenekler.find((x) => x.tur === tur && x.kod === kod);
                const seg = segs.find((x) => x.id === kod);
                return {
                  ad: s?.ad ?? "(silinmiş hedef)",
                  kisi: s?.kisi ?? 0,
                  bag:
                    tur === "grup"
                      ? `/admin/kullanicilar?grup=${kod}`
                      : seg
                        ? `/admin/kullanicilar?${new URLSearchParams(seg.filtre)}`
                        : "/admin/kullanicilar",
                };
              })();
        const tek = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
        const duzenlenen = liste.find((k) => k.id === tek(p.duzenle));
        return (
          <>
            <Ust baslik="Özel teklifler ve kampanyalar" aciklama={<VeriZamani zaman={veri.zaman} />} />
            <p className="adm-uyari" style={{ marginBottom: 14 }}>
              Bu bölüm kampanyaları planlamak içindir:{" "}
              <b>hiçbir kullanıcıya otomatik mesaj, teklif ya da bildirim gönderilmez</b>. &quot;Aktif&quot; yalnızca
              bir işarettir. İleride e-posta/push bağlandığında her gönderim ayrıca senin onayını isteyecek.
            </p>
            <Kart
              baslik={duzenlenen ? `Düzenle: ${duzenlenen.ad}` : "Yeni kampanya"}
              sag={duzenlenen && <Link href="/admin/kampanyalar">Yeni kampanya →</Link>}
            >
              <KampanyaFormu
                kampanya={duzenlenen}
                secenekler={secenekler}
                toplam={veri.kullanicilar.length}
                bugun={bugun}
              />
            </Kart>
            <h2 className="adm-bolum">Kampanyalar</h2>
            {liste.length ? (
              <div className="adm-tablo-kap">
                <table className="adm-tablo">
                  <thead>
                    <tr>
                      <th>Kampanya</th>
                      <th>Hedef</th>
                      <th className="sag">Kişi</th>
                      <th>Avantaj</th>
                      <th>Tarih</th>
                      <th>Durum</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {liste.map((k) => {
                      const h = hedefAdi(k.hedefTur, k.hedefKod);
                      const d = kampanyaGorunenDurum(k, bugun);
                      return (
                        <tr key={k.id}>
                          <td style={{ whiteSpace: "normal", maxWidth: 280 }}>
                            <b>{k.ad}</b>
                            {k.aciklama && <div className="alt">{k.aciklama}</div>}
                          </td>
                          <td>
                            <Link href={h.bag}>{h.ad}</Link>
                          </td>
                          <td className="sag">{sayi(h.kisi)}</td>
                          <td style={{ whiteSpace: "normal" }}>{k.avantaj || "—"}</td>
                          <td>
                            {k.baslangic} → {k.bitis}
                            <div className="alt">
                              {k.olusturan ?? "?"} · {tarih(k.guncelleme, true)}
                            </div>
                          </td>
                          <td>
                            <span className={`adm-cip${d === "Aktif" ? "" : d === "Taslak" ? " gri" : " pembe"}`}>
                              {d}
                            </span>
                          </td>
                          <td className="sag" style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                            <Link className="adm-dugme ikincil" href={`/admin/kampanyalar?duzenle=${k.id}`}>
                              Düzenle
                            </Link>
                            <KampanyaSil id={k.id} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="adm-kart">
                <Bos>Henüz kampanya yok.</Bos>
              </div>
            )}
          </>
        );
      }}
    </AdminKapisi>
  );
}

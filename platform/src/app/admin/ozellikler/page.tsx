import { Suspense } from "react";
import { OLCULEMEYENLER, ozellikKullanimi, type HaftaKullanimi } from "@/lib/admin/ozellikKullanimi";
import { ozellikKayitlari } from "@/lib/admin/sunucu/ozellik";
import { bugunNo, gunEtiketi } from "@/lib/admin/zaman";
import { sayi } from "../_ortak/bicim";
import { AdminKapisi, Iskelet, Kart, Ust } from "../_ortak/ortak";

export const metadata = { title: "Özellik kullanımı" };

export default function OzelliklerSayfasi() {
  return (
    <Suspense fallback={<Iskelet />}>
      <Icerik />
    </Suspense>
  );
}

type Satir = { ad: string; deger: (h: HaftaKullanimi) => string; not?: string; altSinir?: boolean };

const SATIRLAR: Satir[] = [
  { ad: "Aktif kullanıcı (en az 1 yaprak)", deger: (h) => sayi(h.aktif), not: "karşılaştırma tabanı" },
  {
    ad: "Günlük görevler: ödül toplayan",
    deger: (h) => `${sayi(h.gorev.kullanici)} kişi · ${sayi(h.gorev.gorev)} görev · ${sayi(h.gorev.hepsi)} üçü birden`,
    not: "kayıt yalnız son toplama gününü tutar; görev sayısı o güne ait",
    altSinir: true,
  },
  {
    ad: "Bahçe sözü: söz veren",
    deger: (h) => sayi(h.soz.veren),
    not: "kayıtta yalnız son söz durur",
    altSinir: true,
  },
  {
    ad: "Bahçe sözü: tamamlanan (7 / 14 / 30)",
    deger: (h) => `${sayi(h.soz.tamamlanan["7"])} / ${sayi(h.soz.tamamlanan["14"])} / ${sayi(h.soz.tamamlanan["30"])}`,
    not: "bu dönemde süresi dolup her günü tutulan sözler",
    altSinir: true,
  },
  {
    ad: "Nazik canlandırma",
    deger: (h) => `${sayi(h.canlandirma.kullanim)} kez · ${sayi(h.canlandirma.gunes)} güneş`,
    not: "7 günde en fazla bir kez; son 7 gün kesin",
    altSinir: true,
  },
  {
    ad: "Anı mührü",
    deger: (h) => `${sayi(h.ani.ani)} anı · ${sayi(h.ani.kullanici)} kişi`,
    not: "kullanıcı başına en yeni 100 anı saklanır",
  },
  {
    ad: "Petek Defteri: Zorlandıklarım",
    deger: (h) => `${sayi(h.petek.girdi)} girdi · ${sayi(h.petek.kullanici)} kişi`,
    not: "bu dönemde düşen ya da tekrar edilen girdiler (son dokunuş günü)",
    altSinir: true,
  },
];

async function Icerik() {
  return (
    <AdminKapisi devam="/admin/ozellikler">
      {async () => {
        const o = ozellikKullanimi(await ozellikKayitlari(), bugunNo());
        const aralik = (p: { bas: number; bit: number }) => `${gunEtiketi(p.bas)} – ${gunEtiketi(p.bit)}`;
        return (
          <>
            <Ust
              baslik="Özellik kullanımı"
              aciklama="Oyunlaştırma parçalarını kaç kişinin kullandığı; yalnız toplam sayılar, kimse tek tek gösterilmez. Firestore'da zaten duran kayıtlardan hesaplanır, yeni veri toplanmaz. Yalnız giriş yapmış kullanıcılar sayılır (misafirin verisi cihazında kalır). Veri 5 dakika önbellekte tutulur."
            />
            <Kart
              baslik="Son 7 gün ve önceki 7 gün"
              alt="* işaretli satırlarda önceki haftanın sayısı alt sınırdır: kayıt yalnız son durumu tutar, bu hafta yeniden kullanan kişinin önceki kaydı yerine yazılmıştır."
            >
              <div className="adm-tablo-kap">
                <table className="adm-tablo" data-testid="ozellik-tablosu">
                  <thead>
                    <tr>
                      <th>Özellik</th>
                      <th>Son 7 gün ({aralik(o.buPencere)})</th>
                      <th>Önceki 7 gün ({aralik(o.oncekiPencere)})</th>
                      <th>Not</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SATIRLAR.map((s) => (
                      <tr key={s.ad}>
                        <td>{s.ad}</td>
                        <td>{s.deger(o.bu)}</td>
                        <td>
                          {s.deger(o.onceki)}
                          {s.altSinir ? " *" : ""}
                        </td>
                        <td style={{ whiteSpace: "normal", color: "var(--adm-soluk)" }}>{s.not ?? ""}</td>
                      </tr>
                    ))}
                    {OLCULEMEYENLER.map((x) => (
                      <tr key={x.ad}>
                        <td>{x.ad}</td>
                        <td colSpan={2}>Ölçülemiyor</td>
                        <td style={{ whiteSpace: "normal", color: "var(--adm-soluk)" }}>{x.neden}</td>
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

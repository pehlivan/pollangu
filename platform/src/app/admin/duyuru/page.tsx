import { Suspense } from "react";
import { duyuruAdaylari } from "@/lib/bildirim/sunucu";
import { duzMetin, sonYenilik } from "@/lib/yenilik/yenilikler";
import { sayi } from "../_ortak/bicim";
import { AdminKapisi, Bos, Iskelet, Kart, Ust, VeriZamani } from "../_ortak/ortak";
import { DuyuruFormu, Kopyala } from "./DuyuruFormu";

export const metadata = { title: "Duyuru" };

export default function DuyuruSayfasi() {
  return (
    <Suspense fallback={<Iskelet satir={2} />}>
      <AdminKapisi devam="/admin/duyuru">
        {async (_, veri) => {
          const y = sonYenilik();
          if (!y) return <Bos>Duyurulacak yenilik yok (src/lib/yenilik/yenilikler.ts).</Bos>;
          const sayim = await duyuruAdaylari(y.id).catch(() => null);
          const epostalar = veri.kullanicilar.filter((k) => k.eposta && k.dogrulandi).map((k) => k.eposta!);
          return (
            <>
              <Ust baslik="Yenilikleri duyur" aciklama={<VeriZamani zaman={veri.zaman} />} />
              <p className="adm-uyari" style={{ marginBottom: 14 }}>
                Uygulamaya giren herkes son duyuruyu açılışta bir kez kart olarak görür (misafirler dahil; metin{" "}
                <code>src/lib/yenilik/yenilikler.ts</code>). Bu sayfadaki gönderimler <b>yalnız düğmeye basınca</b>{" "}
                yapılır.
              </p>
              <Kart baslik={y.baslik} alt={`Son duyuru · ${y.id}`}>
                <ul style={{ display: "grid", gap: 6, paddingLeft: 0, listStyle: "none" }}>
                  {y.maddeler.map((m) => (
                    <li key={m.baslik}>
                      {m.simge} <b>{m.baslik}:</b> {m.metin}
                    </li>
                  ))}
                </ul>
              </Kart>
              <Kart
                baslik="Web push bildirimi"
                alt={
                  sayim
                    ? `${sayi(sayim.abone)} kişi bildirimleri açmış; ${sayi(sayim.aday)} kişi bu duyuruyu henüz almadı.`
                    : "Abone sayısı okunamadı (servis hesabı?)."
                }
              >
                <DuyuruFormu id={y.id} baslik={y.baslik} govde={y.ozet} aday={sayim?.aday ?? 0} />
              </Kart>
              <Kart
                baslik="E-posta"
                alt={`${sayi(epostalar.length)} doğrulanmış adres. Kendi e-postandan gönder; adresleri mutlaka BCC'ye koy.`}
              >
                <p className="alt" style={{ marginBottom: 6 }}>
                  Alıcılar (BCC):
                </p>
                <textarea readOnly rows={4} value={epostalar.join(", ")} style={{ width: "100%" }} />
                <Kopyala metin={epostalar.join(", ")} etiket="Adresleri kopyala" />
                <p className="alt" style={{ margin: "12px 0 6px" }}>
                  Konu: {y.ozet}
                </p>
                <textarea
                  readOnly
                  rows={12}
                  style={{ width: "100%" }}
                  value={`Merhaba,\n\n${duzMetin(y)}\n\nHepsini denemek için: https://pollangu.com/app\n\nBu e-postayı Pollangu hesabın olduğu için aldın. Duyuru almak istemiyorsan bu e-postayı yanıtlaman yeterli.\n\nPollangu`}
                />
              </Kart>
            </>
          );
        }}
      </AdminKapisi>
    </Suspense>
  );
}

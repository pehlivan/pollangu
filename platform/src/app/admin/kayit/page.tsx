import Link from "next/link";
import { Suspense } from "react";
import { islemKayitlari } from "@/lib/admin/sunucu/yonetim";
import { tarih } from "../_ortak/bicim";
import { AdminKapisi, Bos, Iskelet, Ust } from "../_ortak/ortak";

export const metadata = { title: "İşlem kaydı" };

const ISLEM: Record<string, string> = {
  "profil-goruntule": "Profil görüntüledi",
  "not-ekle": "Not ekledi",
  "not-sil": "Not sildi",
  "etiket-guncelle": "Etiketleri güncelledi",
  "csv-indir": "CSV indirdi",
  "segment-kaydet": "Segment kaydetti",
  "segment-sil": "Segment sildi",
  "kampanya-olustur": "Kampanya oluşturdu",
  "kampanya-guncelle": "Kampanya güncelledi",
  "kampanya-sil": "Kampanya sildi",
  "veri-yenile": "Veriyi yeniledi",
};

export default function KayitSayfasi() {
  return (
    <Suspense fallback={<Iskelet satir={1} />}>
      <Icerik />
    </Suspense>
  );
}

async function Icerik() {
  return (
    <AdminKapisi devam="/admin/kayit">
      {async () => {
        const kayitlar = await islemKayitlari();
        return (
          <>
            <Ust
              baslik="İşlem kaydı"
              aciklama="Yöneticilerin önemli işlemleri (son 200). Kişisel veriye erişim ve dışa aktarma KVKK gereği kaydedilir."
            />
            {kayitlar.length ? (
              <div className="adm-tablo-kap">
                <table className="adm-tablo">
                  <thead>
                    <tr>
                      <th>Zaman</th>
                      <th>Yönetici</th>
                      <th>İşlem</th>
                      <th>Hedef</th>
                      <th>Ayrıntı</th>
                    </tr>
                  </thead>
                  <tbody>
                    {kayitlar.map((k) => (
                      <tr key={k.id}>
                        <td>{tarih(k.zaman, true)}</td>
                        <td>{k.adminEposta ?? "—"}</td>
                        <td>{ISLEM[k.islem] ?? k.islem}</td>
                        <td>
                          {k.hedef && k.islem.match(/profil|not|etiket/) ? (
                            <Link href={`/admin/kullanicilar/${k.hedef}`}>{k.hedef.slice(0, 10)}…</Link>
                          ) : (
                            (k.hedef ?? "—")
                          )}
                        </td>
                        <td style={{ whiteSpace: "normal", color: "var(--adm-soluk)" }}>
                          {k.ayrinti
                            ? Object.entries(k.ayrinti)
                                .map(([a, v]) => `${a}: ${v}`)
                                .join(" · ")
                            : ""}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="adm-kart">
                <Bos>Henüz kayıt yok.</Bos>
              </div>
            )}
          </>
        );
      }}
    </AdminKapisi>
  );
}

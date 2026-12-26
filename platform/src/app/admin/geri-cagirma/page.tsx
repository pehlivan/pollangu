import Link from "next/link";
import { Suspense } from "react";
import {
  epostaAdaylari,
  epostaMetni,
  GERI_CAGIRMA_ARASI,
  GERI_CAGIRMA_MESAJLARI,
  GRUPLAR,
  grupKoduMu,
  grupOzeti,
  type GeriCagirmaSatiri,
  type GrupKodu,
} from "@/lib/admin/geriCagirma";
import { geriCagirmaVerisi } from "@/lib/admin/sunucu/geriCagirma";
import { bugunNo, tarihGun } from "@/lib/admin/zaman";
import { gonderimOrtamiUygunMu } from "@/lib/bildirim/bildirim";
import { gunOnce, sayi } from "../_ortak/bicim";
import { AdminKapisi, Bos, Iskelet, Kart, Stat, Ust, VeriZamani } from "../_ortak/ortak";
import { Kopyala } from "../duyuru/DuyuruFormu";
import { EpostaGonderildiFormu, GeriCagirmaFormu } from "./GeriCagirmaFormu";

export const metadata = { title: "Geri çağırma" };

/** Listede en fazla bu kadar satır (en uzun ara önce). */
const AZAMI_SATIR = 300;

export default function GeriCagirmaSayfasi({ searchParams }: PageProps<"/admin/geri-cagirma">) {
  return (
    <Suspense fallback={<Iskelet satir={2} />}>
      <Icerik sp={searchParams} />
    </Suspense>
  );
}

async function Icerik({ sp }: { sp: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await sp;
  const grup: GrupKodu = grupKoduMu(p.grup) ? p.grup : "g3";
  return (
    <AdminKapisi devam="/admin/geri-cagirma">
      {async () => {
        const v = await geriCagirmaVerisi().catch((e: Error) => {
          console.error("admin geri-cagirma", e.message);
          return null;
        });
        if (!v) return <Bos>Kullanıcı verisi okunamadı (servis hesabı?).</Bos>;
        const bugun = bugunNo();
        const canli = gonderimOrtamiUygunMu(process.env.VERCEL_ENV);
        const g = GRUPLAR.find((x) => x.kod === grup)!;
        const o = grupOzeti(v.satirlar, grup);
        const satirlar = v.satirlar.filter((x) => x.grup === grup);
        const eposta = epostaAdaylari(v.satirlar, grup);
        const mesaj = GERI_CAGIRMA_MESAJLARI[grup];
        return (
          <>
            <Ust
              baslik="Geri çağırma"
              aciklama={
                <>
                  Ara veren kullanıcılara, yalnız senin onayınla, bir kez hatırlatma. <VeriZamani zaman={v.zaman} />
                </>
              }
            />
            {!canli && (
              <p className="adm-hata" style={{ marginBottom: 14 }} data-testid="onizleme-uyari">
                Bu bir önizleme: veriler canlı veritabanından okunur ama buradan <b>hiçbir gönderim yapılmaz</b>.
                Göndermek için pollangu.com/admin/geri-cagirma sayfasını kullan.
              </p>
            )}
            <p className="adm-uyari" style={{ marginBottom: 14 }}>
              Aynı kişiye {GERI_CAGIRMA_ARASI} günde en fazla bir geri çağırma gider. Bildirim, bugün akşam hatırlatması
              almış olana gitmez; bugün geri çağrılana da akşam hatırlatması gitmez. Yönetici ve editörler ile
              &quot;test&quot; etiketliler listede yoktur. Kanalı olmayanlar uygulamaya döndüklerinde Bugün&apos;de
              &quot;Tekrar hoş geldin&quot; kartını görür.
              {!v.bildirimOkundu && " Bildirim abonelikleri okunamadı: 🔔 kanalı boş görünür."}
              {!v.epostaOkundu && " E-posta onayları okunamadı: ✉️ kanalı boş görünür."}
            </p>
            <div className="adm-segmentli" role="group" aria-label="Grup" style={{ marginBottom: 14 }}>
              {GRUPLAR.map((x) => (
                <Link
                  key={x.kod}
                  href={`/admin/geri-cagirma?grup=${x.kod}`}
                  aria-current={x.kod === grup ? "true" : undefined}
                >
                  {x.ad} ({sayi(v.satirlar.filter((s) => s.grup === x.kod).length)})
                </Link>
              ))}
            </div>
            <div className="adm-izgara">
              <Stat etiket={g.ad} deger={sayi(o.toplam)} not={g.alt} />
              <Stat
                etiket="🔔 Bildirimle ulaşılabilir"
                deger={sayi(o.push)}
                not="bildirimi açık ve şu an gönderilebilir"
              />
              <Stat etiket="✉️ E-postayla ulaşılabilir" deger={sayi(o.eposta)} not="onaylı ve doğrulanmış adres" />
              <Stat
                etiket="Kanalı yok"
                deger={sayi(o.kanalsiz)}
                not={`${sayi(o.sinirda)} kişi ${GERI_CAGIRMA_ARASI} gün sınırında bekliyor`}
              />
            </div>
            <Kart
              baslik="🔔 Bildirim gönder"
              alt="Metni gönderimden önce değiştirebilirsin. Ana dili İngilizce olanlara hazır İngilizce metin gider."
            >
              <GeriCagirmaFormu
                key={grup}
                grup={grup}
                grupAdi={g.ad}
                baslik={mesaj.baslik}
                govde={mesaj.govde}
                aday={o.push}
                canli={canli}
              />
            </Kart>
            <Kart
              baslik="✉️ E-posta"
              alt={`${sayi(eposta.length)} adres. Kendi e-postandan gönder, adresleri mutlaka BCC'ye koy; gönderdikten sonra "Gönderdim"e bas (${GERI_CAGIRMA_ARASI} gün sınırı için kaydedilir).`}
            >
              {eposta.length ? (
                <>
                  <p className="alt" style={{ marginBottom: 6 }}>
                    Alıcılar (BCC):
                  </p>
                  <textarea
                    readOnly
                    rows={3}
                    value={eposta.map((x) => x.eposta).join(", ")}
                    style={{ width: "100%" }}
                  />
                  <Kopyala metin={eposta.map((x) => x.eposta).join(", ")} etiket="Adresleri kopyala" />
                  <p className="alt" style={{ margin: "12px 0 6px" }}>
                    Konu: {mesaj.baslik}
                  </p>
                  <textarea readOnly rows={9} style={{ width: "100%" }} value={epostaMetni(mesaj)} />
                  <EpostaGonderildiFormu key={grup} grup={grup} alici={eposta.length} canli={canli} />
                </>
              ) : (
                <Bos>Bu grupta e-posta onayı veren, adresi doğrulanmış ve şu an gönderilebilecek kimse yok.</Bos>
              )}
            </Kart>
            <Kart
              baslik={`${g.ad}: kişiler`}
              alt={
                satirlar.length > AZAMI_SATIR
                  ? `En uzun ara veren ${sayi(AZAMI_SATIR)} kişi gösteriliyor (toplam ${sayi(satirlar.length)}).`
                  : `${sayi(satirlar.length)} kişi · en uzun ara önce`
              }
            >
              {satirlar.length ? (
                <Tablo satirlar={satirlar.slice(0, AZAMI_SATIR)} bugun={bugun} />
              ) : (
                <Bos>Bu grupta kimse yok.</Bos>
              )}
            </Kart>
          </>
        );
      }}
    </AdminKapisi>
  );
}

function Tablo({ satirlar, bugun }: { satirlar: GeriCagirmaSatiri[]; bugun: number }) {
  return (
    <div className="adm-tablo-kap">
      <table className="adm-tablo" data-testid="geri-cagirma-tablo">
        <thead>
          <tr>
            <th>Ad</th>
            <th>Son çalışma</th>
            <th>Kaldığı çiçek</th>
            <th className="sag">Yaprak</th>
            <th>Kanal</th>
            <th>Son geri çağırma</th>
          </tr>
        </thead>
        <tbody>
          {satirlar.map((s) => (
            <tr key={s.uid}>
              <td>
                <Link className="ad" href={`/admin/kullanicilar/${s.uid}`}>
                  {s.ad ?? s.eposta ?? "(adsız)"}
                </Link>
              </td>
              <td>
                {s.sonCalisma === null ? `Hiç (kayıt ${gunOnce(s.kayitGun, bugun)})` : gunOnce(s.sonCalisma, bugun)}
              </td>
              <td>{s.kaldigi ?? "—"}</td>
              <td className="sag">{sayi(s.yaprak)}</td>
              <td>
                {s.kanal.push && <span title="Bildirim açık">🔔 </span>}
                {s.kanal.eposta && <span title="E-posta onayı ve doğrulanmış adres">✉️</span>}
                {!s.kanal.push && !s.kanal.eposta && "yok"}
              </td>
              <td>
                {s.sonGonderim ? gunOnce(tarihGun(s.sonGonderim), bugun) : "—"}
                {!s.uygun && <span className="adm-cip"> sınırda</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

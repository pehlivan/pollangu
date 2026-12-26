import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { adminDurumu } from "@/lib/admin/sunucu/yetki";
import { kullaniciVerisi, type Anlik } from "@/lib/admin/sunucu/veri";
import { ARALIKLAR, gunTarihi, type Aralik } from "@/lib/admin/zaman";
import type { OturumKullanicisi } from "@/lib/oturum/kurallar";
import { sayi, tarih } from "./bicim";
import { OlcumKapat } from "./OlcumKapat";
import { Yenile } from "./Yenile";

export function Ust({ baslik, aciklama, sag }: { baslik: string; aciklama?: ReactNode; sag?: ReactNode }) {
  return (
    <header className="adm-ust">
      <div>
        <h1>{baslik}</h1>
        {aciklama && <p>{aciklama}</p>}
      </div>
      {sag && <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>{sag}</div>}
    </header>
  );
}

export function Stat({
  etiket,
  deger,
  not,
  kucuk,
}: {
  etiket: string;
  deger: ReactNode;
  not?: ReactNode;
  kucuk?: boolean;
}) {
  return (
    <div className="adm-kart adm-stat">
      <div className="etiket">{etiket}</div>
      <div className={`deger${kucuk ? " kucuk" : ""}`}>{deger}</div>
      {not && <div className="not">{not}</div>}
    </div>
  );
}

/** Mevcut veriden hesaplanamayan metrik: uydurma sayı yerine açıkça söylenir. */
export function OlcumYok({ neden }: { neden?: string }) {
  return (
    <span className="adm-olcum-yok" title={neden}>
      Henüz ölçülmüyor
    </span>
  );
}

export function Kart({
  baslik,
  alt,
  children,
  sag,
}: {
  baslik: string;
  alt?: ReactNode;
  children: ReactNode;
  sag?: ReactNode;
}) {
  return (
    <section className="adm-kart">
      <header>
        <div>
          <h2>{baslik}</h2>
          {alt && <div className="alt">{alt}</div>}
        </div>
        {sag}
      </header>
      {children}
    </section>
  );
}

export function Yatay({
  veri,
  renk = "#287677",
  bicim = (n: number) => sayi(n),
}: {
  veri: { etiket: ReactNode; deger: number; renk?: string; ek?: ReactNode }[];
  renk?: string;
  bicim?: (n: number) => string;
}) {
  const en = Math.max(1, ...veri.map((v) => v.deger));
  if (!veri.length) return <Bos>Veri yok</Bos>;
  return (
    <div className="adm-yatay">
      {veri.map((v, i) => (
        <div className="satir" key={i}>
          <span>{v.etiket}</span>
          <span className="cubuk" title={bicim(v.deger)}>
            <i style={{ width: `${(v.deger / en) * 100}%`, background: v.renk ?? renk }} />
          </span>
          <span className="sayi">
            {bicim(v.deger)}
            {v.ek}
          </span>
        </div>
      ))}
    </div>
  );
}

export const Bos = ({ children }: { children: ReactNode }) => <div className="adm-bos">{children}</div>;

export function Iskelet({ satir = 3 }: { satir?: number }) {
  return (
    <div aria-busy="true" aria-label="Yükleniyor">
      <div className="adm-iskelet" style={{ height: 40, width: 260, marginBottom: 22 }} />
      <div className="adm-izgara">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="adm-iskelet" style={{ height: 96 }} />
        ))}
      </div>
      {Array.from({ length: satir }, (_, i) => (
        <div key={i} className="adm-iskelet" style={{ height: 220, marginTop: 14 }} />
      ))}
    </div>
  );
}

function YetkiYok() {
  return (
    <div className="adm-kart" style={{ maxWidth: 520 }}>
      <h1 style={{ fontSize: 28, color: "var(--adm-teal)" }}>Yetkin yok</h1>
      <p style={{ marginTop: 8 }}>
        Yönetim paneli yalnızca yöneticilere açıktır. <Link href="/app">Uygulamaya dön</Link>
      </p>
    </div>
  );
}

/**
 * Sayfanın kapısı: giriş yoksa girişe yönlendirir, admin değilse "Yetkin yok" gösterir,
 * adminse veriyi yükleyip içeriği çizer. Veri okunamazsa hatayı açıkça gösterir.
 */
export async function AdminKapisi({
  devam,
  children,
}: {
  devam: string;
  children: (admin: OturumKullanicisi, veri: Anlik) => ReactNode | Promise<ReactNode>;
}) {
  const d = await adminDurumu();
  if (d.tur === "giris-yok") redirect(`/giris?devam=${encodeURIComponent(devam).replace(/%2F/g, "/")}`);
  if (d.tur === "yetki-yok") return <YetkiYok />;
  let veri: Anlik;
  try {
    veri = await kullaniciVerisi();
  } catch (e) {
    console.error("admin veri", e);
    return (
      <div className="adm-hata">
        <b>Veriler okunamadı.</b>{" "}
        {e instanceof Error && e.message === "servis-hesabi-yok"
          ? "Sunucuda Firebase servis hesabı tanımlı değil (FIREBASE_* ortam değişkenleri)."
          : "Firebase'e bağlanırken bir hata oldu. Birkaç dakika sonra yeniden dene."}
      </div>
    );
  }
  return (
    <>
      <OlcumKapat />
      {await children(d.kullanici, veri)}
    </>
  );
}

export function VeriZamani({ zaman }: { zaman: number }) {
  return (
    <span className="alt" style={{ color: "var(--adm-soluk)", fontSize: 12 }}>
      Veri: {tarih(zaman, true)} <Yenile />
    </span>
  );
}

/** Tarih aralığı seçici: hazır aralıklar bağlantı, özel aralık GET formu (JS gerekmez). */
export function AralikSecici({
  aralik,
  yol,
  ekParametreler = {},
}: {
  aralik: Aralik;
  yol: string;
  ekParametreler?: Record<string, string>;
}) {
  const bag = (kod: string) => `${yol}?${new URLSearchParams({ ...ekParametreler, aralik: kod })}`;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
      <div className="adm-segmentli" role="group" aria-label="Tarih aralığı">
        {ARALIKLAR.map((a) => (
          <Link key={a.kod} href={bag(a.kod)} aria-current={aralik.kod === a.kod ? "true" : undefined}>
            {a.etiket}
          </Link>
        ))}
      </div>
      <form action={yol} style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
        {Object.entries(ekParametreler).map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v} />
        ))}
        <input type="hidden" name="aralik" value="ozel" />
        <input type="date" name="bas" aria-label="Başlangıç" defaultValue={gunTarihi(aralik.bas)} required />
        <input type="date" name="bit" aria-label="Bitiş" defaultValue={gunTarihi(aralik.bit)} required />
        <button className={`adm-dugme ${aralik.kod === "ozel" ? "" : "ikincil"}`}>Uygula</button>
      </form>
    </div>
  );
}

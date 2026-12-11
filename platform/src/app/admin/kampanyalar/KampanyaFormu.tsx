"use client";

import { useActionState, useState, useTransition } from "react";
import { kampanyaKaydetEylem, kampanyaSilEylem, type Sonuc } from "../eylemler";
import type { Kampanya } from "@/lib/admin/yonetimTipleri";

type Secenek = { tur: "segment" | "grup"; kod: string; ad: string; kisi: number };

export function KampanyaFormu({
  kampanya,
  secenekler,
  toplam,
  bugun,
}: {
  kampanya?: Kampanya;
  secenekler: Secenek[];
  toplam: number;
  bugun: string;
}) {
  const [durum, eylem, bekliyor] = useActionState<Sonuc, FormData>(kampanyaKaydetEylem, {});
  const ilk = kampanya
    ? kampanya.hedefTur === "hepsi"
      ? "hepsi:"
      : `${kampanya.hedefTur}:${kampanya.hedefKod}`
    : "hepsi:";
  const [hedef, setHedef] = useState(ilk);
  const [tur, kod] = hedef.split(/:(.*)/) as [string, string];
  const kisi = tur === "hepsi" ? toplam : (secenekler.find((s) => s.tur === tur && s.kod === kod)?.kisi ?? 0);
  return (
    <form action={eylem} className="adm-filtre" key={kampanya?.id ?? "yeni"}>
      {kampanya && <input type="hidden" name="id" value={kampanya.id} />}
      <input type="hidden" name="hedefTur" value={tur} />
      <input type="hidden" name="hedefKod" value={kod ?? ""} />
      <label style={{ gridColumn: "span 2" }}>
        Kampanya adı
        <input type="text" name="ad" required minLength={2} maxLength={80} defaultValue={kampanya?.ad} />
      </label>
      <label style={{ gridColumn: "span 2" }}>
        Hedef kullanıcı grubu
        <select value={hedef} onChange={(e) => setHedef(e.target.value)}>
          <option value="hepsi:">Tüm kullanıcılar ({toplam})</option>
          <optgroup label="Kaydedilmiş segmentler">
            {secenekler
              .filter((s) => s.tur === "segment")
              .map((s) => (
                <option key={s.kod} value={`segment:${s.kod}`}>
                  {s.ad} ({s.kisi})
                </option>
              ))}
          </optgroup>
          <optgroup label="Hazır gruplar">
            {secenekler
              .filter((s) => s.tur === "grup")
              .map((s) => (
                <option key={s.kod} value={`grup:${s.kod}`}>
                  {s.ad} ({s.kisi})
                </option>
              ))}
          </optgroup>
        </select>
      </label>
      <label style={{ gridColumn: "1 / -1" }}>
        Açıklama
        <textarea name="aciklama" rows={2} maxLength={1000} defaultValue={kampanya?.aciklama} />
      </label>
      <label style={{ gridColumn: "span 2" }}>
        İndirim / sunulan avantaj
        <input
          type="text"
          name="avantaj"
          maxLength={200}
          defaultValue={kampanya?.avantaj}
          placeholder="ör. 1 ay Premium ücretsiz"
        />
      </label>
      <label>
        Başlangıç
        <input type="date" name="baslangic" required defaultValue={kampanya?.baslangic ?? bugun} />
      </label>
      <label>
        Bitiş
        <input type="date" name="bitis" required defaultValue={kampanya?.bitis ?? bugun} />
      </label>
      <label>
        Durum
        <select name="durum" defaultValue={kampanya?.durum ?? "taslak"}>
          <option value="taslak">Taslak</option>
          <option value="aktif">Aktif</option>
          <option value="bitti">Sona erdi</option>
        </select>
      </label>
      <div style={{ gridColumn: "1 / -1", display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
        <button className="adm-dugme" disabled={bekliyor}>
          {bekliyor ? "Kaydediliyor…" : kampanya ? "Kampanyayı güncelle" : "Kampanya oluştur"}
        </button>
        <span className="alt">Şu an hedefte {kisi} kişi var. Kaydetmek kimseye mesaj göndermez.</span>
        {durum.hata && <span className="adm-cip pembe">{durum.hata}</span>}
        {durum.tamam && <span className="adm-cip">{durum.tamam}</span>}
      </div>
    </form>
  );
}

export function KampanyaSil({ id }: { id: string }) {
  const [bekliyor, baslat] = useTransition();
  const [emin, setEmin] = useState(false);
  return emin ? (
    <span style={{ display: "inline-flex", gap: 6 }}>
      <button
        type="button"
        className="adm-dugme tehlike"
        disabled={bekliyor}
        onClick={() => baslat(() => kampanyaSilEylem(id))}
      >
        {bekliyor ? "Siliniyor…" : "Evet, sil"}
      </button>
      <button type="button" className="adm-dugme ikincil" onClick={() => setEmin(false)}>
        Vazgeç
      </button>
    </span>
  ) : (
    <button type="button" className="adm-dugme ikincil" onClick={() => setEmin(true)}>
      Sil
    </button>
  );
}

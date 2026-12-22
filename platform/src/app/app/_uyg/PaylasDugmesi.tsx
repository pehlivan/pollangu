"use client";

import { tx } from "@/lib/arayuz/dil";
import { useState } from "react";
import { satirlaraBol, SITE_ADRESI, type PaylasimKarti } from "@/lib/paylasim/kart";

/** Kartın boyutu: Instagram/WhatsApp durumuna uygun 4:5. */
const G = 1080;
const Y = 1350;
const MARKA = '"Pollangu Baslik", "Plus Jakarta Sans Variable", sans-serif';
const GOVDE = '"Plus Jakarta Sans Variable", system-ui, sans-serif';

function resimYukle(src: string): Promise<HTMLImageElement | null> {
  return new Promise((coz) => {
    const r = new Image();
    r.onload = () => coz(r);
    r.onerror = () => coz(null);
    r.src = src;
  });
}

function yuvarlakDikdortgen(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/** Kartı 1080×1350 PNG olarak çizer. */
export async function kartCiz(k: PaylasimKarti): Promise<Blob> {
  await Promise.all([
    document.fonts.load(`64px ${MARKA}`, k.baslik),
    document.fonts.load(`40px ${GOVDE}`, k.alt ?? "a"),
  ]).catch(() => {});
  const [gorsel, maskot] = await Promise.all([
    k.gorsel ? resimYukle(k.gorsel) : Promise.resolve(null),
    resimYukle("/img/cicek-maskot.svg"),
  ]);
  const cv = document.createElement("canvas");
  cv.width = G;
  cv.height = Y;
  const c = cv.getContext("2d")!;

  // Zemin: logodaki gibi baldan şeftaliye, oradan turkuaza.
  const zemin = c.createLinearGradient(0, 0, 0, Y);
  zemin.addColorStop(0, "#FFE3A6");
  zemin.addColorStop(0.26, "#FFD3BC");
  zemin.addColorStop(0.44, "#FFE9EF");
  zemin.addColorStop(0.68, "#C6F1E9");
  zemin.addColorStop(1, "#45DBD1");
  c.fillStyle = zemin;
  c.fillRect(0, 0, G, Y);

  // Üst: maskot + "pollangu".
  if (maskot) c.drawImage(maskot, 80, 70, 120, 120);
  c.fillStyle = "#173F4A";
  c.font = `76px ${MARKA}`;
  c.textBaseline = "middle";
  c.textAlign = "left";
  c.fillText("pollangu", 220, 126);

  // Beyaz kart: önce içerik ölçülür, kart yüksekliği içeriğe göre kurulur ve dikeyde ortalanır.
  const kx = 70;
  const kw = G - 140;
  const ic = 60;
  const resimB = gorsel ? (k.sayilar.length ? 280 : 340) : 0;
  c.font = `84px ${MARKA}`;
  const baslikSatir = satirlaraBol(k.baslik, kw - 2 * ic, (t) => c.measureText(t).width, 2);
  c.font = `400 38px ${GOVDE}`;
  const altSatir = k.alt ? satirlaraBol(k.alt, kw - 2 * ic - 20, (t) => c.measureText(t).width, 3) : [];
  const kutuY = 170;
  const yukseklik =
    70 +
    40 +
    (resimB ? resimB + 30 : 20) +
    baslikSatir.length * 96 +
    (altSatir.length ? 20 + altSatir.length * 52 : 0) +
    (k.sayilar.length ? 50 + kutuY : 0) +
    70;
  const ustSinir = 230;
  const altSinir = Y - 220;
  const kh = Math.min(yukseklik, altSinir - ustSinir);
  const ky = ustSinir + Math.max(0, (altSinir - ustSinir - kh) / 2);
  c.save();
  c.shadowColor = "rgb(23 63 74 / 0.25)";
  c.shadowBlur = 40;
  c.shadowOffsetY = 18;
  c.fillStyle = "#ffffff";
  yuvarlakDikdortgen(c, kx, ky, kw, kh, 56);
  c.fill();
  c.restore();

  c.textAlign = "center";
  c.textBaseline = "middle";
  let y = ky + 70;
  c.fillStyle = "#D9507C";
  c.font = `700 34px ${GOVDE}`;
  c.fillText(k.etiket, G / 2, y);
  y += 40;
  if (gorsel) {
    c.drawImage(gorsel, (G - resimB) / 2, y, resimB, resimB);
    y += resimB + 30;
  } else y += 20;

  c.fillStyle = "#173F4A";
  c.font = `84px ${MARKA}`;
  for (const s of baslikSatir) {
    c.fillText(s, G / 2, y + 48);
    y += 96;
  }
  if (altSatir.length) {
    c.fillStyle = "#46636C";
    c.font = `400 38px ${GOVDE}`;
    y += 20;
    for (const s of altSatir) {
      c.fillText(s, G / 2, y + 26);
      y += 52;
    }
  }

  // Sayılar: metnin altında eşit kutular.
  if (k.sayilar.length) {
    y += 50;
    const n = k.sayilar.length;
    const ara = 24;
    const kutuG = (kw - 2 * ic - ara * (n - 1)) / n;
    k.sayilar.forEach(([deger, etiket], i) => {
      const x = kx + ic + i * (kutuG + ara);
      c.fillStyle = "#FFF3C4";
      yuvarlakDikdortgen(c, x, y, kutuG, kutuY, 32);
      c.fill();
      c.fillStyle = "#173F4A";
      c.font = `72px ${MARKA}`;
      c.fillText(deger, x + kutuG / 2, y + 66);
      c.fillStyle = "#46636C";
      c.font = `600 30px ${GOVDE}`;
      c.fillText(etiket, x + kutuG / 2, y + 130);
    });
  }

  // Alt: site adresi ve yöntem.
  c.fillStyle = "#173F4A";
  c.font = `64px ${MARKA}`;
  c.fillText(SITE_ADRESI, G / 2, Y - 130);
  c.fillStyle = "#173F4A";
  c.font = `500 32px ${GOVDE}`;
  c.fillText(tx("Çiçek Yöntemi ile ücretsiz dil öğren"), G / 2, Y - 70);

  return new Promise((coz, red) => cv.toBlob((b) => (b ? coz(b) : red(new Error(tx("kart çizilemedi")))), "image/png"));
}

/**
 * Kartı paylaşır: telefonda paylaş menüsü (görsel + metin); paylaşımı desteklemeyen tarayıcıda görsel indirilir.
 * Dönüş: kullanıcıya gösterilecek kısa durum ("" = bir şey söylemeye gerek yok).
 */
export async function kartPaylas(k: PaylasimKarti): Promise<string> {
  const blob = await kartCiz(k);
  const dosya = new File([blob], k.dosyaAdi, { type: "image/png" });
  const veri: ShareData = { files: [dosya], text: k.metin, title: "Pollangu" };
  if (typeof navigator.share === "function" && navigator.canShare?.(veri)) {
    try {
      await navigator.share(veri);
      return "";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "";
      // Paylaşım başarısızsa indirmeye düş.
    }
  }
  const adres = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = adres;
  a.download = k.dosyaAdi;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(adres), 10_000);
  return tx("Görsel indirildi. İstediğin yerde paylaşabilirsin.");
}

/** "Paylaş" düğmesi: kart istenince kurulur (kurulamazsa düğme görünmez). */
export function PaylasDugmesi({
  kart,
  className = "btn mint",
  etiket = tx("Paylaş"),
}: {
  kart: () => PaylasimKarti | null;
  className?: string;
  etiket?: string;
}) {
  const [durum, setDurum] = useState<"bos" | "hazirlaniyor" | string>("bos");
  return (
    <>
      <button
        type="button"
        className={className}
        disabled={durum === "hazirlaniyor"}
        data-testid="paylas"
        onClick={async () => {
          const k = kart();
          if (!k) return;
          setDurum("hazirlaniyor");
          try {
            setDurum((await kartPaylas(k)) || "bos");
          } catch {
            setDurum(tx("Görsel hazırlanamadı. Bir kez daha dene."));
          }
        }}
      >
        {durum === "hazirlaniyor" ? tx("Hazırlanıyor…") : `📤 ${etiket}`}
      </button>
      {durum !== "bos" && durum !== "hazirlaniyor" && (
        <p className="paylas-durum" role="status">
          {durum}
        </p>
      )}
    </>
  );
}

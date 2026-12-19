"use client";

import Image from "next/image";

/*
 * Kovan: "çiçeklerden bal yapılan yer". Bahçe'nin (konuşma yolu) yanında ayrı alan; ilk sürümde
 * yalnız Sınavlar peteği açık. Buradaki çalışma seviyeyi, sulama serisini, XP'yi ve "Açılan çiçek"
 * sayısını değiştirmez.
 */

/** Kovan ana ekranı: bal sarısı başlık, Vızı ve petekler. */
export function KovanEkrani({ onSinavlar }: { onSinavlar: () => void }) {
  return (
    <div className="sb-ekran kv-ekran" data-testid="kovan">
      <div className="kv-bant">
        <div>
          <h2>Kovan</h2>
          <p>Çiçeklerden bal yapılan yer</p>
        </div>
        <Image src="/img/kovan/vizi-hello.svg" alt="Vızı" width={96} height={96} unoptimized />
      </div>
      <p className="kv-vizi">Bahçende açan her çiçek, kovanda bir işe yarar. Hangi peteğe girelim?</p>
      <ul className="kv-petekler">
        <li>
          <button className="kv-petek" onClick={onSinavlar} data-testid="petek-sinavlar">
            <Image src="/img/kovan/petek-sinav.svg" alt="" width={132} height={138} unoptimized />
            <span>Sınavlar</span>
          </button>
        </li>
        <li>
          <div className="kv-petek kilitli" aria-disabled="true" data-testid="petek-atolye">
            <Image src="/img/kovan/petek-atolye-kilitli.svg" alt="" width={132} height={138} unoptimized />
            <span>Çiçek Atölyesi</span>
            <small>yakında</small>
          </div>
        </li>
      </ul>
      <p className="kv-not">
        Konuşma yolun Bahçe&apos;de. Kovan&apos;daki çalışma seviyeni, sulama serini ve açılan çiçek sayını değiştirmez.
      </p>
    </div>
  );
}

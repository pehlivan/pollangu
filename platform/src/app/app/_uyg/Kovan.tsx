"use client";

import Image from "next/image";
import type { Kayit } from "@/lib/uygulama/kayit";
import { ozellikAcik } from "@/lib/ayar/ozellikler";
import { DefterPetegi } from "./PetekDefteri";

/*
 * Kovan: "çiçeklerden bal yapılan yer". Bahçe'nin (konuşma yolu) yanında ayrı alan; ilk sürümde
 * Sınavlar ve Petek Defteri peteği açık. Buradaki çalışma seviyeyi, sulama serisini, XP'yi ve "Açılan çiçek"
 * sayısını değiştirmez.
 */

/** Kovan ana ekranı: bal sarısı başlık, Vızı ve petekler. */
export function KovanEkrani({
  kayit,
  onSinavlar,
  onDefter,
}: {
  kayit: Kayit;
  onSinavlar: () => void;
  onDefter: () => void;
}) {
  return (
    <div className="sb-ekran kv-ekran" data-testid="kovan">
      <div className="kv-bant">
        <div>
          <h2>Kovan</h2>
          <p>Çiçeklerden bal yapılan yer</p>
        </div>
        <span className="kv-yuva">
          <Image src="/img/kovan/vizi-hello.svg" alt="Vızı" width={92} height={92} unoptimized className="kv-uc" />
        </span>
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
          <DefterPetegi kayit={kayit} onAc={onDefter} />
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
/** Sınavlar ekranı: YDS açık; TOEFL ve IELTS kendi anahtarları açıksa (ve veri sağlamsa) açık, değilse "Yakında". */
export function SinavlarEkrani({
  onGeri,
  onYds,
  onToefl,
  onIelts,
}: {
  onGeri: () => void;
  onYds: () => void;
  /** Verilmezse (anahtar kapalı ya da veri bozuk) TOEFL satırı "Yakında" görünür. */
  onToefl?: () => void;
  /** Verilmezse (anahtar kapalı ya da veri bozuk) IELTS satırı "Yakında" görünür. */
  onIelts?: () => void;
}) {
  const toefl = onToefl && ozellikAcik("toeflBahcesi");
  const ielts = onIelts && ozellikAcik("ieltsBahcesi");
  return (
    <div className="sb-ekran kv-ekran" data-testid="sinavlar">
      <button className="gback" onClick={onGeri}>
        ‹ Kovan
      </button>
      <div className="kv-bant">
        <div>
          <h2>Sınavlar</h2>
          <p>Sınav kalıplarını Flower&apos;larla çalış</p>
        </div>
        <Image src="/img/kovan/vizi-exam.svg" alt="Vızı" width={96} height={96} unoptimized />
      </div>
      <ul className="sb-liste kv-sinavlar">
        <li>
          <button className="sb-satir" onClick={onYds} data-testid="sinav-yds">
            <span className="kv-sinav-ad">YDS Bahçesi</span>
            <span className="sb-satir-ic">
              <small>90 sınav Flower&apos;ı ve Soru Turları · B1 ve üstü için</small>
            </span>
            <b aria-hidden>›</b>
          </button>
        </li>
        <li>
          {ielts ? (
            <button className="sb-satir" onClick={onIelts} data-testid="sinav-ielts">
              <span className="kv-sinav-ad">{ozellikAcik("ieltsAcademic") ? "IELTS" : "IELTS General Training"}</span>
              <span className="sb-satir-ic">
                <small>
                  {ozellikAcik("ieltsAcademic")
                    ? "General Training · Academic · dört beceri · B1 ve üstü için"
                    : "10 Sahne · dört beceri · B1 ve üstü için"}
                </small>
              </span>
              <b aria-hidden>›</b>
            </button>
          ) : (
            <div className="sb-satir soluk" aria-disabled="true">
              <span className="kv-sinav-ad">IELTS</span>
              <small>Yakında</small>
            </div>
          )}
        </li>
        <li>
          {toefl ? (
            <button className="sb-satir" onClick={onToefl} data-testid="sinav-toefl">
              <span className="kv-sinav-ad">TOEFL Bahçesi</span>
              <span className="sb-satir-ic">
                <small>10 Parça · dört beceri · B1 ve üstü için</small>
              </span>
              <b aria-hidden>›</b>
            </button>
          ) : (
            <div className="sb-satir soluk" aria-disabled="true">
              <span className="kv-sinav-ad">TOEFL</span>
              <small>Yakında</small>
            </div>
          )}
        </li>
      </ul>
    </div>
  );
}

"use client";

import { TURKCE_HARFLER } from "@/lib/icerik/enTr";
import { tx } from "@/lib/arayuz/dil";
import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { fizikselHarf, type KlavyeDuzeni } from "@/lib/uygulama/ekranKlavyesi";

const TERCIH = "pl-ekran-klavyesi";

const dinleyiciler = new Set<() => void>();
const abone = (f: () => void) => {
  dinleyiciler.add(f);
  window.addEventListener("storage", f);
  return () => {
    dinleyiciler.delete(f);
    window.removeEventListener("storage", f);
  };
};
const okunan = () => {
  try {
    return localStorage.getItem(TERCIH) !== "0";
  } catch {
    return true;
  }
};

/** Ekran klavyesi açık mı? Varsayılan açık; kullanıcı kapatırsa tercih hatırlanır. */
export function useEkranKlavyesiTercihi(): [boolean, (acik: boolean) => void] {
  const acik = useSyncExternalStore(abone, okunan, () => true);
  const degistir = (a: boolean) => {
    try {
      localStorage.setItem(TERCIH, a ? "1" : "0");
    } catch {}
    dinleyiciler.forEach((f) => f());
  };
  return [acik, degistir];
}

/** Düğmeye basınca yazı kutusu odağı kaybetmesin (imleç yerinde kalsın, telefon klavyesi açılmasın). */
const odakKoru = (e: { preventDefault(): void }) => e.preventDefault();

/** Hareke gibi birleşen işaretler tuşta tek başına görünmez: noktalı daire üzerine yazılır. */
const tusYazisi = (h: string) => (/^\p{M}$/u.test(h) ? `◌${h}` : h);

/**
 * Arapça/Rusça yazma için ekran klavyesi. Harfler yazı kutusuna imlecin olduğu yere girer.
 * Açıkken bilgisayar klavyesindeki tuşlar da hedef alfabeyle yazar; basılan tuş ekranda yanar.
 */
export function EkranKlavyesi(p: { duzen: KlavyeDuzeni; dil: string; girdi: RefObject<HTMLInputElement | null> }) {
  const [isaretler, setIsaretler] = useState(false);
  const [yanan, setYanan] = useState<string | null>(null);
  const sonme = useRef(0);

  const yak = (h: string) => {
    setYanan(h);
    clearTimeout(sonme.current);
    sonme.current = window.setTimeout(() => setYanan(null), 180);
  };

  const yaz = (metin: string) => {
    const el = p.girdi.current;
    if (!el) return;
    const bas = el.selectionStart ?? el.value.length;
    const son = el.selectionEnd ?? bas;
    el.setRangeText(metin, bas, son, "end");
    el.dispatchEvent(new Event("input", { bubbles: true }));
    if (document.activeElement !== el) el.focus();
  };

  const sil = () => {
    const el = p.girdi.current;
    if (!el) return;
    const bas = el.selectionStart ?? el.value.length;
    const son = el.selectionEnd ?? bas;
    if (bas !== son) el.setRangeText("", bas, son, "end");
    else if (bas > 0) el.setRangeText("", bas - 1, bas, "end");
    el.dispatchEvent(new Event("input", { bubbles: true }));
    if (document.activeElement !== el) el.focus();
  };

  // Bilgisayar klavyesi: yalnız bu yazı kutusundayken, Latin tuşlar hedef harfe çevrilir.
  const tusDinle = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    tusDinle.current = (e) => {
      if (e.target !== p.girdi.current || e.isComposing) return;
      const h = fizikselHarf(p.duzen, e);
      if (h === undefined) return;
      e.preventDefault();
      yaz(h);
      yak(h);
    };
  });
  useEffect(() => {
    const f = (e: KeyboardEvent) => tusDinle.current(e);
    document.addEventListener("keydown", f);
    return () => {
      document.removeEventListener("keydown", f);
      clearTimeout(sonme.current);
    };
  }, []);

  const tus = (h: string, sinif = "") => (
    <button
      key={h}
      type="button"
      className={`ek-tus${sinif}${yanan === h ? " yanan" : ""}`}
      lang={p.dil}
      onPointerDown={odakKoru}
      onMouseDown={odakKoru}
      onClick={() => yaz(h)}
      aria-label={h}
    >
      {tusYazisi(h)}
    </button>
  );

  return (
    <div className="ek-klavye" data-testid="ekran-klavyesi">
      <div className="ek-harfler" dir={p.dil === "ar" ? "rtl" : "ltr"}>
        {p.duzen.satirlar.map((satir, i) => (
          <div key={i} className="ek-satir">
            {satir.map((h) => tus(h))}
          </div>
        ))}
        {isaretler && p.duzen.isaretler && (
          <div className="ek-satir">{p.duzen.isaretler.map((h) => tus(h, " isaret"))}</div>
        )}
      </div>
      <div className="ek-satir ek-alt">
        {p.duzen.isaretler && (
          <button
            type="button"
            className={`ek-tus ek-yan${isaretler ? " secili" : ""}`}
            aria-pressed={isaretler}
            onPointerDown={odakKoru}
            onMouseDown={odakKoru}
            onClick={() => setIsaretler(!isaretler)}
          >
            {tx("Harekeler")}
          </button>
        )}
        <button
          type="button"
          className="ek-tus ek-bosluk"
          onPointerDown={odakKoru}
          onMouseDown={odakKoru}
          onClick={() => yaz(" ")}
        >
          {tx("boşluk")}
        </button>
        <button
          type="button"
          className="ek-tus ek-yan"
          aria-label={tx("Sil")}
          onPointerDown={odakKoru}
          onMouseDown={odakKoru}
          onClick={sil}
        >
          ⌫
        </button>
      </div>
      <p className="ek-ipucu">
        {tx("Bilgisayar klavyenle de yazabilirsin: tuşlar")} {p.duzen.fizikselAd} {tx("düzene göre harf yazar.")}
      </p>
    </div>
  );
}

/**
 * Türkçe harf şeridi (İngilizce → Türkçe kursu): İngilizce klavyede olmayan ç ğ ı İ ö ş ü yazı kutusunun
 * altında. Telefon klavyesi açık kalır; harfler imlecin olduğu yere girer. Cevap kontrolü bu harfler
 * olmadan da doğru sayar, şerit doğru yazmak isteyene kolaylıktır.
 */
export function TurkceHarfSeridi({ girdi }: { girdi: RefObject<HTMLInputElement | null> }) {
  const yaz = (h: string) => {
    const el = girdi.current;
    if (!el) return;
    const bas = el.selectionStart ?? el.value.length;
    el.setRangeText(h, bas, el.selectionEnd ?? bas, "end");
    el.dispatchEvent(new Event("input", { bubbles: true }));
    if (document.activeElement !== el) el.focus();
  };
  return (
    <div className="tr-harfler" role="group" aria-label={tx("Türkçe harfler")}>
      {TURKCE_HARFLER.map((h) => (
        <button key={h} type="button" lang="tr" onMouseDown={(e) => e.preventDefault()} onClick={() => yaz(h)}>
          {h}
        </button>
      ))}
    </div>
  );
}

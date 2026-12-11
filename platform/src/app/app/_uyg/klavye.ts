"use client";

import { useEffect } from "react";

/** Klavye açıkken <html>'e eklenen sınıf: tasarim.css kompakt düzene geçer. */
export const KLAVYE_SINIFI = "klavye-acik";

/** Odaktan çıkınca düzen hemen geri dönmez: "Kontrol et"e dokunuş, düğme yer değiştirmeden yerine ulaşsın. */
const KAPANMA_GECIKMESI = 400;

const yaziKutusu = (el: EventTarget | null): el is HTMLInputElement | HTMLTextAreaElement =>
  (el instanceof HTMLInputElement && !["button", "checkbox", "radio", "submit", "range"].includes(el.type)) ||
  el instanceof HTMLTextAreaElement;

/**
 * Telefonda/tablette uygulama içindeki bir yazı kutusuna odaklanınca ekran klavyesi açılır ve
 * görünür alan yarıya iner. O sırada sabit üst bar, alt menü ve büyük çiçek gizlenir; hedef cümle,
 * geri bildirim ve yazı kutusu klavyenin üstünde birlikte görünür.
 */
export function useKlavyeDuzeni() {
  useEffect(() => {
    const dokunmatik = window.matchMedia("(pointer: coarse)");
    const kok = document.documentElement;
    const vv = window.visualViewport;
    let zaman = 0;
    let kutu: HTMLElement | null = null;

    const hizala = () => {
      if (!kutu || !kok.classList.contains(KLAVYE_SINIFI)) return;
      window.scrollTo(0, 0);
      const alt = kutu.closest(".wpanel")?.getBoundingClientRect().bottom ?? kutu.getBoundingClientRect().bottom;
      const gorunen = vv?.height ?? window.innerHeight;
      if (alt > gorunen) window.scrollBy(0, alt - gorunen + 8);
    };

    const ac = (e: FocusEvent) => {
      if (!dokunmatik.matches || !yaziKutusu(e.target) || !(e.target as HTMLElement).closest(".pl-uyg")) return;
      clearTimeout(zaman);
      kutu = e.target as HTMLElement;
      kok.classList.add(KLAVYE_SINIFI);
      requestAnimationFrame(hizala);
      zaman = window.setTimeout(hizala, 350);
    };
    const kapa = (e: FocusEvent) => {
      if (!yaziKutusu(e.target)) return;
      clearTimeout(zaman);
      zaman = window.setTimeout(() => {
        if (yaziKutusu(document.activeElement)) return;
        kutu = null;
        kok.classList.remove(KLAVYE_SINIFI);
      }, KAPANMA_GECIKMESI);
    };

    document.addEventListener("focusin", ac);
    document.addEventListener("focusout", kapa);
    vv?.addEventListener("resize", hizala);
    return () => {
      clearTimeout(zaman);
      document.removeEventListener("focusin", ac);
      document.removeEventListener("focusout", kapa);
      vv?.removeEventListener("resize", hizala);
      kok.classList.remove(KLAVYE_SINIFI);
    };
  }, []);
}

/** "Kontrol et" gibi düğmelere basınca yazı kutusu odağı kaybetmesin (klavye kapanıp açılmasın). */
export const odagiKoru = (e: { preventDefault(): void }) => e.preventDefault();

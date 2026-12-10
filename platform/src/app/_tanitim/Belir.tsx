"use client";

import { useEffect } from "react";

/** [data-belir] öğeleri görünür alana girince "gorundu" sınıfını alır (CSS ile yumuşak giriş). */
export function Belir() {
  useEffect(() => {
    const ogeler = document.querySelectorAll<HTMLElement>("[data-belir]");
    if (!("IntersectionObserver" in window)) {
      ogeler.forEach((o) => o.classList.add("gorundu"));
      return;
    }
    const io = new IntersectionObserver(
      (girdiler) =>
        girdiler.forEach((g) => {
          if (g.isIntersecting) {
            g.target.classList.add("gorundu");
            io.unobserve(g.target);
          }
        }),
      { rootMargin: "0px 0px -10% 0px" },
    );
    document.documentElement.classList.add("belir-hazir");
    ogeler.forEach((o) => io.observe(o));
    return () => io.disconnect();
  }, []);
  return null;
}

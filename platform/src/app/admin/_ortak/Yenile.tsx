"use client";

import { useTransition } from "react";
import { onbellekYenile } from "../eylemler";

/** Önbelleği boşaltıp Firebase'den yeniden okur. */
export function Yenile() {
  const [bekliyor, baslat] = useTransition();
  return (
    <button
      type="button"
      className="adm-dugme ikincil"
      style={{ padding: "3px 10px", fontSize: 12, marginLeft: 6 }}
      disabled={bekliyor}
      onClick={() => baslat(() => onbellekYenile())}
    >
      {bekliyor ? "Yenileniyor…" : "↻ Yenile"}
    </button>
  );
}

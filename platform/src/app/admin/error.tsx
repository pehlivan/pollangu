"use client";

/** Yönetici sayfalarında beklenmedik hata: ayrıntı gösterilmez, yeniden denenebilir. */
export default function AdminHatasi({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="adm-hata" style={{ maxWidth: 560 }}>
      <b>Bir şeyler ters gitti.</b> Veriler okunurken ya da kaydedilirken hata oldu.{" "}
      <button type="button" className="adm-dugme ikincil" onClick={reset} style={{ marginLeft: 8 }}>
        Yeniden dene
      </button>
    </div>
  );
}

"use client";

import { cardClass, displayTitleClass } from "@/lib/site-ui";

export default function ErrorSitio() {
  return (
    <div className={cardClass}>
      <h1 className={displayTitleClass}>Uy, no cargó</h1>
      <p className="mt-2 text-black/60">No pudimos traer los datos. Probá de nuevo en un momento.</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-4 min-h-11 rounded-lg bg-timba-navy px-4 font-semibold text-white transition hover:bg-timba-navy-light"
      >
        Reintentar
      </button>
    </div>
  );
}

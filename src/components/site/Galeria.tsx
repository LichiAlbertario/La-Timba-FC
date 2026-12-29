"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { useRef, useState } from "react";
import { cardClass } from "@/lib/site-ui";
import type { CamisetaEscudo } from "@/types/database";

/** Grilla de imagenes que se abren en grande al tocarlas. */
export function Galeria({ items }: { items: CamisetaEscudo[] }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [abierto, setAbierto] = useState<CamisetaEscudo | null>(null);
  const titulo = (item: CamisetaEscudo) =>
    item.descripcion || `${item.tipo === "camiseta" ? "Camiseta" : "Escudo"} ${item.temporada ?? ""}`.trim();

  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setAbierto(item);
              dialogo.current?.showModal();
            }}
            className={`${cardClass} cursor-zoom-in !p-3 text-left transition hover:border-timba-blue hover:shadow-md`}
          >
            <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-timba-navy/5">
              <Image
                src={item.imagen_url}
                alt={titulo(item)}
                fill
                sizes="(min-width: 1024px) 280px, 50vw"
                className={item.tipo === "escudo" ? "object-contain p-4" : "object-cover"}
              />
            </div>
            <p className="mt-3 px-1 font-display text-xl font-semibold text-timba-navy-dark">
              {item.temporada ?? "Sin año"}
            </p>
            {item.descripcion && <p className="px-1 text-sm text-black/50">{item.descripcion}</p>}
          </button>
        ))}
      </div>

      <dialog
        ref={dialogo}
        aria-label={abierto ? titulo(abierto) : undefined}
        onClick={() => dialogo.current?.close()}
        onClose={() => setAbierto(null)}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-timba-black/90 p-4 backdrop:bg-transparent"
      >
        {abierto && (
          <div className="flex h-full flex-col items-center gap-3 text-white">
            <button type="button" aria-label="Cerrar" className="self-end rounded-lg p-2 hover:bg-white/10">
              <X size={24} />
            </button>
            <div className="relative w-full flex-1">
              <Image src={abierto.imagen_url} alt={titulo(abierto)} fill sizes="100vw" className="object-contain" />
            </div>
            <p className="text-sm font-semibold">
              {[abierto.temporada, abierto.descripcion].filter(Boolean).join(" · ")}
            </p>
          </div>
        )}
      </dialog>
    </>
  );
}

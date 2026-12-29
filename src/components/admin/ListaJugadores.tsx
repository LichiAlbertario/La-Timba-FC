"use client";

import Image from "next/image";
import Link from "next/link";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { deleteJugador } from "@/app/admin/(dashboard)/jugadores/actions";
import { ConfirmSubmitButton } from "@/components/admin/ConfirmSubmitButton";
import { cardClass, dangerButtonClass, inputClass, linkButtonClass } from "@/lib/admin-ui";
import { nombreCompleto } from "@/lib/format";
import { POSICIONES } from "@/lib/posiciones";
import type { Jugador } from "@/types/database";

const porNombre = (a: Jugador, b: Jugador) => nombreCompleto(a).localeCompare(nombreCompleto(b), "es");

const ORDENES = {
  "numero-asc": {
    texto: "Número: menor a mayor",
    comparar: (a: Jugador, b: Jugador) => (a.numero ?? Infinity) - (b.numero ?? Infinity) || porNombre(a, b),
  },
  "numero-desc": {
    texto: "Número: mayor a menor",
    comparar: (a: Jugador, b: Jugador) => (b.numero ?? -1) - (a.numero ?? -1) || porNombre(a, b),
  },
  "nombre-asc": { texto: "Nombre: A a Z", comparar: porNombre },
  "nombre-desc": { texto: "Nombre: Z a A", comparar: (a: Jugador, b: Jugador) => porNombre(b, a) },
};

function normalizar(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function ListaJugadores({ jugadores }: { jugadores: Jugador[] }) {
  const [busqueda, setBusqueda] = useState("");
  const [posicion, setPosicion] = useState("");
  const [orden, setOrden] = useState<keyof typeof ORDENES>("numero-asc");

  const visibles = useMemo(() => {
    const palabras = normalizar(busqueda).split(/\s+/).filter(Boolean);
    return jugadores
      .filter((j) => {
        const texto = normalizar(`${j.nombre} ${j.apellido} ${j.apodo ?? ""}`);
        return palabras.every((p) => texto.includes(p)) && (!posicion || (j.posicion ?? "ninguna") === posicion);
      })
      .sort(ORDENES[orden].comparar);
  }, [jugadores, busqueda, posicion, orden]);

  // Se suman las posiciones escritas a mano que no estan en la lista fija (ej. "Director Técnico").
  const posiciones = Array.from(
    new Set<string>([...POSICIONES, ...jugadores.flatMap((j) => (j.posicion ? [j.posicion] : []))]),
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-black/40" />
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre, apellido o apodo"
          aria-label="Buscar jugador"
          className={`${inputClass} w-full pl-10`}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <select
          value={posicion}
          onChange={(e) => setPosicion(e.target.value)}
          aria-label="Filtrar por posición"
          className={`${inputClass} min-w-0`}
        >
          <option value="">Todas las posiciones</option>
          {posiciones.map((p) => (
            <option key={p}>{p}</option>
          ))}
          <option value="ninguna">Sin posición</option>
        </select>
        <select
          value={orden}
          onChange={(e) => setOrden(e.target.value as keyof typeof ORDENES)}
          aria-label="Ordenar"
          className={`${inputClass} min-w-0`}
        >
          {Object.entries(ORDENES).map(([clave, o]) => (
            <option key={clave} value={clave}>
              {o.texto}
            </option>
          ))}
        </select>
      </div>
      <p className="text-sm text-black/50">
        {visibles.length} {visibles.length === 1 ? "jugador" : "jugadores"}
      </p>

      {visibles.map((j) => (
        <div key={j.id} className={`${cardClass} flex items-center justify-between gap-3`}>
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-timba-navy/10">
              {j.foto_url && (
                <Image src={j.foto_url} alt={nombreCompleto(j)} fill sizes="48px" className="object-cover" />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-timba-navy-dark">
                {j.numero != null && <span className="text-black/40">#{j.numero} </span>}
                {nombreCompleto(j)}
                {!j.activo && (
                  <span className="ml-1 rounded-full bg-black/5 px-2 py-0.5 text-xs text-black/50">inactivo</span>
                )}
              </p>
              <p className="text-sm text-black/50">
                {[j.posicion ?? "Sin posición", j.apodo && `"${j.apodo}"`].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link href={`/admin/jugadores/${j.id}`} className={linkButtonClass}>
              Editar
            </Link>
            <form action={deleteJugador}>
              <input type="hidden" name="id" value={j.id} />
              <ConfirmSubmitButton
                confirmMessage={`¿Eliminar a ${nombreCompleto(j)}? También se borran sus goles/asistencias/tarjetas cargados.`}
                className={dangerButtonClass}
              >
                Eliminar
              </ConfirmSubmitButton>
            </form>
          </div>
        </div>
      ))}
      {visibles.length === 0 && <p className="text-sm text-black/50">No hay jugadores que coincidan.</p>}
    </div>
  );
}

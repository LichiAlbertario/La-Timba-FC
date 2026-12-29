import Link from "next/link";
import { Desplegable } from "@/components/admin/Desplegable";
import { buscarEscudoRival, getEscudosRivales, normalizarNombre } from "@/lib/escudos-rivales";
import { formatFechaCorta, nombreCompleto } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Jugador, Partido } from "@/types/database";

type PartidoConCarga = Partido & {
  eventos_partido: { tipo: string }[];
  formaciones: { id: string }[] | { id: string } | null;
};

/** Lista lo que falta cargar, con link directo a la pantalla donde se completa. */
export async function DatosFaltantes() {
  const supabase = await createClient();
  const [{ data: partidosData }, { data: jugadoresData }, { data: rivales }, escudos] = await Promise.all([
    supabase
      .from("partidos")
      .select("*, eventos_partido(tipo), formaciones(id)")
      .eq("estado", "jugado")
      .order("fecha", { ascending: false })
      .returns<PartidoConCarga[]>(),
    supabase.from("jugadores").select("*").order("nombre").returns<Jugador[]>(),
    supabase.from("rivales").select("id, nombre").order("nombre"),
    getEscudosRivales(),
  ]);
  const partidos = partidosData ?? [];
  const jugadores = jugadoresData ?? [];

  const partido = (p: Partido, detalle = "") => ({
    href: `/admin/partidos/${p.id}`,
    texto: `${formatFechaCorta(p.fecha)} vs ${p.rival}${detalle}`,
  });
  const golesDe = (p: PartidoConCarga) => p.eventos_partido.filter((e) => e.tipo === "gol").length;
  const vecesPorNumero = Map.groupBy(
    jugadores.filter((j) => j.activo && j.numero !== null),
    (j) => j.numero,
  );
  const rivalPorNombre = new Map((rivales ?? []).map((r) => [normalizarNombre(r.nombre), r.id]));

  const grupos = [
    {
      titulo: "Partidos con goleadores sin cargar",
      items: partidos
        .filter((p) => golesDe(p) < (p.goles_favor ?? 0))
        .map((p) => partido(p, ` · ${golesDe(p)} de ${p.goles_favor} goles`)),
    },
    {
      titulo: "Partidos sin figura",
      items: partidos.filter((p) => !p.eventos_partido.some((e) => e.tipo === "mvp")).map((p) => partido(p)),
    },
    {
      titulo: "Partidos sin formación",
      items: partidos
        .filter((p) => [p.formaciones ?? []].flat().length === 0)
        .map((p) => ({ ...partido(p), href: `/admin/partidos/${p.id}/formacion` })),
    },
    {
      titulo: "Jugadores activos sin foto",
      items: jugadores
        .filter((j) => j.activo && !j.foto_url)
        .map((j) => ({ href: `/admin/jugadores/${j.id}`, texto: nombreCompleto(j) })),
    },
    {
      titulo: "Jugadores activos sin número o con número repetido",
      items: jugadores
        .filter((j) => j.activo && (j.numero === null || vecesPorNumero.get(j.numero)!.length > 1))
        .map((j) => ({
          href: `/admin/jugadores/${j.id}`,
          texto: `${nombreCompleto(j)} · ${j.numero === null ? "sin número" : `#${j.numero}`}`,
        })),
    },
    {
      titulo: "Rivales sin escudo",
      items: Array.from(new Map(partidos.map((p) => [normalizarNombre(p.rival), p.rival])))
        .filter(([, nombre]) => !buscarEscudoRival(escudos, nombre))
        .sort((a, b) => a[1].localeCompare(b[1], "es"))
        .map(([clave, nombre]) => ({
          href: rivalPorNombre.has(clave) ? `/admin/rivales/${rivalPorNombre.get(clave)}` : "/admin/rivales",
          texto: nombre,
        })),
    },
  ].filter((g) => g.items.length > 0);

  if (grupos.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-semibold text-timba-navy-dark">Datos que faltan</h2>
      {grupos.map((g) => (
        <Desplegable key={g.titulo} titulo={`${g.titulo} (${g.items.length})`}>
          <ul className="flex max-h-80 flex-col divide-y divide-black/5 overflow-y-auto">
            {g.items.map((item) => (
              <li key={`${item.href}${item.texto}`}>
                <Link href={item.href} className="block py-2 text-sm text-timba-navy hover:underline">
                  {item.texto}
                </Link>
              </li>
            ))}
          </ul>
        </Desplegable>
      ))}
    </section>
  );
}

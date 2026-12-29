import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Rival } from "@/types/database";
import { createRival, deleteRival } from "./actions";
import { Aviso } from "@/components/admin/Aviso";
import { Desplegable } from "@/components/admin/Desplegable";
import { ConfirmSubmitButton } from "@/components/admin/ConfirmSubmitButton";
import { ImagenInput } from "@/components/admin/ImagenInput";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { buscarEscudoRival, getEscudosRivales } from "@/lib/escudos-rivales";
import {
  cardClass,
  dangerButtonClass,
  inputClass,
  labelClass,
  linkButtonClass,
} from "@/lib/admin-ui";

export default async function RivalesPage({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string }>;
}) {
  const { aviso } = await searchParams;
  const supabase = await createClient();
  const [{ data: rivales }, escudos] = await Promise.all([
    supabase.from("rivales").select("*").order("nombre", { ascending: true }),
    getEscudosRivales(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold text-timba-navy-dark">Equipos rivales</h1>
        <p className="mt-1 text-sm text-black/50">
          El escudo de un rival aparece automático si ya está en la tabla de posiciones sincronizada.
          Cargalo acá solo para rivales que no estén en esa liga (amistosos, copas) o si querés otro
          logo.
        </p>
      </div>

      <Aviso codigo={aviso} />

      <Desplegable titulo="+ Nuevo rival" abierto={aviso === "rival-error"}>
        <form action={createRival} encType="multipart/form-data" className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="nombre">
              Nombre (tiene que coincidir con el que usás en Partidos)
            </label>
            <input id="nombre" name="nombre" required className={inputClass} />
          </div>
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="escudo">Escudo</label>
            <ImagenInput id="escudo" name="escudo" />
          </div>
          <SubmitButton>Agregar rival</SubmitButton>
        </form>
      </Desplegable>

      <div className="flex flex-col gap-3">
        {(rivales as Rival[] | null)?.map((r) => {
          const escudo = buscarEscudoRival(escudos, r.nombre);
          return (
            <div key={r.id} className={`${cardClass} flex items-center justify-between gap-3`}>
              <div className="flex min-w-0 items-center gap-3">
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-timba-navy/10">
                  {escudo && <Image src={escudo} alt="" fill sizes="40px" className="object-cover" />}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-timba-navy-dark">{r.nombre}</p>
                  {!escudo && <p className="text-sm text-amber-700">Falta el escudo</p>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Link href={`/admin/rivales/${r.id}`} className={linkButtonClass}>
                  Editar
                </Link>
                <form action={deleteRival}>
                  <input type="hidden" name="id" value={r.id} />
                  <ConfirmSubmitButton confirmMessage={`¿Eliminar a ${r.nombre}?`} className={dangerButtonClass}>
                    Eliminar
                  </ConfirmSubmitButton>
                </form>
              </div>
            </div>
          );
        })}
        {rivales?.length === 0 && (
          <p className="text-sm text-black/50">Todavía no cargaste rivales a mano.</p>
        )}
      </div>
    </div>
  );
}

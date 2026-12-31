/** Carteles que muestra el admin despues de cada accion. Viajan en la URL como ?aviso=<codigo>. */
export const AVISOS = {
  "torneo-creado": { ok: true, texto: "Torneo creado con éxito." },
  "torneo-error": { ok: false, texto: "Error en la creación del torneo. Probá de nuevo." },
  "partido-creado": { ok: true, texto: "Partido creado con éxito. Ya podés completar sus datos acá." },
  "partido-error": { ok: false, texto: "Error en la creación del partido. Revisá la fecha y el rival." },
  "jugador-creado": { ok: true, texto: "Jugador agregado con éxito." },
  "jugador-error": { ok: false, texto: "Error al agregar el jugador. Nombre y apellido son obligatorios." },
  "rival-creado": { ok: true, texto: "Rival agregado con éxito." },
  "rival-error": { ok: false, texto: "Error al agregar el rival. Puede que ya exista uno con ese nombre." },
  "item-creado": { ok: true, texto: "Imagen agregada con éxito." },
  "item-error": { ok: false, texto: "Error al agregar la imagen." },
  "post-creado": { ok: true, texto: "Post agregado con éxito." },
  "post-error": { ok: false, texto: "Error al agregar el post. Pegá el link o el código de un post de Instagram." },
  "formacion-error": { ok: false, texto: "Error al guardar la formación." },
  "formacion-esquema": {
    ok: false,
    texto: "El esquema tiene que sumar 10 jugadores de campo en Fútbol 11 o 7 en Fútbol 8.",
  },
  "formacion-repetido": { ok: false, texto: "No se guardó: hay un jugador puesto en más de una posición." },
  "evento-error": { ok: false, texto: "Error al cargar los goles o tarjetas. Probá de nuevo." },
  "tabla-guardada": { ok: true, texto: "Tabla de posiciones guardada con éxito." },
  "tabla-error": { ok: false, texto: "Error al guardar la tabla: revisá que cada fila tenga equipo y números." },
  "cruce-guardado": { ok: true, texto: "Cruce guardado con éxito." },
  "cruce-error": {
    ok: false,
    texto:
      "No se guardó el cruce: poné al menos un equipo, los goles de los dos (o de ninguno), penales solo si empataron, y un lugar que exista en esa ronda.",
  },
  "premio-guardado": { ok: true, texto: "Premio guardado con éxito." },
  "premio-error": { ok: false, texto: "No se guardó el premio: escribí el nombre y elegí un jugador." },
  guardado: { ok: true, texto: "Cambios guardados con éxito." },
  "guardado-jugado": {
    ok: true,
    texto: "Cambios guardados con éxito. Como cargaste el resultado, el partido quedó como Jugado.",
  },
  "guardado-error": { ok: false, texto: "Error al guardar los cambios. Probá de nuevo." },
  "penales-error": {
    ok: false,
    texto: "No se guardó: para cargar penales el partido tiene que estar empatado y hay que completar los dos números.",
  },
  eliminado: { ok: true, texto: "Eliminado con éxito." },
  "eliminado-error": { ok: false, texto: "Error al eliminar. Probá de nuevo." },
} as const;

export type CodigoAviso = keyof typeof AVISOS;

export function conAviso(ruta: string, codigo: CodigoAviso): string {
  return `${ruta}?aviso=${codigo}`;
}

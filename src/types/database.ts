export type Condicion = "local" | "visitante";
export type EstadoPartido = "programado" | "jugado" | "suspendido";
export type TipoEvento = "gol" | "asistencia" | "amarilla" | "roja" | "mvp";
export type TipoCamisetaEscudo = "camiseta" | "escudo";

export interface Torneo {
  id: string;
  nombre: string;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  activo: boolean;
  /** Como termino La Timba ("Campeón", "2° puesto"). Si esta vacio se usa el puesto de la tabla. */
  resultado_final: string | null;
  created_at: string;
}

export interface Jugador {
  id: string;
  nombre: string;
  apellido: string;
  apodo: string | null;
  numero: number | null;
  posicion: string | null;
  foto_url: string | null;
  activo: boolean;
  created_at: string;
}

export interface Rival {
  id: string;
  nombre: string;
  escudo_url: string | null;
  created_at: string;
}

export interface Partido {
  id: string;
  torneo_id: string | null;
  fecha: string;
  hora: string | null;
  rival: string;
  condicion: Condicion;
  goles_favor: number | null;
  goles_contra: number | null;
  penales_favor: number | null;
  penales_contra: number | null;
  detalle: string | null;
  estado: EstadoPartido;
  created_at: string;
}

export interface EventoPartido {
  id: string;
  partido_id: string;
  jugador_id: string;
  tipo: TipoEvento;
  minuto: number | null;
  created_at: string;
}

export interface Formacion {
  id: string;
  partido_id: string;
  esquema: string;
  created_at: string;
}

export interface FormacionJugador {
  id: string;
  formacion_id: string;
  jugador_id: string;
  posicion_slot: string;
  titular: boolean;
}

export interface CamisetaEscudo {
  id: string;
  tipo: TipoCamisetaEscudo;
  temporada: string | null;
  imagen_url: string;
  descripcion: string | null;
  orden: number;
  created_at: string;
}

export interface TablaPosicionFila {
  id: string;
  torneo_id: string | null;
  zona_nombre: string | null;
  equipo_nombre: string;
  escudo_url: string | null;
  pj: number;
  pg: number;
  pe: number;
  pp: number;
  gf: number;
  gc: number;
  dg: number;
  puntos: number;
  actualizado_en: string;
}

export type RondaLlave = "octavos" | "cuartos" | "semifinal" | "final";

/** Un cruce de eliminacion directa. `lugar` es su posicion en la ronda, de arriba a abajo. */
export interface Llave {
  id: string;
  torneo_id: string;
  ronda: RondaLlave;
  lugar: number;
  equipo_a: string | null;
  equipo_b: string | null;
  goles_a: number | null;
  goles_b: number | null;
  penales_a: number | null;
  penales_b: number | null;
  /** Quien paso, para cuando no se sabe el resultado. Si hay goles que definen, mandan los goles. */
  ganador: "a" | "b" | null;
  created_at: string;
}

/** Premio individual que el plantel le dio a un jugador en un torneo ("Mejor arquero"). */
export interface Premio {
  id: string;
  torneo_id: string;
  premio: string;
  jugador: Pick<Jugador, "id" | "nombre" | "apellido">;
}

export interface InstagramPost {
  id: string;
  embed_code: string;
  fecha: string | null;
  descripcion: string | null;
  created_at: string;
}

/** Fila agregada usada en la pagina de Estadisticas. */
export interface EstadisticaJugador {
  jugador_id: string;
  nombre: string;
  apellido: string;
  apodo: string | null;
  numero: number | null;
  foto_url: string | null;
  goles: number;
  asistencias: number;
  amarillas: number;
  rojas: number;
  jugadorDelPartido: number;
  partidosJugados: number;
  promedioGoles: number;
}

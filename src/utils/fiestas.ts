// -----------------------------------------------------------------------
// Reglas de las fiestas: qué se ve, cómo se filtra y cómo se escribe.
// Archivo SIN dependencias de React ni Supabase: lo usan la app y la web,
// y se prueba con `npm test` (ver tests/fiestas.test.ts).
// -----------------------------------------------------------------------

export interface Evento {
  id: string | number;
  creador_id?: string | null;
  titulo: string;
  lugar: string;
  direccion?: string | null;
  latitud: number;
  longitud: number;
  fecha_hora: string;
  hora_fin?: string | null;
  tiene_cover: boolean;
  precio_preventa?: string | null;
  es_byob: boolean;
  solo_mayores: boolean;
  emoji?: string;
  descripcion?: string;
  tipo_fiesta?: string;
  info_cover?: string;
  link_logo?: string;
  colores?: string[] | null;
  dinamicas?: string[] | null;
  generos?: string[] | null;
  vestimenta?: string | null;
}

export interface VenueGroup {
  key: string;
  lugar: string;
  latitud: number;
  longitud: number;
  eventos: Evento[];
}

export type FiltroTipo = 'todos' | 'Antro' | 'Callejoneada' | 'Norteño';
export type FiltroTiempo = 'hoy' | 'semana' | 'mes' | 'todos';

export interface Filtros {
  texto: string;
  tiempo: FiltroTiempo;
  tipo: FiltroTipo;
  soloByob: boolean;
  soloConCover: boolean;
  /** Solo la web lo usa por ahora */
  soloEntradaLibre?: boolean;
}

export const TIPOS: FiltroTipo[] = ['todos', 'Antro', 'Callejoneada', 'Norteño'];

export const FILTROS_TIEMPO: { key: FiltroTiempo; label: string }[] = [
  { key: 'hoy', label: 'Hoy' },
  { key: 'semana', label: 'Esta semana' },
  { key: 'mes', label: 'Este mes' },
  { key: 'todos', label: 'Todas' },
];

export const CENTRO_ZACATECAS = { latitud: 22.7709, longitud: -102.5832 };

/** Una fiesta sigue en el mapa hasta 5 horas después de empezar. */
export const HORAS_VISIBLE_DESPUES = 5;

/** La "noche" termina a las 6 AM: a la 1 AM del sábado, la fiesta del viernes sigue siendo "hoy". */
const HORA_CAMBIO_DE_DIA = 6;

export function diaDeFiesta(fecha: Date): Date {
  const d = new Date(fecha);
  if (d.getHours() < HORA_CAMBIO_DE_DIA) d.setDate(d.getDate() - 1);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Coordenadas usables, o null (una coordenada inválida truena el mapa de Android). */
export function coordenadasDe(ev: Pick<Evento, 'latitud' | 'longitud'>) {
  if (ev.latitud == null || ev.longitud == null) return null;
  const latitud = Number(ev.latitud);
  const longitud = Number(ev.longitud);
  if (!Number.isFinite(latitud) || !Number.isFinite(longitud)) return null;
  if (latitud === 0 && longitud === 0) return null;
  if (Math.abs(latitud) > 90 || Math.abs(longitud) > 180) return null;
  return { latitud, longitud };
}

const sinAcentos = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export function filtrarEventos(eventos: Evento[], f: Filtros, ahora = new Date()): Evento[] {
  const q = sinAcentos(f.texto.trim());
  const hoy = diaDeFiesta(ahora);
  const domingo = new Date(hoy);
  domingo.setDate(hoy.getDate() + ((7 - hoy.getDay()) % 7));

  return eventos.filter((ev) => {
    if (q) {
      const campos = [ev.titulo, ev.lugar, ev.tipo_fiesta, ...(ev.generos ?? [])];
      if (!campos.some((c) => c && sinAcentos(c).includes(q))) return false;
    }
    if (f.tiempo !== 'todos') {
      const dia = diaDeFiesta(new Date(ev.fecha_hora));
      if (f.tiempo === 'hoy' && dia.getTime() !== hoy.getTime()) return false;
      if (f.tiempo === 'semana' && dia > domingo) return false;
      if (
        f.tiempo === 'mes' &&
        (dia.getMonth() !== hoy.getMonth() || dia.getFullYear() !== hoy.getFullYear())
      ) {
        return false;
      }
    }
    if (f.tipo !== 'todos' && ev.tipo_fiesta !== f.tipo) return false;
    if (f.soloByob && !ev.es_byob) return false;
    if (f.soloConCover && !ev.tiene_cover) return false;
    if (f.soloEntradaLibre && !esEntradaLibre(ev)) return false;
    return true;
  });
}

export const ordenarPorFecha = (eventos: Evento[]) =>
  [...eventos].sort((a, b) => new Date(a.fecha_hora).getTime() - new Date(b.fecha_hora).getTime());

/** Junta las fiestas del mismo lugar (mismo nombre, o a menos de ~35 m) en un solo pin. */
export function agruparEventosPorLugar(eventos: Evento[]): VenueGroup[] {
  const grupos: VenueGroup[] = [];

  for (const ev of ordenarPorFecha(eventos)) {
    const coords = coordenadasDe(ev);
    if (!coords) continue;
    const nombre = (ev.lugar || '').trim().toLowerCase();

    const existente = grupos.find(
      (g) =>
        (nombre && g.lugar.trim().toLowerCase() === nombre) ||
        (Math.abs(g.latitud - coords.latitud) < 0.00035 &&
          Math.abs(g.longitud - coords.longitud) < 0.00035)
    );

    if (existente) existente.eventos.push(ev);
    else grupos.push({ key: `${ev.id}_${nombre}`, lugar: ev.lugar || 'Ubicación', ...coords, eventos: [ev] });
  }
  return grupos;
}

export interface EtapaCover {
  precio: string;
  fechas: string;
}

/** info_cover guarda "150", "Sin Cover" o un JSON con etapas. Devuelve las etapas válidas o null. */
export function parsearEtapasCover(info?: string | null): EtapaCover[] | null {
  if (!info || !info.startsWith('[')) return null;
  try {
    const arr = JSON.parse(info);
    if (!Array.isArray(arr)) return null;
    const validas = arr.filter((e) => e && String(e.precio ?? '').trim());
    return validas.length ? validas : null;
  } catch {
    return null;
  }
}

type Precio = Pick<Evento, 'tiene_cover' | 'info_cover' | 'precio_preventa'>;

export const esEntradaLibre = (ev: Precio) =>
  !ev.tiene_cover || !ev.info_cover || ev.info_cover === 'Sin Cover';

/** Lo mínimo para una tarjeta: "Entrada libre", "$150" o "Desde $100". */
export function precioCorto(ev: Precio): string {
  if (esEntradaLibre(ev)) return 'Entrada libre';
  const etapas = parsearEtapasCover(ev.info_cover);
  if (etapas) {
    const precios = etapas.map((e) => Number(e.precio)).filter(Number.isFinite);
    if (!precios.length) return 'Con cover';
    return precios.length > 1 ? `Desde $${Math.min(...precios)}` : `$${precios[0]}`;
  }
  if (ev.info_cover!.startsWith('[')) return 'Con cover';
  return ev.precio_preventa ? `Desde $${ev.precio_preventa}` : `$${ev.info_cover}`;
}

export function textoCover(
  ev: Pick<Evento, 'tiene_cover' | 'info_cover' | 'precio_preventa'>
): string {
  if (!ev.tiene_cover || !ev.info_cover || ev.info_cover === 'Sin Cover') return 'No Cover';
  if (ev.info_cover.startsWith('[')) return 'Cover por etapas';
  if (ev.precio_preventa) return `Preventa $${ev.precio_preventa} · Gral $${ev.info_cover}`;
  return `Cover $${ev.info_cover}`;
}

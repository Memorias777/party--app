// -----------------------------------------------------------------------
// Mapa de la web: MapLibre + OpenFreeMap. Libre y SIN API key. MapLibre va
// incluido en public/vendor, así que no depende de ningún CDN.
// -----------------------------------------------------------------------
const VERSION = '5.24.2';
const BASE = process.env.EXPO_BASE_URL ?? '';
const VENDOR = `${BASE}/vendor/maplibre-${VERSION}`;

export const CENTRO: [number, number] = [-102.5735, 22.7738];

let carga: Promise<any> | null = null;

export function cargarMapLibre(): Promise<any> {
  const w = window as any;
  if (w.maplibregl) return Promise.resolve(w.maplibregl);
  carga ??= new Promise((resolve, reject) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = `${VENDOR}/maplibre-gl.css`;
    // Al principio del head, para que web.css pueda ajustar sus estilos
    document.head.prepend(css);

    const script = document.createElement('script');
    script.src = `${VENDOR}/maplibre-gl.js`;
    script.onload = () => resolve(w.maplibregl);
    script.onerror = () => {
      carga = null; // permite reintentar
      reject(new Error('No se pudo cargar MapLibre'));
    };
    document.head.appendChild(script);
  });
  return carga;
}

const clase = (...clases: string[]) => ['match', ['get', 'class'], clases, true, false];
const ancho = (z12: number, z15: number, z18: number) => [
  'interpolate', ['exponential', 1.5], ['zoom'], 12, z12, 15, z15, 18, z18,
];
const nombre = ['coalesce', ['get', 'name:es'], ['get', 'name']];
const NORMAL = ['Noto Sans Regular'];
const NEGRITA = ['Noto Sans Bold'];

const PRINCIPALES = clase('motorway', 'trunk', 'primary');
const MEDIANAS = clase('secondary', 'tertiary');
const CALLES = clase('minor', 'service');

/** Mapa oscuro y callado a propósito: el color lo ponen las fiestas. */
function estiloMapa() {
  const linea = (id: string, filter: any, color: string, width: any) => ({
    id,
    type: 'line',
    source: 'calles',
    'source-layer': 'transportation',
    filter,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': color, 'line-width': width },
  });
  const relleno = (id: string, capa: string, color: string) => ({
    id,
    type: 'fill',
    source: 'calles',
    'source-layer': capa,
    paint: { 'fill-color': color },
  });
  const letras = (color: string) => ({
    'text-color': color,
    'text-halo-color': '#13131C',
    'text-halo-width': 1.5,
  });

  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: { calles: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
    layers: [
      { id: 'fondo', type: 'background', paint: { 'background-color': '#13131C' } },
      relleno('parques', 'park', '#14201F'),
      relleno('agua', 'water', '#16263F'),
      { ...relleno('edificios', 'building', '#1B1B27'), minzoom: 14.5 },
      linea('andadores', clase('path', 'pedestrian'), '#262635', ancho(0.2, 1, 4)),
      linea('calles-chicas', CALLES, '#2A2A3A', ancho(0.4, 2.4, 14)),
      linea('calles-medianas', MEDIANAS, '#3A3A52', ancho(0.9, 3.4, 18)),
      linea('calles-grandes', PRINCIPALES, '#4D4B70', ancho(1.4, 4.4, 22)),
      {
        id: 'nombres-calles',
        type: 'symbol',
        source: 'calles',
        'source-layer': 'transportation_name',
        minzoom: 14.5,
        layout: { 'symbol-placement': 'line', 'text-field': nombre, 'text-font': NORMAL, 'text-size': 11.5 },
        paint: letras('#9C9CB4'),
      },
      {
        id: 'barrios',
        type: 'symbol',
        source: 'calles',
        'source-layer': 'place',
        filter: clase('city', 'town', 'village', 'suburb', 'quarter', 'neighbourhood'),
        layout: {
          'text-field': nombre,
          'text-font': NEGRITA,
          'text-size': ['match', ['get', 'class'], 'city', 16, 'town', 14, 12],
          'text-max-width': 8,
        },
        paint: letras('#C9C9DA'),
      },
    ],
  };
}

export const sinAnimaciones = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export async function crearMapa(
  contenedor: HTMLElement,
  opciones: { centro?: [number, number]; zoom?: number; cooperativo?: boolean } = {}
) {
  const maplibregl = await cargarMapLibre();
  const { centro = CENTRO, zoom = 14, cooperativo = false } = opciones;
  const mapa = new maplibregl.Map({
    container: contenedor,
    style: estiloMapa(),
    center: centro,
    zoom,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    minZoom: 9,
    maxZoom: 18.5,
    attributionControl: { compact: true },
    cooperativeGestures: cooperativo,
    locale: {
      'NavigationControl.ZoomIn': 'Acercar',
      'NavigationControl.ZoomOut': 'Alejar',
      'CooperativeGesturesHandler.WindowsHelpText': 'Usa Ctrl + scroll para acercar el mapa',
      'CooperativeGesturesHandler.MacHelpText': 'Usa ⌘ + scroll para acercar el mapa',
      'CooperativeGesturesHandler.MobileHelpText': 'Usa dos dedos para mover el mapa',
    },
  });
  mapa.touchZoomRotate.disableRotation();
  return { mapa, maplibregl };
}

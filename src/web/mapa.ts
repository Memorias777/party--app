// -----------------------------------------------------------------------
// Mapa de la web: MapLibre + OpenFreeMap (calles) + Terrain Tiles de AWS
// (relieve). Todo libre y SIN API key. MapLibre va incluido en public/vendor,
// así que no depende de ningún CDN.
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

/** Zacatecas de noche: cerros morados, calles con luz de farol y cantera rosa. */
function estiloNoche(relieve: boolean) {
  const linea = (id: string, filter: any, color: string, width: any, extra: object = {}) => ({
    id,
    type: 'line',
    source: 'calles',
    'source-layer': 'transportation',
    filter,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': color, 'line-width': width, ...extra },
  });

  const dem = {
    type: 'raster-dem',
    tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
    // Formato terrarium, pero midiendo la altura desde la ciudad (2,350 m) y no desde
    // el mar. Si no, con internet lento la cámara vuela a nivel 0 y queda bajo tierra.
    encoding: 'custom',
    redFactor: 256,
    greenFactor: 1,
    blueFactor: 1 / 256,
    baseShift: 32768 + 2350,
    tileSize: 256,
    maxzoom: 14,
    attribution: 'Relieve: Tilezen, INEGI, USGS',
  };

  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      calles: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
      // MapLibre recomienda fuentes separadas para sombra y terreno
      ...(relieve ? { sombra: dem, terreno: dem } : {}),
    },
    ...(relieve ? { terrain: { source: 'terreno', exaggeration: 1.35 } } : {}),
    sky: {
      'sky-color': '#170E1C',
      'horizon-color': '#5B2A4C',
      'fog-color': '#2A1830',
      'sky-horizon-blend': 0.7,
      'horizon-fog-blend': 0.7,
      'fog-ground-blend': 0.75,
    },
    light: { anchor: 'viewport', color: '#FFD9B0', intensity: 0.35, position: [1.2, 210, 35] },
    layers: [
      { id: 'fondo', type: 'background', paint: { 'background-color': '#21142A' } },
      {
        id: 'verde',
        type: 'fill',
        source: 'calles',
        'source-layer': 'landcover',
        paint: { 'fill-color': '#1E1A30', 'fill-opacity': 0.7 },
      },
      {
        id: 'parques',
        type: 'fill',
        source: 'calles',
        'source-layer': 'park',
        paint: { 'fill-color': '#1F2435', 'fill-opacity': 0.7 },
      },
      ...(relieve
        ? [
            {
              id: 'cerros',
              type: 'hillshade',
              source: 'sombra',
              paint: {
                'hillshade-exaggeration': 0.55,
                'hillshade-shadow-color': '#0E0712',
                'hillshade-highlight-color': '#6B3A5E',
                'hillshade-accent-color': '#2A1830',
              },
            },
          ]
        : []),
      {
        id: 'agua',
        type: 'fill',
        source: 'calles',
        'source-layer': 'water',
        paint: { 'fill-color': '#1B2C4A' },
      },
      // Resplandor de los faroles, debajo de las calles
      linea('resplandor', ['any', PRINCIPALES, MEDIANAS], '#FF9A3D', ancho(5, 16, 44), {
        'line-blur': ancho(5, 14, 36),
        'line-opacity': 0.3,
      }),
      linea('andadores', clase('path', 'pedestrian'), '#8A5A66', ancho(0.2, 1, 4), {
        'line-opacity': 0.7,
      }),
      linea('calles-chicas', CALLES, '#7D5057', ancho(0.4, 2, 12)),
      linea('calles-medianas', MEDIANAS, '#D98B4A', ancho(0.9, 3.2, 18)),
      linea('calles-grandes', PRINCIPALES, '#FFB85C', ancho(1.4, 4.4, 22)),
      {
        id: 'edificios',
        type: 'fill-extrusion',
        source: 'calles',
        'source-layer': 'building',
        minzoom: 14,
        paint: {
          'fill-extrusion-color': [
            'interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 5],
            3, '#5C3A4E', 12, '#96606A', 30, '#D08F88',
          ],
          'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 5],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
          'fill-extrusion-opacity': 0.88,
        },
      },
      {
        id: 'nombres-calles',
        type: 'symbol',
        source: 'calles',
        'source-layer': 'transportation_name',
        minzoom: 14.5,
        layout: {
          'symbol-placement': 'line',
          'text-field': nombre,
          'text-font': NORMAL,
          'text-size': 11.5,
        },
        paint: { 'text-color': '#E9CDBB', 'text-halo-color': '#21142A', 'text-halo-width': 1.4 },
      },
      {
        id: 'cimas',
        type: 'symbol',
        source: 'calles',
        'source-layer': 'mountain_peak',
        minzoom: 11,
        layout: { 'text-field': ['concat', '▲ ', nombre], 'text-font': NEGRITA, 'text-size': 12.5 },
        paint: { 'text-color': '#F0A99C', 'text-halo-color': '#170E1C', 'text-halo-width': 1.6 },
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
          'text-size': ['match', ['get', 'class'], 'city', 19, 'town', 15, 12],
          'text-max-width': 8,
        },
        paint: { 'text-color': '#FFF1E0', 'text-halo-color': '#170E1C', 'text-halo-width': 1.6 },
      },
    ],
  };
}

export const sinAnimaciones = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export async function crearMapa(
  contenedor: HTMLElement,
  opciones: { relieve?: boolean; centro?: [number, number]; zoom?: number; cooperativo?: boolean } = {}
) {
  const maplibregl = await cargarMapLibre();
  const { relieve = false, centro = CENTRO, zoom = 14, cooperativo = false } = opciones;
  const mapa = new maplibregl.Map({
    container: contenedor,
    style: estiloNoche(relieve),
    center: centro,
    zoom,
    pitch: relieve ? 58 : 0,
    bearing: relieve ? -28 : 0,
    maxPitch: 72,
    minZoom: 9,
    maxZoom: 18.5,
    attributionControl: { compact: true },
    cooperativeGestures: cooperativo,
    locale: {
      'NavigationControl.ZoomIn': 'Acercar',
      'NavigationControl.ZoomOut': 'Alejar',
      'NavigationControl.ResetBearing': 'Girar al norte',
      'CooperativeGesturesHandler.WindowsHelpText': 'Usa Ctrl + scroll para acercar el mapa',
      'CooperativeGesturesHandler.MacHelpText': 'Usa ⌘ + scroll para acercar el mapa',
      'CooperativeGesturesHandler.MobileHelpText': 'Usa dos dedos para mover el mapa',
    },
  });
  return { mapa, maplibregl };
}

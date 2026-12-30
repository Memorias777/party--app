import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { crearMapa, sinAnimaciones } from './mapa';

export interface Pin {
  key: string;
  lat: number;
  lng: number;
  color: string;
  etiqueta: string;
  emoji: string;
  logo?: string | null;
  cantidad?: number;
}

interface Props {
  pines: Pin[];
  seleccion?: string | null;
  onPin?: (key: string) => void;
  onFondo?: () => void;
  /** Pin que se agranda sin mover el mapa */
  resaltado?: string | null;
  /** Con centro: recuadro fijo. Sin centro: mapa completo que encuadra todos los pines */
  centro?: [number, number];
  zoom?: number;
}

function Chinche({ pin, activo }: { pin: Pin; activo: boolean }) {
  return (
    <span className={`chinche${activo ? ' chinche-activa' : ''}`} style={{ ['--neon' as any]: pin.color }}>
      <span className="chinche-cabeza">{pin.logo ? <img src={pin.logo} alt="" /> : pin.emoji}</span>
      {(pin.cantidad ?? 1) > 1 && <b>{pin.cantidad}</b>}
    </span>
  );
}

export default function Mapa({ pines, seleccion, resaltado, onPin, onFondo, centro, zoom }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const [ctx, setCtx] = useState<{ mapa: any; maplibregl: any } | null>(null);
  const [fallo, setFallo] = useState(false);
  const [nodos, setNodos] = useState<Record<string, HTMLElement>>({});

  const eventos = useRef({ onPin, onFondo });
  useEffect(() => {
    eventos.current = { onPin, onFondo };
  });

  const inicial = useRef({ centro, zoom });
  useEffect(() => {
    let vivo = true;
    let mapa: any;
    const op = inicial.current;
    crearMapa(caja.current!, { ...op, cooperativo: !!op.centro })
      .then((r) => {
        if (!vivo) return r.mapa.remove();
        mapa = r.mapa;
        mapa.addControl(new r.maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
        mapa.on('click', () => eventos.current.onFondo?.());
        // En pantallas chicas los créditos arrancan plegados en el botón (i)
        if (caja.current!.clientWidth < 640) {
          mapa.once('load', () =>
            caja.current?.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show')
          );
        }
        setCtx(r);
      })
      .catch((err) => {
        // Sin WebGL o sin red: la lista de fiestas sigue funcionando
        console.warn('Mapa no disponible:', err);
        if (vivo) setFallo(true);
      });
    return () => {
      vivo = false;
      mapa?.remove();
    };
  }, []);

  // Marcadores: se rehacen solo si cambian los lugares
  const firma = pines.map((p) => `${p.key}:${p.lat}:${p.lng}`).join('|');
  const pinesRef = useRef(pines);
  useEffect(() => {
    pinesRef.current = pines;
  });
  useEffect(() => {
    if (!ctx) return;
    const nuevos: Record<string, HTMLElement> = {};
    const marcadores = pinesRef.current.map((p) => {
      const el = document.createElement(eventos.current.onPin ? 'button' : 'div');
      el.className = 'chinche-ancla';
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        eventos.current.onPin?.(p.key);
      });
      nuevos[p.key] = el;
      const m = new ctx.maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([p.lng, p.lat])
        .addTo(ctx.mapa);
      // MapLibre pone su propia etiqueta en inglés al agregarlo
      el.setAttribute('aria-label', p.etiqueta);
      return m;
    });
    setNodos(nuevos);
    if (!inicial.current.centro && pinesRef.current.length) {
      const limites = new ctx.maplibregl.LngLatBounds();
      pinesRef.current.forEach((p) => limites.extend([p.lng, p.lat]));
      ctx.mapa.fitBounds(limites, { padding: 90, maxZoom: 14.5, animate: false });
    }
    return () => marcadores.forEach((m) => m.remove());
  }, [ctx, firma]);

  useEffect(() => {
    const p = seleccion && pinesRef.current.find((x) => x.key === seleccion);
    if (!ctx || !p) return;
    const vista = { center: [p.lng, p.lat], zoom: 15.5 };
    if (sinAnimaciones()) ctx.mapa.jumpTo(vista);
    else ctx.mapa.easeTo({ ...vista, duration: 600 });
  }, [ctx, seleccion]);

  return (
    <div className="mapa">
      <div ref={caja} className="mapa-lienzo" />
      {fallo && <p className="mapa-fallo">El mapa no pudo abrir en este navegador.</p>}
      {pines.map((p) =>
        nodos[p.key] ? createPortal(<Chinche pin={p} activo={p.key === seleccion || p.key === resaltado} />, nodos[p.key], p.key) : null
      )}
    </div>
  );
}

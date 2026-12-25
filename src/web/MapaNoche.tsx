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
  /** Mapa completo con cerros en 3D, o recuadro plano y ligero */
  relieve?: boolean;
  centro?: [number, number];
  zoom?: number;
}

/** Cada fiesta es un farol encendido sobre la ciudad. */
function Farol({ pin, activo }: { pin: Pin; activo: boolean }) {
  return (
    <span className={`farol${activo ? ' farol-activo' : ''}`} style={{ ['--luz' as any]: pin.color }}>
      <span className="farol-charco" />
      <span className="farol-poste" />
      <span className="farol-cabeza">
        {pin.logo ? <img src={pin.logo} alt="" /> : pin.emoji}
        {(pin.cantidad ?? 1) > 1 && <b>{pin.cantidad}</b>}
      </span>
    </span>
  );
}

export default function MapaNoche({ pines, seleccion, onPin, onFondo, relieve = false, centro, zoom }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const [ctx, setCtx] = useState<{ mapa: any; maplibregl: any } | null>(null);
  const [fallo, setFallo] = useState(false);
  const [nodos, setNodos] = useState<Record<string, HTMLElement>>({});

  const eventos = useRef({ onPin, onFondo });
  useEffect(() => {
    eventos.current = { onPin, onFondo };
  });

  const inicial = useRef({ relieve, centro, zoom });
  useEffect(() => {
    let vivo = true;
    let mapa: any;
    const op = inicial.current;
    crearMapa(caja.current!, { ...op, cooperativo: !op.relieve })
      .then((r) => {
        if (!vivo) return r.mapa.remove();
        mapa = r.mapa;
        mapa.addControl(new r.maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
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
      el.className = 'farol-ancla';
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        eventos.current.onPin?.(p.key);
      });
      nuevos[p.key] = el;
      const m = new ctx.maplibregl.Marker({ element: el, anchor: 'bottom', opacityWhenCovered: '0.55' })
        .setLngLat([p.lng, p.lat])
        .addTo(ctx.mapa);
      // MapLibre pone su propia etiqueta en inglés al agregarlo
      el.setAttribute('aria-label', p.etiqueta);
      return m;
    });
    setNodos(nuevos);
    return () => marcadores.forEach((m) => m.remove());
  }, [ctx, firma]);

  useEffect(() => {
    const p = seleccion && pinesRef.current.find((x) => x.key === seleccion);
    if (!ctx || !p) return;
    const vista = { center: [p.lng, p.lat], zoom: 16.4, pitch: 62 };
    if (sinAnimaciones()) ctx.mapa.jumpTo(vista);
    else ctx.mapa.flyTo({ ...vista, bearing: ctx.mapa.getBearing() + 35, duration: 2200 });
  }, [ctx, seleccion]);

  return (
    <div className="mapa">
      <div ref={caja} className="mapa-lienzo" />
      {fallo && <p className="mapa-fallo">El mapa no pudo abrir en este navegador.</p>}
      {pines.map((p) =>
        nodos[p.key] ? createPortal(<Farol pin={p} activo={p.key === seleccion} />, nodos[p.key], p.key) : null
      )}
    </div>
  );
}

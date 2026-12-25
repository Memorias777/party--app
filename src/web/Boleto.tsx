import { Link } from 'expo-router';
import { paletaParaFiesta, textoSobre } from '../utils/colors';
import { Evento, textoCover } from '../utils/fiestas';

export const horaDe = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });

const parte = (iso: string, op: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleDateString('es-MX', op).replace('.', '');

/** Fecha grande, como en los carteles pegados en la calle */
export function Talon({ iso, color }: { iso: string; color: string }) {
  return (
    <span className="talon" style={{ background: color, color: textoSobre(color) }}>
      <span>{parte(iso, { weekday: 'short' })}</span>
      <strong>{parte(iso, { day: 'numeric' })}</strong>
      <span>{parte(iso, { month: 'short' })}</span>
    </span>
  );
}

export default function Boleto({ ev, onVer }: { ev: Evento; onVer: () => void }) {
  const [color] = paletaParaFiesta(ev);
  return (
    <li className="boleto">
      <button type="button" className="boleto-mapa" onClick={onVer} aria-label={`Ver ${ev.titulo} en el mapa`}>
        <Talon iso={ev.fecha_hora} color={color} />
      </button>
      <Link href={`/fiesta/${ev.id}`} className="boleto-info">
        <h3>{ev.titulo}</h3>
        <p>
          {ev.lugar}, {horaDe(ev.fecha_hora)}
        </p>
        <p className="boleto-extras">
          {[textoCover(ev), ev.solo_mayores && '+18', ev.es_byob && 'BYOB'].filter(Boolean).join('  /  ')}
        </p>
      </Link>
    </li>
  );
}

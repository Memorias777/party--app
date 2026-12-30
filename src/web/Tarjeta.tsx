import { Link } from 'expo-router';
import { Evento, diaDeFiesta, precioCorto } from '../utils/fiestas';
import Icono from './Icono';

// Cada noche tiene su neón: el mismo en la tarjeta, en el mapa y en la página de la fiesta.
//               dom        lun        mar        mié        jue        vie        sáb
const NEONES = ['#B8FF3C', '#B78CFF', '#2BF5B4', '#FF9433', '#FFE53B', '#FF4FA3', '#1FE5FF'];

export const neonDe = (iso: string) => NEONES[diaDeFiesta(new Date(iso)).getDay()];

export const horaDe = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });

/** "Hoy", "Mañana" o "vie 2 ene" */
export function cuandoEs(iso: string) {
  const dia = diaDeFiesta(new Date(iso));
  const dias = Math.round((dia.getTime() - diaDeFiesta(new Date()).getTime()) / 86_400_000);
  if (dias === 0) return 'Hoy';
  if (dias === 1) return 'Mañana';
  const parte = (op: Intl.DateTimeFormatOptions) => dia.toLocaleDateString('es-MX', op).replace('.', '');
  return `${parte({ weekday: 'short' })} ${dia.getDate()} ${parte({ month: 'short' })}`;
}

interface Props {
  ev: Evento;
  pasada?: boolean;
  onResaltar?: (activa: boolean) => void;
}

export default function Tarjeta({ ev, pasada = false, onResaltar }: Props) {
  const etiquetas = [ev.solo_mayores && '+18', ev.es_byob && 'BYOB'].filter(Boolean);
  return (
    <li
      className={pasada ? 'tarjeta tarjeta-pasada' : 'tarjeta'}
      style={{ ['--neon' as any]: neonDe(ev.fecha_hora) }}
      onMouseEnter={() => onResaltar?.(true)}
      onMouseLeave={() => onResaltar?.(false)}
    >
      <Link href={`/fiesta/${ev.id}`}>
        <span className="tarjeta-foto">
          {ev.link_logo ? <img src={ev.link_logo} alt="" loading="lazy" /> : <i aria-hidden>{ev.emoji || '🎉'}</i>}
          <b>{cuandoEs(ev.fecha_hora)}</b>
        </span>
        <span className="tarjeta-texto">
          <h3>{ev.titulo}</h3>
          <span className="tarjeta-dato">
            <Icono name="location" size={15} /> {ev.lugar}
          </span>
          <span className="tarjeta-dato">
            <Icono name="time" size={15} /> {horaDe(ev.fecha_hora)}
          </span>
          <span className="tarjeta-pie">
            <strong>{precioCorto(ev)}</strong>
            {etiquetas.map((t) => (
              <em key={String(t)}>{t}</em>
            ))}
          </span>
        </span>
      </Link>
    </li>
  );
}

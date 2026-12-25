import type { SelectorFechaProps } from './SelectorFecha';

const dos = (n: number) => String(n).padStart(2, '0');

/** datetime-local usa la hora local sin zona: "2026-11-06T22:00" */
const aTexto = (d: Date) =>
  `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}T${dos(d.getHours())}:${dos(d.getMinutes())}`;

export default function SelectorFecha({ valor, onChange }: SelectorFechaProps) {
  return (
    <input
      type="datetime-local"
      className="campo-fecha"
      aria-label="Fecha y hora de inicio"
      value={aTexto(valor)}
      onChange={(e) => {
        const fecha = new Date(e.target.value);
        if (!Number.isNaN(fecha.getTime())) onChange(fecha);
      }}
    />
  );
}

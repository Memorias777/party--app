import { Link, usePathname } from 'expo-router';
import Icono from './Icono';

const LIGAS = [
  { href: '/', texto: 'Fiestas', icono: 'sparkles' },
  { href: '/chats', texto: 'Mis fiestas', icono: 'ticket' },
  { href: '/historial', texto: 'Historial', icono: 'time' },
  { href: '/perfil', texto: 'Perfil', icono: 'person' },
] as const;

/** Navegación de la web: arriba en computadora, abajo en celular. */
export default function Barra() {
  const ruta = usePathname();
  return (
    <header className="barra">
      <Link href="/" className="marca" aria-label="party!, ir al inicio">
        party<span>!</span>
      </Link>
      <nav className="ligas" aria-label="Principal">
        {LIGAS.map((l) => {
          const activa = ruta === l.href;
          return (
            <Link
              key={l.href}
              href={l.href}
              className={activa ? 'liga liga-activa' : 'liga'}
              aria-current={activa ? 'page' : undefined}
            >
              <Icono name={activa ? l.icono : `${l.icono}-outline`} size={20} />
              <span>{l.texto}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

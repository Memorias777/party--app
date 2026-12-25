import { Ionicons } from '@expo/vector-icons';
import { type ComponentProps, useSyncExternalStore } from 'react';

const nada = () => () => {};

/**
 * Ícono para la web. Se pinta después de hidratar: el HTML estático sale sin la
 * fuente de íconos y React marcaría error si el primer render no coincide.
 */
export default function Icono({ name, size = 20 }: { name: ComponentProps<typeof Ionicons>['name']; size?: number }) {
  const enCliente = useSyncExternalStore(nada, () => true, () => false);
  return (
    <span className="icono-caja" style={{ width: size, height: size }} aria-hidden>
      {enCliente && <Ionicons name={name} size={size} color="currentColor" />}
    </span>
  );
}

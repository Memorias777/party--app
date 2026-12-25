declare module '*.css';

// Solo se usa createPortal (mapa web); evita agregar @types/react-dom
declare module 'react-dom' {
  import type { ReactNode, ReactPortal } from 'react';
  export function createPortal(children: ReactNode, container: Element, key?: string | null): ReactPortal;
}

import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

const BASE = process.env.EXPO_BASE_URL ?? '';
const DESCRIPCION =
  'Encuentra fiesta en Zacatecas: antros, callejoneadas y norteño, con horario, cover y cómo llegar.';

const FUENTES = `
@font-face{font-family:'Hanken Grotesk';src:url('${BASE}/fuentes/hanken-grotesk.woff2') format('woff2');font-weight:100 900;font-display:swap}
body{background:#0B0B10}
`;

// Solo web: HTML base de todas las páginas
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="es-MX">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#0B0B10" />
        <meta name="description" content={DESCRIPCION} />
        <meta property="og:title" content="party! Fiestas en Zacatecas" />
        <meta property="og:description" content={DESCRIPCION} />
        <meta property="og:locale" content="es_MX" />
        <link rel="preload" href={`${BASE}/fuentes/hanken-grotesk.woff2`} as="font" type="font/woff2" crossOrigin="anonymous" />
        <style dangerouslySetInnerHTML={{ __html: FUENTES }} />
        <ScrollViewStyleReset />
      </head>
      <body>{children}</body>
    </html>
  );
}

// -----------------------------------------------------------------------
// Sistema de diseño de party! — SOLO modo oscuro.
// Fondo neutro grafito; el color vivo lo aporta cada fiesta (ver utils/colors).
// Usa SIEMPRE estos tokens en vez de valores sueltos.
// -----------------------------------------------------------------------
import { Platform } from 'react-native';

const WEB = Platform.OS === 'web';

export const C = {
  // Superficies (de más profunda a más elevada)
  bg: WEB ? '#170E1C' : '#0B0B10',
  surface: WEB ? '#21142A' : '#14141B',
  surfaceAlt: WEB ? '#2C1C36' : '#1C1C25',
  surfaceHigh: WEB ? '#3A2646' : '#252530',
  border: 'rgba(255,255,255,0.08)',
  borderStrong: 'rgba(255,255,255,0.16)',

  // Texto
  text: '#F5F5F7',
  textMuted: WEB ? '#C6B2C4' : '#A1A1AA',
  textFaint: WEB ? '#9A8399' : '#6B6B76',

  // Marca (acento global cuando no hay fiesta en contexto)
  brand: '#FF3D7F',
  brand2: '#7C5CFF',

  // Estados
  success: '#34D399',
  warning: '#FBBF24',
  danger: '#F87171',

  overlay: 'rgba(0,0,0,0.6)',
} as const;

export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;

export const R = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 } as const;

// La web usa su propia letra (ver src/web/web.css); la app conserva la del sistema.
export const LETRA = Platform.select<{ fontFamily?: string }>({
  web: { fontFamily: "'Hanken Grotesk', system-ui, sans-serif" },
  default: {},
});
const LETRA_TITULO = Platform.select<{ fontFamily?: string; fontWeight?: '400' }>({
  web: { fontFamily: "'Bowlby One', system-ui, sans-serif", fontWeight: '400' },
  default: {},
});

export const T = {
  display: { fontSize: 30, fontWeight: '800' as const, letterSpacing: -0.6, color: C.text, ...LETRA_TITULO },
  title: { fontSize: 22, fontWeight: '800' as const, letterSpacing: -0.3, color: C.text, ...LETRA_TITULO },
  subtitle: { fontSize: 17, fontWeight: '700' as const, color: C.text, ...LETRA },
  body: { fontSize: 15, fontWeight: '400' as const, color: C.text, lineHeight: 21, ...LETRA },
  bodyStrong: { fontSize: 15, fontWeight: '600' as const, color: C.text, ...LETRA },
  caption: { fontSize: 13, fontWeight: '500' as const, color: C.textMuted, ...LETRA },
  micro: { fontSize: 11, fontWeight: '700' as const, color: C.textFaint, letterSpacing: 0.6, ...LETRA },
} as const;

export const shadow = (color = '#000', elevation = 8) =>
  Platform.select({
    ios: {
      shadowColor: color,
      shadowOpacity: 0.35,
      shadowRadius: elevation * 1.5,
      shadowOffset: { width: 0, height: elevation / 2 },
    },
    default: { elevation },
  });

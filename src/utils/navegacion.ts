import { router } from 'expo-router';

/** Regresa; si se entró directo por un enlace y no hay historial, va al mapa. */
export function volver() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../supabase';
import { checkIsOwner } from '../utils/admin';
import {
  Evento,
  Filtros,
  HORAS_VISIBLE_DESPUES,
  agruparEventosPorLugar,
  filtrarEventos,
  ordenarPorFecha,
} from '../utils/fiestas';

const SIN_FILTROS: Filtros = {
  texto: '',
  tiempo: 'todos',
  tipo: 'todos',
  soloByob: false,
  soloConCover: false,
};

/** Cartelera pública: fiestas vigentes + filtros + sesión. La usan el mapa de la app y el de la web. */
export function useCartelera() {
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando');
  const [filtros, setFiltros] = useState<Filtros>(SIN_FILTROS);
  const [session, setSession] = useState<any>(null);
  const [esPropietario, setEsPropietario] = useState(false);

  const recargar = useCallback(async () => {
    const desde = new Date(Date.now() - HORAS_VISIBLE_DESPUES * 60 * 60 * 1000);
    try {
      const { data, error } = await supabase
        .from('eventos')
        .select('*')
        .gte('fecha_hora', desde.toISOString());
      if (error) throw error;
      setEventos(ordenarPorFecha((data ?? []) as Evento[]));
      setEstado('listo');
    } catch (err) {
      console.warn('No se pudo cargar la cartelera:', err);
      setEstado('error');
    }
  }, []);

  const reintentar = useCallback(() => {
    setEstado('cargando');
    recargar();
  }, [recargar]);

  useEffect(() => {
    let vivo = true;
    // setTimeout: Supabase puede trabarse si se le llama DENTRO de onAuthStateChange
    const { data } = supabase.auth.onAuthStateChange((_evento: string, nueva: any) => {
      setSession(nueva);
      setTimeout(() => {
        checkIsOwner().then(({ isOwner }) => vivo && setEsPropietario(isOwner));
      }, 0);
    });
    return () => {
      vivo = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      recargar();
    }, [recargar])
  );

  const eventosFiltrados = useMemo(() => filtrarEventos(eventos, filtros), [eventos, filtros]);
  const grupos = useMemo(() => agruparEventosPorLugar(eventosFiltrados), [eventosFiltrados]);

  const cambiarFiltros = useCallback(
    (cambios: Partial<Filtros>) => setFiltros((prev) => ({ ...prev, ...cambios })),
    []
  );

  return {
    eventos,
    eventosFiltrados,
    grupos,
    estado,
    reintentar,
    filtros,
    cambiarFiltros,
    session,
    esPropietario,
  };
}

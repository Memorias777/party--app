import { useEffect, useState } from 'react';
import { supabase } from '../../supabase';
import type { Evento } from '../utils/fiestas';

/** Las fiestas más recientes que ya pasaron, para que la portada no quede vacía. */
export function useUltimasFiestas(activo: boolean) {
  const [ultimas, setUltimas] = useState<Evento[]>([]);
  useEffect(() => {
    if (!activo) return;
    let vivo = true;
    supabase
      .from('eventos')
      .select('*')
      .lt('fecha_hora', new Date().toISOString())
      .order('fecha_hora', { ascending: false })
      .limit(6)
      .then(({ data }: { data: Evento[] | null }) => vivo && setUltimas(data ?? []));
    return () => {
      vivo = false;
    };
  }, [activo]);
  return ultimas;
}

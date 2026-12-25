import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { C } from '../constants/design';
import { crearMapa } from '../web/mapa';

// Versión web de react-native-maps con lo mínimo que usa el formulario de
// "crear": tocar para poner un pin. El mapa principal es src/web/MapaNoche.tsx.

const MapaContext = createContext<{ mapa: any; maplibregl: any } | null>(null);

interface Region {
  latitude: number;
  longitude: number;
  latitudeDelta?: number;
  longitudeDelta?: number;
}

export function Marker({ coordinate }: { coordinate: { latitude: number; longitude: number } }) {
  const ctx = useContext(MapaContext);
  const { latitude, longitude } = coordinate;

  useEffect(() => {
    if (!ctx) return;
    const marcador = new ctx.maplibregl.Marker({ color: C.brand })
      .setLngLat([longitude, latitude])
      .addTo(ctx.mapa);
    return () => marcador.remove();
  }, [ctx, latitude, longitude]);

  return null;
}

export default function MapView({
  children,
  style,
  region,
  onPress,
}: {
  children?: ReactNode;
  style?: any;
  region: Region;
  onPress?: (e: any) => void;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const [ctx, setCtx] = useState<{ mapa: any; maplibregl: any } | null>(null);
  const { latitude, longitude } = region;

  const onPressRef = useRef(onPress);
  useEffect(() => {
    onPressRef.current = onPress;
  });

  const inicial = useRef<[number, number]>([longitude, latitude]);
  useEffect(() => {
    let vivo = true;
    let mapa: any;
    crearMapa(caja.current!, { centro: inicial.current, zoom: 15, cooperativo: true })
      .then((r) => {
        if (!vivo) return r.mapa.remove();
        mapa = r.mapa;
        mapa.on('click', (e: any) =>
          onPressRef.current?.({
            nativeEvent: { coordinate: { latitude: e.lngLat.lat, longitude: e.lngLat.lng } },
          })
        );
        setCtx(r);
      })
      .catch((err) => console.warn('Mapa no disponible:', err));
    return () => {
      vivo = false;
      mapa?.remove();
    };
  }, []);

  useEffect(() => {
    ctx?.mapa.easeTo({ center: [longitude, latitude] });
  }, [ctx, latitude, longitude]);

  return (
    <View style={[styles.caja, style]}>
      <div ref={caja} className="mapa-lienzo" />
      <MapaContext.Provider value={ctx}>{children}</MapaContext.Provider>
    </View>
  );
}

const styles = StyleSheet.create({
  caja: { flex: 1, backgroundColor: C.bg, overflow: 'hidden' },
});

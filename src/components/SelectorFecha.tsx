import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { C, R, S, T } from '../constants/design';
import { tap } from './ui/kit';

export interface SelectorFechaProps {
  valor: Date;
  onChange: (fecha: Date) => void;
  color: string;
}

/** Fecha y hora con el selector nativo. La versión web vive en SelectorFecha.web.tsx. */
export default function SelectorFecha({ valor, onChange, color }: SelectorFechaProps) {
  const [modo, setModo] = useState<'date' | 'time' | null>(null);

  const abrir = (nuevo: 'date' | 'time') => {
    tap();
    setModo(nuevo);
  };

  return (
    <>
      <View style={styles.fila}>
        <TouchableOpacity style={styles.boton} onPress={() => abrir('date')}>
          <Ionicons name="calendar-outline" size={18} color={color} />
          <Text style={T.bodyStrong}>
            {valor.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' })}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.boton} onPress={() => abrir('time')}>
          <Ionicons name="time-outline" size={18} color={color} />
          <Text style={T.bodyStrong}>
            {valor.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </TouchableOpacity>
      </View>

      {modo && (
        <DateTimePicker
          value={valor}
          mode={modo}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(_evento, fecha) => {
            if (Platform.OS !== 'ios') setModo(null);
            if (fecha) onChange(fecha);
          }}
          themeVariant="dark"
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', gap: S.sm },
  boton: {
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    backgroundColor: C.surfaceAlt,
    borderRadius: R.md,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.border,
  },
});

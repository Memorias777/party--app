import { Tabs } from 'expo-router';
import { View } from 'react-native';
import Barra from '../../web/Barra';

const FONDO = '#0B0B10';

// Mismas pestañas que la app, pero con la navegación propia de la web
export default function TabLayoutWeb() {
  return (
    <View style={{ flex: 1, backgroundColor: FONDO }}>
      <Barra />
      <Tabs
        tabBar={() => null}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: FONDO, width: '100%', maxWidth: 820, marginHorizontal: 'auto' },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Fiestas', sceneStyle: { backgroundColor: FONDO } }} />
        <Tabs.Screen name="chats" options={{ title: 'Mis fiestas' }} />
        <Tabs.Screen name="historial" options={{ title: 'Historial' }} />
        <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
        <Tabs.Screen name="crear" options={{ title: 'Publicar fiesta' }} />
      </Tabs>
    </View>
  );
}

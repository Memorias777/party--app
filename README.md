# Zacatecas Party App 🎉 👋

Aplicación móvil universal para descubrir eventos, fiestas y vida nocturna en Zacatecas. Desarrollada con [Expo](https://expo.dev) y React Native.

## Mapa del código (léeme antes de moverle)

| Qué | Dónde |
| --- | --- |
| Reglas: filtros, fechas, cover, agrupar por lugar | `src/utils/fiestas.ts` (probado en `tests/`) |
| Datos del mapa y la cartelera | `src/hooks/useCartelera.ts` |
| Datos de una fiesta: avisos, chat, permisos | `src/hooks/useSalaFiesta.ts` |
| Diseño de la **app** | archivos `.tsx` normales, colores en `src/constants/design.ts` |
| Diseño de la **web** | archivos `.web.tsx`, `src/web/` y `src/web/web.css` |

La app y la web comparten datos, pero cada una tiene su diseño: cambiar un `.web.tsx` o `web.css`
no afecta a la app.

Después de cualquier cambio corre `npm run check`: revisa tipos y corre las pruebas.

### Publicar la web

`npm run build:web` genera la carpeta `dist/`. El hosting debe servir `/fiesta/lo-que-sea` con el
archivo `dist/fiesta/[id].html`; si no, los enlaces compartidos dan 404.

Cuando tengas la dirección final, ponla en `.env` y en `eas.json` como `EXPO_PUBLIC_WEB_URL`. Así los
enlaces que se comparten desde la app se abren en el navegador aunque la persona no tenga la app.

El mapa web usa MapLibre, OpenFreeMap y relieve de AWS. Es gratis y no lleva API key.

---

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

- we, ni siquiera tengo instalado discord, mejor yo edito esta madre luego jajajaj

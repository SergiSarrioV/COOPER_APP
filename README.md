# COOPER

**App de finanzas personales para iOS, hecha con Expo y React Native.** Registras ingresos y gastos, los comparas con tu presupuesto mensual y la app te guía, paso a paso, por una jerarquía de ahorro: fondo de emergencia, deudas, objetivos.

[![CI](https://github.com/SergiSarrioV/COOPER_APP/actions/workflows/ci.yml/badge.svg)](https://github.com/SergiSarrioV/COOPER_APP/actions/workflows/ci.yml)
[![App Store](https://img.shields.io/badge/App_Store-Descargar-black?logo=apple)](https://apps.apple.com/app/id6794945091)

> Publicada en App Store (v1.2.0). Freemium: la app es gratuita y la capa de guía se desbloquea con una compra única, COOPER Pro.

## Qué incluye

- **Registro** de movimientos con categorías, recurrentes y entrada rápida.
- **Dashboard** interactivo: presupuesto frente a real, gráficas, acumulados y cierre de mes.
- **Jerarquía de ahorro**: un motor que calcula cuál es tu siguiente paso financiero.
- **Deudas y objetivos** con su propio motor de cálculo.
- **Conversor de divisas** con tipos de cambio en caché, sin enviar datos personales.
- **Widget de iOS** y accesos rápidos.
- **Face ID** para bloquear la app, copia de seguridad y exportación a CSV.
- **6 idiomas** (español, inglés, alemán, italiano, noruego y portugués) y modo oscuro.
- **Compra in-app** con StoreKit 2 verificada en el dispositivo.

Es *offline-first*: no hay backend y todos los datos se quedan en el teléfono (SQLite).

## Stack

| Área | Tecnología |
|---|---|
| App | Expo SDK 57, React Native, expo-router, TypeScript estricto |
| Datos | expo-sqlite, repositorios por dominio |
| Pagos | expo-iap (StoreKit 2) |
| i18n | i18next + react-i18next |
| iOS nativo | Widget con `@bacons/apple-targets`, plugin de config propio |
| Calidad | Vitest (lógica de dominio), Jest + Testing Library (componentes), ESLint, CI en GitHub Actions |
| Web | Landing en Next.js (`landing/`) |

## Arquitectura

El código está organizado en capas con dependencias que solo van hacia abajo:

```
src/app/         rutas de expo-router (finas: solo reexportan pantallas)
src/features/    slices verticales: registro, dashboard, jerarquía, ajustes, paywall…
src/components/  design system compartido (componentes temáticos)
src/data/        persistencia: repositorios y adaptadores de almacenamiento
src/core/        lógica de dominio en TypeScript puro, sin React
```

Algunas reglas que se cumplen en todo el proyecto:

- **El dinero son céntimos enteros**: nunca se usan floats para importes.
- **`src/core/` es TypeScript puro** y está cubierto por tests unitarios junto a cada módulo.
- **Ningún texto está escrito a mano en la UI**: todo pasa por claves de i18n.
- **Los colores salen de tokens del tema**, así que todo funciona en claro y oscuro.

El detalle está en [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Calidad

Más de 500 tests entre la lógica de dominio y los componentes. Cada push pasa por CI:

```bash
npm run qa   # typecheck + lint + vitest + jest
```

## Arrancar en local

```bash
npm install
npx expo start
```

Para probar la compra in-app en el simulador de iOS, el proyecto incluye una configuración local de StoreKit (`COOPER.storekit`).

## Autor

Sergi Sarrió · [Portfolio](https://github.com/SergiSarrioV/sergi-sarrio-portfolio)

## Licencia

Código publicado para que se pueda consultar. Todos los derechos reservados: ver [LICENSE](LICENSE).

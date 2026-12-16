/*
 * COOPER — Brand isologo source for the launch / lock / onboarding covers.
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 */
import type { ImageSourcePropType } from 'react-native';

/**
 * The Cooper isologo matched to the color scheme, so it always sits on its
 * intended background: the peach variant on cream (light) and the glow variant
 * on black (dark). Mirrors the native splash `image` / `dark.image` in app.json
 * — keeping the native → JS → lock/onboarding handoff seamless (no logo swap
 * between covers that share the same background).
 */
export function splashLogoSource(isDark: boolean): ImageSourcePropType {
  return isDark
    ? require('@/assets/images/splash-icon-dark.png')
    : require('@/assets/images/splash-icon.png');
}

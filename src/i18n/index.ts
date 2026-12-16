/**
 * i18next runtime for COOPER.
 *
 * Spanish (es) is the source language; every other catalog mirrors its key
 * tree. The initial language follows the device locale, mapped to a shipped
 * language; anything unsupported falls back to Spanish.
 */
import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { SHIPPED_LANGUAGE_CODES, type ShippedLanguageCode } from '@/core/language';
import de from '@/i18n/locales/de.json';
import en from '@/i18n/locales/en.json';
import es from '@/i18n/locales/es.json';
import it from '@/i18n/locales/it.json';
import no from '@/i18n/locales/no.json';
import pt from '@/i18n/locales/pt.json';

/** iOS reports Norwegian as its written variants (Bokmål 'nb', Nynorsk 'nn');
 * both map to our single 'no' catalog. */
const DEVICE_LANGUAGE_ALIASES: Record<string, ShippedLanguageCode> = { nb: 'no', nn: 'no' };

/** Device-locale language mapped to a shipped one; fallback Spanish. We scan
 * the user's ordered preferred locales and return the first shipped match (iOS
 * only reports the device language here when the app declares it — see the
 * `supportedLocales` option of the expo-localization plugin in `app.json`); if
 * none is shipped we fall back to Spanish. The set of shipped languages lives
 * in `@/core/language`; the `resources` map below must list a static import for
 * each (bundlers can't resolve dynamic ones). */
export function resolveDeviceLanguage(): ShippedLanguageCode {
  for (const locale of getLocales()) {
    const code = locale.languageCode ?? '';
    const mapped = DEVICE_LANGUAGE_ALIASES[code] ?? code;
    if ((SHIPPED_LANGUAGE_CODES as readonly string[]).includes(mapped)) {
      return mapped as ShippedLanguageCode;
    }
  }
  return 'es';
}

i18n.use(initReactI18next).init({
  lng: resolveDeviceLanguage(),
  fallbackLng: 'es',
  resources: {
    es: { translation: es },
    en: { translation: en },
    de: { translation: de },
    it: { translation: it },
    no: { translation: no },
    pt: { translation: pt },
  },
  interpolation: {
    // React already escapes rendered strings.
    escapeValue: false,
  },
});

export { i18n };

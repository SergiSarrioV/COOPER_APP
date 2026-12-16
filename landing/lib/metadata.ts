/*
 * COOPER — Landing · Per-locale metadata builder
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 */
import type { Metadata, Viewport } from 'next';
import { getDictionary, legalPath, localePath, type LegalDoc, type Lang } from './i18n/dictionaries';
import { SITE_URL } from './site';

export { SITE_URL };

export function buildMetadata(lang: Lang): Metadata {
  const m = getDictionary(lang).meta;
  const path = localePath(lang) || '/';
  return {
    metadataBase: new URL(SITE_URL),
    title: m.title,
    description: m.description,
    applicationName: 'COOPER',
    authors: [{ name: 'Sergi Sarrió' }],
    creator: 'Sergi Sarrió',
    keywords: m.keywords,
    icons: { icon: '/favicon.svg', apple: '/favicon.svg' },
    alternates: {
      canonical: path,
      languages: {
        'en-US': '/',
        'es-ES': '/es/',
        'x-default': '/',
      },
    },
    openGraph: {
      type: 'website',
      locale: lang === 'es' ? 'es_ES' : 'en_US',
      alternateLocale: lang === 'es' ? 'en_US' : 'es_ES',
      siteName: 'COOPER',
      url: path,
      title: m.ogTitle,
      description: m.ogDescription,
    },
    twitter: {
      card: 'summary_large_image',
      title: m.ogTitle,
      description: m.ogDescription,
    },
    robots: { index: true, follow: true },
  };
}

/**
 * Metadata for a legal document page. The root layout's metadata (which points
 * canonical at the landing itself) is inherited by every route in the group, so
 * each document must restate canonical + hreflang for its own URL pair.
 */
export function buildDocMetadata(lang: Lang, doc: LegalDoc): Metadata {
  const d = getDictionary(lang).legal[doc];
  const path = legalPath(doc, lang);
  return {
    metadataBase: new URL(SITE_URL),
    title: `${d.title} · COOPER`,
    description: d.summary,
    alternates: {
      canonical: path,
      languages: {
        'en-US': legalPath(doc, 'en'),
        'es-ES': legalPath(doc, 'es'),
        'x-default': legalPath(doc, 'en'),
      },
    },
    openGraph: {
      type: 'article',
      locale: lang === 'es' ? 'es_ES' : 'en_US',
      siteName: 'COOPER',
      url: path,
      title: `${d.title} · COOPER`,
      description: d.summary,
    },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  themeColor: '#000000',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
};

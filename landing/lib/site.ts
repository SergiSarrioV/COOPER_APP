/*
 * COOPER — Landing · Site configuration (single source of truth)
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 *
 * Everything here is environment-driven so that going live — or changing the
 * contact inbox, the domain or the App Store link later — is a variable in the
 * hosting panel plus a redeploy, never a code edit.
 *
 * Set them in Vercel/Netlify/Cloudflare → Environment Variables, or inline:
 *   NEXT_PUBLIC_SITE_URL="https://cooper.app" npm run build
 */

/** Owner identity. Spanish LSSI (art. 10) requires tax id + postal address. */
export const OWNER = {
  name: 'Sergi Sarrió',
  /** NIF/DNI — required by LSSI on the legal notice. Empty ⇒ row omitted. */
  taxId: process.env.NEXT_PUBLIC_OWNER_TAX_ID || '',
  /** Postal address — required by LSSI. Empty ⇒ row omitted. */
  address: process.env.NEXT_PUBLIC_OWNER_ADDRESS || '',
  country: 'España / Spain',
} as const;

/**
 * Contact inbox — shown on the legal pages and used as the `mailto:` fallback
 * when no form relay is configured. Change it with NEXT_PUBLIC_CONTACT_EMAIL.
 *
 * Note: when a form relay IS configured, submissions go wherever that relay is
 * pointed (Formspree's own dashboard), so the destination can also be changed
 * there with no deploy at all.
 */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'sarriovsergi@gmail.com';

/** Formspree form id. Empty ⇒ forms degrade to a prefilled `mailto:`. */
export const FORMSPREE_ID = process.env.NEXT_PUBLIC_FORMSPREE_ID || '';

/** Resolved relay endpoint (empty string ⇒ use the mailto: fallback). */
export const FORM_ENDPOINT = FORMSPREE_ID ? `https://formspree.io/f/${FORMSPREE_ID}` : '';

/**
 * Real apps.apple.com URL. Empty ⇒ the badge stays in "coming soon" mode and
 * points at the launch-notify capture; a non-empty value flips the whole site
 * to "published" (live badge + download CTA instead of the waitlist form).
 *
 * COOPER went live on 2026-08-12 (App Store id 6794945091), so the default now
 * carries the real listing — the site ships "published" out of the box. The
 * country-agnostic `apps.apple.com/app/id…` form auto-redirects each visitor to
 * their local storefront, which matters for the 6-language audience. The env var
 * still overrides it (e.g. to point at a regional slug) with no code change.
 */
export const APP_STORE_URL =
  process.env.NEXT_PUBLIC_APP_STORE_URL || 'https://apps.apple.com/app/id6794945091';

/**
 * Social profiles, in display order. Each URL is env-overridable so a handle can
 * change (or a new network be pointed) from the hosting panel with no code edit;
 * an empty value drops that icon from the footer. To add a network: add its id
 * to `SocialId`, give it a default here, add the matching icon in
 * `components/icons.tsx` (SOCIAL_ICON map) and the aria-label in the footer dict.
 */
export type SocialId = 'instagram';

export const SOCIAL_LINKS: ReadonlyArray<{ id: SocialId; href: string }> = (
  [
    {
      id: 'instagram',
      href: process.env.NEXT_PUBLIC_INSTAGRAM_URL || 'https://www.instagram.com/cooper.wallet',
    },
  ] as const
).filter((s) => s.href);

/** Subpath deploys (GitHub Pages et al). Mirrors next.config.mjs `basePath`. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** Prefix an app-absolute href with the deploy basePath. */
export function withBase(href: string): string {
  return href.startsWith('/') ? `${BASE_PATH}${href}` : href;
}

/**
 * Canonical production origin, resolved at build time:
 *   1. NEXT_PUBLIC_SITE_URL — an explicit domain always wins.
 *   2. The host the platform injects on its own, so the free tier already
 *      produces correct canonical/OG URLs and attaching a domain later needs no
 *      code change: VERCEL_PROJECT_PRODUCTION_URL on Vercel (the `*.vercel.app`
 *      host, or the custom domain once attached), CF_PAGES_URL on Cloudflare
 *      Pages (the `*.pages.dev` deployment URL).
 *   3. The placeholder below, for local builds.
 */
function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, '');

  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel.replace(/\/+$/, '')}`;

  // Cloudflare hands this one over already prefixed with the scheme.
  const cloudflare = process.env.CF_PAGES_URL?.trim();
  if (cloudflare) return cloudflare.replace(/\/+$/, '');

  return 'https://cooperfinanzas.app';
}

export const SITE_URL = resolveSiteUrl();

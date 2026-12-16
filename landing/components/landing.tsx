/*
 * COOPER — Landing · Full page composition (locale-agnostic)
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 *
 * Rendered once per locale by app/(en)/page.tsx and app/(es)/es/page.tsx.
 */
import { Nav } from './nav';
import { Hero } from './hero';
import { TrustMarquee, Pillars, HowItWorks } from './sections-intro';
import { Tools } from './tools';
import { Escalera } from './escalera';
import { ThemeShowcase } from './theme-showcase';
import { Privacy } from './privacy';
import { Pricing } from './pricing';
import { Suggestions, FinalCta } from './forms';
import { Footer } from './footer';
import type { Dict, Lang } from '@/lib/i18n/dictionaries';

export function Landing({ t, lang }: { t: Dict; lang: Lang }) {
  return (
    <>
      <Nav t={t.nav} lang={lang} />
      <main>
        <Hero t={t} lang={lang} />
        <TrustMarquee t={t} />
        <Pillars t={t} />
        <HowItWorks t={t} />
        <Tools t={t} />
        <Escalera t={t} />
        <ThemeShowcase t={t} />
        <Privacy t={t} />
        <Pricing t={t} />
        <Suggestions t={t} />
        <FinalCta t={t} />
      </main>
      <Footer t={t} lang={lang} />
    </>
  );
}

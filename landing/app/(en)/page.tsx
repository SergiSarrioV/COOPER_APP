/*
 * COOPER — Landing · English page (/)
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 */
import { Landing } from '@/components/landing';
import { getDictionary } from '@/lib/i18n/dictionaries';

export default function Page() {
  return <Landing t={getDictionary('en')} lang="en" />;
}

# COOPER — Landing page

Sitio web de marketing de **COOPER**, la app de finanzas personales gratuita,
privada y bilingüe (con **COOPER Pro**, una compra única de 4,99 €). Landing de
una sola página + documentos legales, 100 % responsive, dark-first (identidad
OLED `#FF5C00`), construida con **Next.js** (export estático → **0 € de hosting**).

**Bilingüe:** inglés como idioma principal en `/`, español en `/es/`.

> © 2026 Sergi Sarrió. Todos los derechos reservados. COOPER™ y su identidad visual
> son marcas de su autor. Contenido protegido por derechos de autor.

## Desarrollo

```bash
cd landing
npm install
npm run dev      # http://localhost:3000  (/ = inglés, /es/ = español)
```

## Build estático + deploy

```bash
npm run build    # genera ./out (HTML/CSS/JS estático)
```

Genera `out/index.html` (EN) y `out/es/index.html` (ES). Sube `out/` a cualquier
hosting estático gratuito:

- **Vercel** / **Netlify**: importa el repo, root = `landing/`, detectan Next automáticamente.
- **Cloudflare Pages**: build `npm run build`, output `out`.
- **GitHub Pages**: sirve `out/`; en un subpath, define `NEXT_PUBLIC_BASE_PATH="/tu-subpath"`.

## Idiomas (i18n)

- **Inglés** es el idioma por defecto y vive en `/` (`app/(en)`).
- **Español** vive en `/es/` (`app/(es)/es`).
- Cada idioma es una **página estática independiente** con su propio `<html lang>`,
  sus metadatos, `hreflang` y `canonical` — bueno para SEO en ambos idiomas.
- El **selector EN/ES** (arriba a la derecha y en el pie) cambia de idioma
  conservando la sección actual.
- Todos los textos —incluidas las **maquetas del móvil** y el formato de números—
  viven en `lib/i18n/dictionaries.ts`. `en` es la referencia; TypeScript obliga a
  que `es` tenga exactamente las mismas claves.

**Añadir un idioma** (p. ej. francés):
1. Añade `'fr'` a `locales` en `lib/i18n/dictionaries.ts` y crea el objeto `fr: Dict`.
2. Crea `app/(fr)/layout.tsx` (con `<html lang="fr">` y `buildMetadata('fr')`) y
   `app/(fr)/fr/page.tsx` (`<Landing t={getDictionary('fr')} lang="fr" />`).

## Configuración — todo por variables de entorno

Nada de esto se toca en el código. Vive en `lib/site.ts`, que solo lee variables:
las pones en el panel del hosting (Vercel → Settings → Environment Variables) o
delante del `build`, y **cambiarlas después es una variable + redeploy**.

| Variable | Si NO se define | Para qué |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | la URL que inyecta el hosting (Vercel o Cloudflare Pages), y si no `https://cooperfinanzas.app` | `canonical`, `hreflang` y Open Graph |
| `NEXT_PUBLIC_CONTACT_EMAIL` | `sarriovsergi@gmail.com` | buzón de los legales y del `mailto:` de respaldo |
| `NEXT_PUBLIC_FORMSPREE_ID` | los formularios abren `mailto:` | relay de los formularios sin backend |
| `NEXT_PUBLIC_APP_STORE_URL` | badge en “Muy pronto” + captura de emails | enlace real de `apps.apple.com` |
| `NEXT_PUBLIC_OWNER_TAX_ID` | la fila se omite | NIF en el aviso legal (**la LSSI lo exige**) |
| `NEXT_PUBLIC_OWNER_ADDRESS` | la fila se omite | domicilio en el aviso legal (**ídem**) |
| `NEXT_PUBLIC_BASE_PATH` | raíz del dominio | despliegue en subcarpeta (GitHub Pages) |

> **El dominio se resuelve solo.** Sin definir `NEXT_PUBLIC_SITE_URL` se usa la
> variable que inyecta el propio hosting: `VERCEL_PROJECT_PRODUCTION_URL` en
> Vercel (el `*.vercel.app` gratuito, o el dominio propio en cuanto conectes uno)
> y `CF_PAGES_URL` en Cloudflare Pages (el `*.pages.dev`). Arrancar gratis y
> migrar a un dominio después no cuesta ni una línea de código.

> ⚠️ **Vercel Hobby es de uso NO comercial.** Esta web promociona una app de
> pago, así que en Vercel correspondería el plan Pro. **Cloudflare Pages** sí
> permite uso comercial en su plan gratuito — es la ruta de 0 € para este caso.

**Cambiar el buzón de destino más adelante** tiene dos vías: la variable
`NEXT_PUBLIC_CONTACT_EMAIL` (+ redeploy), o —si usas Formspree— cambiar el correo
en el panel de Formspree, que no requiere ni desplegar.

### Al publicar en el App Store

Define `NEXT_PUBLIC_APP_STORE_URL` y la web entera pasa de “pre-lanzamiento” a
“publicada” sola: el badge deja de decir “Muy pronto” y enlaza a la ficha real, y
el CTA final cambia el formulario de lista de espera por la descarga directa.

## Páginas legales

Tres documentos, bilingües y con `canonical`/`hreflang` propios:

| Documento | Inglés | Español |
|---|---|---|
| Privacidad | `/privacy/` | `/es/privacidad/` |
| Términos de uso | `/terms/` | `/es/terminos/` |
| Aviso legal | `/legal/` | `/es/aviso-legal/` |

El contenido vive en `lib/i18n/dictionaries.ts` (clave `legal`) y lo pinta
`components/legal-doc.tsx`. La **URL de privacidad es la que pide App Store
Connect** en el envío, y la que enlaza el paywall de COOPER Pro (regla 3.1.2 de
Apple).

> ⚠️ **Antes de publicar**: define `NEXT_PUBLIC_OWNER_TAX_ID` y
> `NEXT_PUBLIC_OWNER_ADDRESS`. El artículo 10 de la LSSI exige NIF y domicilio en
> el aviso legal; sin las variables esas filas simplemente no se pintan (mejor
> vacío que inventado, pero no es conforme).

## Antes de publicar — pendientes

1. **Formulario de sugerencias y aviso de lanzamiento.** Sin configurar, ambos abren
   el correo del usuario (`mailto:`). Para recibirlos como formulario sin backend,
   crea un form gratis en [Formspree](https://formspree.io) y define
   `NEXT_PUBLIC_FORMSPREE_ID`.

2. **NIF y domicilio** para el aviso legal (ver aviso de arriba).

3. **Dominio.** Opcional: sin dominio propio la web funciona en el `*.vercel.app`
   gratuito, con `canonical` y Open Graph correctos. Cuando lo tengas, conéctalo en
   Vercel (Settings → Domains) o define `NEXT_PUBLIC_SITE_URL`.

## Estructura

```
app/
  globals.css          Tokens (mirror de theme.ts) + estilos + animaciones
  (en)/layout.tsx      <html lang="en"> + metadatos EN     → sirve /
  (en)/page.tsx        <Landing t={en} lang="en" />
  (en)/{privacy,terms,legal}/page.tsx    Documentos legales EN
  (es)/layout.tsx      <html lang="es"> + metadatos ES     → sirve /es/
  (es)/es/page.tsx     <Landing t={es} lang="es" />
  (es)/es/{privacidad,terminos,aviso-legal}/page.tsx  Documentos legales ES
lib/
  site.ts              Configuración por entorno (dominio, buzón, App Store, titular)
  i18n/dictionaries.ts Diccionarios EN (referencia) + ES + helpers de locale y rutas legales
  metadata.ts          buildMetadata(lang) + buildDocMetadata(lang, doc)
components/
  landing.tsx          Composición de la página (recibe t + lang)
  nav.tsx              Navegación sticky + menú móvil + selector de idioma
  lang-switch.tsx      Selector EN ↔ ES (conserva la sección)
  hero.tsx             Portada con maqueta viva del Dashboard
  screens.tsx          Recreaciones fieles de las pantallas (texto del diccionario)
  rich.tsx             Titulares con acento + texto enriquecido (segmentos i18n)
  tools.tsx            Herramientas en detalle (+ cómo usarlas)
  escalera.tsx         La Escalera / The Ladder (interactiva)
  theme-showcase.tsx   Interruptor claro/oscuro
  privacy.tsx          Privacidad radical
  pricing.tsx          Precio (gratis + COOPER Pro de pago único)
  legal-doc.tsx        Renderizador de los tres documentos legales
  forms.tsx            Sugerencias + captura de email (Formspree/mailto)
  footer.tsx           Pie con enlaces, selector de idioma y copyright
  icons.tsx            Set de iconos SVG (sin dependencias)
```

Las imágenes de la app **no son capturas**: son recreaciones en HTML/CSS construidas
con los tokens reales de `src/constants/theme.ts`, por lo que escalan nítidas, se
animan y se traducen con la página.

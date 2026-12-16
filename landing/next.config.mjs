/**
 * COOPER — Landing page
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 *
 * Static export: `next build` emits a fully static site in `out/`,
 * deployable for free on Vercel / Netlify / Cloudflare Pages.
 */
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  reactStrictMode: true,
  images: { unoptimized: true },
  // `/es/index.html` (not `/es.html`) so plain static hosts serve /es everywhere.
  trailingSlash: true,
  // Pin the workspace root to this folder (repo has multiple lockfiles).
  outputFileTracingRoot: here,
  // GitHub Pages / subpath deploys: set NEXT_PUBLIC_BASE_PATH="/cooper" etc.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
};

export default nextConfig;

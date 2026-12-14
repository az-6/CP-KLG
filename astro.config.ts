import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import { features } from './src/config/features';

// Domain kanonis produksi. Dipakai sebagai cadangan agar build produksi tidak
// pernah jatuh ke domain *.vercel.app bila SITE_URL lupa diset atau diisi kosong
// di Vercel.
const PRODUCTION_SITE_URL = 'https://katalislintasglobal.com';

const readEnv = (name: string) => {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
};

// The GitHub verification job builds once before Playwright starts its own
// server. Use the same fixtures for that offline build, never for Vercel.
if (process.env.GITHUB_ACTIONS === 'true' && process.env.GITHUB_JOB === 'verify'
    && !process.env.VERCEL && !process.env.VERCEL_ENV && !readEnv('PUBLIC_SANITY_PROJECT_ID')) {
  process.env.PUBLIC_SANITY_PROJECT_ID = 'test1234';
  process.env.SANITY_DATA_MODE = 'fixture';
}

const vercelProjectUrl = readEnv('VERCEL_PROJECT_PRODUCTION_URL');

const site =
  readEnv('SITE_URL')
  ?? (readEnv('VERCEL_ENV') === 'production' ? PRODUCTION_SITE_URL : undefined)
  ?? (vercelProjectUrl ? `https://${vercelProjectUrl}` : undefined)
  ?? 'http://localhost:4321';

// Selama berita dimatikan, tautan lama ke daftar berita diarahkan ke beranda
// alih-alih 404.
const newsRedirects: Record<string, string> = features.news ? {} : { '/berita': '/', '/en/news': '/en/' };

export default defineConfig({
  output: 'static',
  site,
  redirects: newsRedirects,
  integrations: [
    sitemap({
      filter: (page) => {
        const { pathname } = new URL(page);
        // Halaman uji fixture (tes e2e) tidak pernah masuk sitemap.
        if (pathname.startsWith('/uji/')) return false;
        return features.news || !/\/(berita|en\/news)\/?$/.test(pathname);
      },
    }),
  ],
});

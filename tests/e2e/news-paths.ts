import { features } from '../../src/config/features';

/** Berita dimatikan lewat src/config/features.ts; tes halaman berita ikut dilewati. */
export const newsEnabled = features.news;

const isNewsPath = (path: string) => /^\/(berita|en\/news)(\/|$)/.test(path);

/** Buang URL berita dari daftar halaman yang diuji bila fitur berita mati. */
export const withNews = <T extends string>(paths: readonly T[]): T[] => paths.filter((path) => newsEnabled || !isNewsPath(path));

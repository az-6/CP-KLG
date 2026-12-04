import { getLocalProductPhotos } from '../data/product-photos';
import type { Locale } from '../i18n';
import type { HomeHeroDocument, ProductDocument, SanityImage, SanityVideo } from '../types/sanity';
import { isSanityFixtureMode } from './sanity/config';
import { getSanityImageSet } from './sanity/image';

/*
 * Satu bentuk data untuk semua media yang tampil di hero dan galeri produk,
 * baik dari Sanity maupun foto lokal, supaya komponen tidak perlu tahu asalnya.
 */

export interface MediaImageItem {
  kind: 'image';
  src: string;
  srcset?: string;
  width: number;
  height: number;
  alt: string;
  caption?: string;
  /** object-position dari hotspot Sanity, agar crop menjaga bagian penting. */
  position: string;
}

export interface MediaVideoItem {
  kind: 'video';
  src: string;
  mimeType: string;
  title: string;
  caption?: string;
  poster?: { src: string; width: number; height: number };
}

export type MediaItem = MediaImageItem | MediaVideoItem;

const FIXTURE_IMAGE = '/social-card.svg';
const fixtureMode = () => isSanityFixtureMode(import.meta.env, process.env);

/** Ukuran asli dari ref aset Sanity: image-<id>-<lebar>x<tinggi>-<format>. */
export function sanityImageDimensions(image: Pick<SanityImage, 'asset'>) {
  const match = /-(\d+)x(\d+)-[a-z0-9]+$/i.exec(image.asset?._ref ?? '');
  return match ? { width: Number(match[1]), height: Number(match[2]) } : { width: 1200, height: 900 };
}

export const hotspotPosition = (image: Pick<SanityImage, 'hotspot'>) =>
  image.hotspot ? `${Math.round(image.hotspot.x * 100)}% ${Math.round(image.hotspot.y * 100)}%` : '50% 50%';

export function imageItem(image: SanityImage, widths = [480, 768, 1200]): MediaImageItem {
  const { width, height } = sanityImageDimensions(image);
  const set = fixtureMode() ? { src: FIXTURE_IMAGE, srcset: undefined } : getSanityImageSet(image, widths);
  return {
    kind: 'image',
    src: set.src,
    srcset: set.srcset,
    width,
    height,
    alt: image.alt,
    caption: image.caption,
    position: hotspotPosition(image),
  };
}

export function videoItem(video: SanityVideo & { url: string }): MediaVideoItem {
  const poster = video.poster && !fixtureMode()
    ? { src: getSanityImageSet(video.poster as SanityImage, [1200]).src, ...sanityImageDimensions(video.poster) }
    : undefined;
  return {
    kind: 'video',
    src: video.url,
    mimeType: video.mimeType ?? 'video/mp4',
    title: video.title,
    caption: video.caption,
    poster,
  };
}

/**
 * Foto produk: foto lokal dipakai selama produk belum punya foto di Sanity
 * (atau saat mode fixture), sama seperti sebelumnya.
 */
export function productPhotos(product: Pick<ProductDocument, 'slug' | 'name' | 'images'>, locale: Locale, widths?: number[]): MediaImageItem[] {
  const local = getLocalProductPhotos(product, locale);
  if (local.length > 0 && (product.images.length === 0 || fixtureMode())) {
    return local.map((photo) => ({ kind: 'image', ...photo, position: '50% 50%' }));
  }
  return product.images.map((image) => imageItem(image, widths));
}

/** Urutan galeri: foto utama, lalu video, lalu foto lainnya. */
export function productMedia(product: ProductDocument, locale: Locale): MediaItem[] {
  const [first, ...rest] = productPhotos(product, locale);
  const videos = (product.videos ?? []).filter((video): video is SanityVideo & { url: string } => Boolean(video.url)).map(videoItem);
  return [...(first ? [first] : []), ...videos, ...rest];
}

export const HERO_SLIDE_LIMIT = 6;

export interface HeroVideo {
  /** Versi lebar 16:9 (desktop). */
  wide?: MediaVideoItem;
  /** Versi tegak 4:5 (ponsel). */
  portrait?: MediaVideoItem;
}

const withUrl = (video?: SanityVideo | null): video is SanityVideo & { url: string } => Boolean(video?.url);

/**
 * Hero video: teks hero dibuat di dalam video, jadi hero hanya berisi video.
 * Bila hanya satu versi diunggah, versi itu tampil di semua ukuran layar.
 * Tanpa video sama sekali, hero kembali ke judul dengan panel foto.
 */
export function heroVideo(hero: HomeHeroDocument): HeroVideo | null {
  const wide = withUrl(hero.video) ? videoItem(hero.video) : undefined;
  const portrait = withUrl(hero.videoPortrait) ? videoItem(hero.videoPortrait) : undefined;
  return wide || portrait ? { wide, portrait } : null;
}

/**
 * Panel foto hero (dipakai selama belum ada video): foto Hero Beranda, dan
 * bila kosong, foto pertama dari setiap produk aktif.
 */
export function heroMedia(hero: HomeHeroDocument, products: ProductDocument[], locale: Locale): MediaImageItem[] {
  const widths = [640, 960, 1280];
  if (hero.slides.length > 0) return hero.slides.slice(0, HERO_SLIDE_LIMIT).map((image) => imageItem(image, widths));

  const seen = new Set<string>();
  const fromProducts: MediaImageItem[] = [];
  for (const product of products) {
    const photo = productPhotos(product, locale, widths)[0];
    if (!photo || seen.has(photo.src)) continue;
    seen.add(photo.src);
    fromProducts.push(photo);
    if (fromProducts.length === HERO_SLIDE_LIMIT) break;
  }
  return fromProducts;
}

import { describe, expect, it } from 'vitest';
import { features } from '../../src/config/features';
import { sanityFixtures } from '../../src/data/sanity-fixtures';
import { navigation, routes } from '../../src/i18n';
import { HERO_SLIDE_LIMIT, heroMedia, heroVideo, hotspotPosition, productMedia, sanityImageDimensions } from '../../src/lib/media';
import { localizeHomeHero, localizeVideo } from '../../src/lib/sanity/localize';
import { sanitizeHomeHero, sanitizeVideos } from '../../src/lib/sanity/sanitize';
import type { ProductDocument, SanityImage, SanityVideo } from '../../src/types/sanity';

const photo = (name: string, size = '1152x864'): SanityImage => ({
  _type: 'image',
  asset: { _type: 'reference', _ref: `image-${name.padEnd(40, 'a')}-${size}-jpg` },
  alt: `Foto ${name}`,
});

const video: SanityVideo = { url: 'https://cdn.sanity.io/files/x/production/clip.mp4', mimeType: 'video/mp4', title: 'Tuna loin disortir' };
const product = (id: string, images: SanityImage[], videos: SanityVideo[] = []): ProductDocument => ({
  ...sanityFixtures.products[1],
  _id: id,
  slug: id,
  name: `Produk ${id}`,
  images,
  videos,
});

describe('media helpers', () => {
  it('reads the original size from a Sanity asset reference', () => {
    expect(sanityImageDimensions(photo('a', '720x1280'))).toEqual({ width: 720, height: 1280 });
  });

  it('turns the Sanity hotspot into an object-position', () => {
    expect(hotspotPosition({ hotspot: { x: 0.25, y: 0.7, width: 1, height: 1 } })).toBe('25% 70%');
    expect(hotspotPosition({})).toBe('50% 50%');
  });

  it('orders the product gallery as first photo, videos, then the other photos', () => {
    const items = productMedia(product('p', [photo('one'), photo('two')], [video]), 'id');
    expect(items.map((item) => item.kind)).toEqual(['image', 'video', 'image']);
    expect(items[1]).toMatchObject({ kind: 'video', src: video.url, title: video.title });
  });
});

describe('home hero media', () => {
  const products = [product('a', [photo('a1'), photo('a2')]), product('b', [photo('b1')]), product('c', [])];

  it('falls back to the first photo of each product when the hero is empty', () => {
    const items = heroMedia({ slides: [], video: null }, products, 'id');
    expect(items).toHaveLength(2);
    expect(items.every((item) => item.kind === 'image')).toBe(true);
    expect(items[0].kind === 'image' && items[0].alt).toBe('Foto a1');
  });

  it('prefers the hero slides, capped at the slide limit', () => {
    const slides = Array.from({ length: HERO_SLIDE_LIMIT + 2 }, (_, index) => photo(`s${index}`));
    expect(heroMedia({ slides, video: null }, products, 'id')).toHaveLength(HERO_SLIDE_LIMIT);
  });

  it('keeps the photo panel photos-only, even when a video is set', () => {
    const items = heroMedia({ slides: [photo('s')], video }, products, 'id');
    expect(items.every((item) => item.kind === 'image')).toBe(true);
  });
});

describe('home hero video', () => {
  const portrait: SanityVideo = { ...video, url: 'https://cdn.sanity.io/files/x/production/tegak.mp4', title: 'Versi tegak' };

  it('is empty without any uploaded video, so the photo hero is used', () => {
    expect(heroVideo({ slides: [], video: null, videoPortrait: null })).toBeNull();
    expect(heroVideo({ slides: [], video: { title: 'Tanpa file' } })).toBeNull();
  });

  it('returns both versions when both are uploaded', () => {
    expect(heroVideo({ slides: [], video, videoPortrait: portrait })).toEqual({
      wide: expect.objectContaining({ kind: 'video', src: video.url }),
      portrait: expect.objectContaining({ kind: 'video', src: portrait.url }),
    });
  });

  it('keeps a single version so it can show on every screen', () => {
    expect(heroVideo({ slides: [], video })).toEqual({ wide: expect.objectContaining({ src: video.url }), portrait: undefined });
    expect(heroVideo({ slides: [], videoPortrait: portrait })).toEqual({ wide: undefined, portrait: expect.objectContaining({ src: portrait.url }) });
  });
});

describe('video sanitizing and localizing', () => {
  it('drops videos without an uploaded file and posters without a file', () => {
    const clean = sanitizeVideos([
      { title: 'Tanpa file' },
      { ...video, poster: { _type: 'image' } as unknown as SanityImage },
    ]);
    expect(clean).toHaveLength(1);
    expect(clean[0].poster).toBeUndefined();
  });

  it('treats a missing hero document as empty', () => {
    expect(sanitizeHomeHero(null)).toEqual({ slides: [], video: null, videoPortrait: null });
  });

  it('uses the English title and caption when filled', () => {
    expect(localizeVideo({ ...video, titleEn: 'Sorting tuna loins', captionEn: '' }, 'en').title).toBe('Sorting tuna loins');
    expect(localizeVideo({ ...video, titleEn: '' }, 'en').title).toBe(video.title);
    const hero = localizeHomeHero({ slides: [{ ...photo('s'), altEn: 'Tuna loin' }], video: null }, 'en');
    expect(hero.slides[0].alt).toBe('Tuna loin');
  });
});

describe('news feature switch', () => {
  it('keeps News out of the menu while the feature is off', () => {
    const hrefs = [...navigation.id, ...navigation.en].map((item) => item.href);
    const newsHrefs = Object.values(routes.news) as string[];
    expect(newsHrefs.some((href) => hrefs.includes(href))).toBe(features.news);
  });
});

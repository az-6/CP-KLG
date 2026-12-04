import groq from 'groq';
import { sanityFixtures } from '../../data/sanity-fixtures';
import type { Locale } from '../../i18n';
import type { HomeHeroDocument } from '../../types/sanity';
import { sanityClient } from './client';
import { isSanityFixtureMode } from './config';
import { localizeHomeHero } from './localize';
import { sanitizeHomeHero } from './sanitize';
import { VIDEO_PROJECTION } from './video';

export const HOME_HERO_QUERY = groq`*[_type == "homeHero" && _id == "homeHero"][0]{
  slides,
  "video": video{ ${VIDEO_PROJECTION} },
  "videoPortrait": videoPortrait{ ${VIDEO_PROJECTION} }
}`;

/** Media panel hero beranda. Dokumen yang belum dibuat di Studio berarti kosong. */
export async function getHomeHero(locale: Locale = 'id'): Promise<HomeHeroDocument> {
  const hero = isSanityFixtureMode(import.meta.env, process.env)
    ? sanityFixtures.homeHero
    : await sanityClient.fetch<Partial<HomeHeroDocument> | null>(HOME_HERO_QUERY);
  return localizeHomeHero(sanitizeHomeHero(hero), locale);
}

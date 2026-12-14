import type { OceanSettings } from '../../studio/ocean-models';
import type { PortableTextBlock } from '@portabletext/types';

export interface SanityImage {
  _type: 'image';
  asset: { _ref: string; _type: 'reference' };
  alt: string;
  caption?: string;
  /** Versi Inggris (opsional); kosong berarti memakai teks Bahasa Indonesia. */
  altEn?: string;
  captionEn?: string;
  crop?: { top: number; bottom: number; left: number; right: number };
  hotspot?: { x: number; y: number; height: number; width: number };
}

/** Video Sanity (tipe `videoFile`); URL dan mime diambil dari aset lewat GROQ. */
export interface SanityVideo {
  url?: string;
  mimeType?: string;
  title: string;
  caption?: string;
  titleEn?: string;
  captionEn?: string;
  poster?: Omit<SanityImage, 'alt'> & { alt?: string };
}

export interface HomeHeroDocument {
  slides: SanityImage[];
  /** Video lebar (16:9) untuk desktop; teks hero dibuat di dalam video. */
  video?: SanityVideo | null;
  /** Video tegak (4:5) untuk ponsel; kosong berarti ponsel memakai video lebar. */
  videoPortrait?: SanityVideo | null;
}

export interface SeoFields {
  title?: string;
  description?: string;
  socialImage?: SanityImage;
}

export type PortableBody = Array<PortableTextBlock | SanityImage>;

export interface ProductCategoryDocument {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  order: number;
  isActive: boolean;
  en?: { name?: string; description?: string };
}

export interface ProductDocument {
  ocean?: OceanSettings | null;
  _id: string;
  name: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  scientificName?: string;
  excerpt: string;
  description: PortableBody;
  images: SanityImage[];
  showcaseImage?: SanityImage;
  videos?: SanityVideo[];
  sizes?: string[];
  forms?: string[];
  condition?: string[];
  packaging?: string[];
  volume?: string;
  availabilityStatus: 'Tersedia berdasarkan konfirmasi' | 'Musiman' | 'Tidak ditampilkan';
  order: number;
  isActive: boolean;
  seo?: SeoFields;
  en?: {
    name?: string;
    excerpt?: string;
    description?: PortableBody;
    sizes?: string[];
    forms?: string[];
    condition?: string[];
    packaging?: string[];
    volume?: string;
    seo?: SeoFields;
  };
}

export interface NewsDocument {
  _id: string;
  title: string;
  slug: string;
  publishedAt: string;
  _updatedAt: string;
  excerpt: string;
  coverImage: SanityImage;
  body: PortableBody;
  seo?: SeoFields;
  isActive: boolean;
  en?: { title?: string; excerpt?: string; body?: PortableBody; seo?: SeoFields };
}

export interface PartnerDocument {
  _id: string;
  name: string;
  logo: SanityImage;
  order: number;
  isActive: boolean;
}

export type DocumentationType = 'process' | 'facility' | 'team' | 'fleet' | 'activity';

export interface OperationalMediaDocument {
  _id: string;
  title: string;
  image?: SanityImage;
  video?: SanityVideo;
  documentationType: DocumentationType;
  order: number;
  isActive: boolean;
}

export interface CredentialDocument {
  _id: string;
  name: string;
  description: string;
  previewImage: SanityImage;
  order: number;
  isActive: boolean;
  en?: { name?: string; description?: string };
}

export interface CompanyFactDocument {
  _id: string;
  label: string;
  value: string;
  description?: string;
  placement: 'home' | 'about';
  order: number;
  isActive: boolean;
  en?: { label?: string; value?: string; description?: string };
}

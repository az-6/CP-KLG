import { defineArrayMember, defineField, defineType } from 'sanity';

const VIDEO_TIPS =
  'Teks hero (nama perusahaan, slogan) dibuat langsung di dalam video, karena website tidak menumpuk teks di atasnya. Video tampil utuh tanpa dipotong. Simpan teks agak ke tengah, jauh dari tepi. MP4 (H.264), tanpa suara, durasi sekitar 10 sampai 30 detik, idealnya di bawah 15 MB. Isi gambar sampul: tampil sebelum video dimuat dan untuk pengunjung mode hemat data.';

/**
 * Video hero dimatikan dulu (2026-12-04), jadi kolomnya disembunyikan agar
 * staf tidak mengunggah video yang tidak tampil. Samakan dengan
 * features.heroVideo di src/config/features.ts.
 */
const HERO_VIDEO_HIDDEN = true;

/** Satu dokumen saja: media hero beranda. */
export const homeHero = defineType({
  name: 'homeHero',
  title: 'Hero Beranda',
  type: 'document',
  fields: [
    defineField({
      name: 'video',
      title: 'Video lebar (desktop)',
      hidden: HERO_VIDEO_HIDDEN,
      description: `Ukuran 1920 × 1080 (16:9), untuk layar laptop dan tablet. Bila diisi, hero beranda hanya berisi video selebar layar. ${VIDEO_TIPS}`,
      type: 'videoFile',
    }),
    defineField({
      name: 'videoPortrait',
      title: 'Video tegak (ponsel)',
      hidden: HERO_VIDEO_HIDDEN,
      description:
        'Ukuran 1080 × 1350 (4:5), versi tegak dari video yang sama untuk ponsel, dengan teks yang ditata ulang agar terbaca di layar kecil. Bila kosong, ponsel memakai video lebar (tampil sebagai pita pendek, teks lebih kecil).',
      type: 'videoFile',
    }),
    defineField({
      name: 'slides',
      title: 'Foto bergantian',
      description:
        'Foto yang bergantian di samping judul beranda (maksimal 6). Atur titik fokus (hotspot) agar bagian penting tidak terpotong. Bila kosong, website memakai foto pertama setiap produk.',
      type: 'array',
      of: [defineArrayMember({ type: 'imageWithAlt' })],
      validation: (rule) => rule.max(6),
    }),
  ],
  preview: { prepare: () => ({ title: 'Hero Beranda' }) },
});

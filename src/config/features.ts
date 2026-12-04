/**
 * Saklar fitur website.
 *
 * news: Berita disembunyikan sejak 2026-12-02 karena jarang diperbarui.
 * Untuk menampilkannya lagi: ubah ke `true`, lalu tampilkan kembali menu
 * Berita di Studio (hapus 'news' dari HIDDEN_TYPES di studio/structure.ts).
 * Halaman, menu, footer, beranda, sitemap, dan redirect mengikuti saklar ini.
 *
 * heroVideo dan heroPhotos: hero beranda kembali teks saja (keputusan
 * pemilik 2026-12-04), tanpa video maupun panel foto. Untuk menyalakan
 * salah satunya: ubah ke `true`, lalu tampilkan lagi menu Hero Beranda di
 * Studio (SHOW_HOME_HERO di studio/structure.ts) dan, untuk video, kolom
 * videonya (HERO_VIDEO_HIDDEN di studio/schemaTypes/documents/homeHero.ts).
 * Video, bila menyala, lebih diutamakan daripada foto.
 */
export const features = {
  news: false,
  heroVideo: false,
  heroPhotos: false,
} as const;

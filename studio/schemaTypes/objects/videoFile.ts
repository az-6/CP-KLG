import { defineField, defineType } from 'sanity';

/**
 * Video pendek untuk produk dan hero beranda. Video diputar otomatis tanpa
 * suara di website, jadi file harus kecil agar ringan dibuka dari ponsel.
 */
export const videoFile = defineType({
  name: 'videoFile',
  title: 'Video',
  type: 'file',
  description: 'Format MP4. Durasi maksimal sekitar 30 detik, ukuran idealnya di bawah 15 MB. Video diputar otomatis tanpa suara.',
  options: { accept: 'video/mp4,video/webm' },
  fields: [
    defineField({
      name: 'title',
      title: 'Judul video',
      description: 'Dibacakan untuk pengguna pembaca layar, misalnya "Tuna loin disortir di meja penanganan".',
      type: 'string',
      validation: (rule) => rule.required().min(5),
    }),
    defineField({
      name: 'poster',
      title: 'Gambar sampul (opsional)',
      description: 'Ditampilkan sebelum video dimuat dan untuk pengunjung yang memakai mode hemat data.',
      type: 'image',
      options: { hotspot: true },
    }),
    defineField({ name: 'caption', title: 'Keterangan', type: 'string' }),
    defineField({ name: 'titleEn', title: 'Judul video (English)', type: 'string' }),
    defineField({ name: 'captionEn', title: 'Keterangan (English)', type: 'string' }),
  ],
  validation: (rule) =>
    rule.custom((value: { asset?: { _ref?: string } } | undefined) =>
      value && !value.asset?._ref ? 'Pilih file video terlebih dahulu.' : true),
});

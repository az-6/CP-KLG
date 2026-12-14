import { defineArrayMember, defineField, defineType } from 'sanity';
import { models, resolveModel } from '../../ocean-models';
import { englishGroup } from '../objects/english';
import { englishContentField } from '../objects/portableContent';

const stringListField = (name: 'sizes' | 'forms' | 'condition' | 'packaging', title: string) => defineField({
  name,
  title,
  type: 'array',
  of: [defineArrayMember({ type: 'string' })],
});

export const product = defineType({
  name: 'product',
  title: 'Produk',
  type: 'document',
  fields: [
    defineField({ name: 'name', title: 'Nama produk', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'slug', title: 'Slug', type: 'slug', options: { source: 'name', maxLength: 96 }, validation: (rule) => rule.required() }),
    defineField({ name: 'category', title: 'Kategori', type: 'reference', to: [{ type: 'productCategory' }], options: { filter: 'isActive == true' }, validation: (rule) => rule.required() }),
    defineField({ name: 'scientificName', title: 'Nama ilmiah', type: 'string' }),
    defineField({ name: 'excerpt', title: 'Ringkasan', type: 'text', rows: 3, validation: (rule) => rule.required().min(30).max(240) }),
    defineField({ name: 'description', title: 'Deskripsi lengkap', type: 'portableContent', validation: (rule) => rule.required() }),
    defineField({ name: 'images', title: 'Foto produk', type: 'array', of: [defineArrayMember({ type: 'imageWithAlt' })], validation: (rule) => rule.required().min(1) }),
    defineField({
      name: 'showcaseImage',
      title: 'Potongan foto untuk beranda',
      description: 'Opsional. Unggah PNG atau WebP transparan berisi satu produk utuh. Foto galeri di atas tetap dipakai pada halaman produk.',
      type: 'imageWithAlt',
    }),
    defineField({
      name: 'ocean',
      title: 'Ekosistem beranda',
      description: 'Hewan mengarah ke halaman produk ini. Produk dan kategorinya harus aktif. Perubahan tampil setelah website dibangun ulang.',
      type: 'object',
      options: { collapsible: true, collapsed: true },
      fields: [
        defineField({ name: 'enabled', title: 'Tampilkan hewan', type: 'boolean', initialValue: true }),
        defineField({
          name: 'model', type: 'string', title: 'Model hewan',
          description: 'Kosongkan untuk mencocokkan slug otomatis. Untuk slug baru, pilih model yang sesuai.',
          options: { list: [{ value: 'auto', title: 'Otomatis dari slug' }, ...models.map(({ value, title }) => ({ value, title }))] },
          hidden: ({ parent }) => parent?.enabled === false,
        }),
        defineField({
          name: 'habitat', type: 'string', title: 'Habitat',
          description: 'Udang, kepiting, dan lobster selalu berada di pasir.',
          options: { list: [
            { value: 'auto', title: 'Otomatis sesuai model' }, { value: 'open', title: 'Laut terbuka' },
            { value: 'surface', title: 'Dekat permukaan' }, { value: 'reef', title: 'Mendekati terumbu' },
          ] },
          hidden: ({ parent, document }) => parent?.enabled === false ||
            resolveModel((document?.slug as { current?: string })?.current ?? '', parent?.model)?.habitat === 'sand',
        }),
        defineField({
          name: 'count', type: 'number', title: 'Jumlah hewan (1–3)', initialValue: 1,
          validation: rule => rule.integer().min(1).max(3),
          hidden: ({ parent }) => parent?.enabled === false,
        }),
      ],
    }),
    defineField({
      name: 'videos',
      title: 'Video produk',
      description: 'Opsional. Video tampil setelah foto pertama di galeri produk dan diputar otomatis tanpa suara.',
      type: 'array',
      of: [defineArrayMember({ type: 'videoFile' })],
      validation: (rule) => rule.max(4),
    }),
    stringListField('sizes', 'Ukuran / grade'),
    stringListField('forms', 'Bentuk produk'),
    stringListField('condition', 'Kondisi'),
    stringListField('packaging', 'Pengemasan'),
    defineField({ name: 'volume', title: 'Volume', type: 'string' }),
    defineField({
      name: 'availabilityStatus',
      title: 'Status ketersediaan',
      type: 'string',
      options: { list: ['Tersedia berdasarkan konfirmasi', 'Musiman', 'Tidak ditampilkan'] },
      initialValue: 'Tersedia berdasarkan konfirmasi',
      validation: (rule) => rule.required(),
    }),
    defineField({ name: 'order', title: 'Urutan', type: 'number', initialValue: 0, validation: (rule) => rule.required().integer().min(0) }),
    defineField({ name: 'isActive', title: 'Tampilkan di website', type: 'boolean', initialValue: true, validation: (rule) => rule.required() }),
    defineField({ name: 'seo', title: 'SEO', type: 'seoFields' }),
    englishGroup([
      defineField({ name: 'name', title: 'Product name', type: 'string' }),
      defineField({ name: 'excerpt', title: 'Summary', type: 'text', rows: 3, validation: (rule) => rule.max(240) }),
      englishContentField('description', 'Full description'),
      defineField({ name: 'sizes', title: 'Size / grade', type: 'array', of: [defineArrayMember({ type: 'string' })] }),
      defineField({ name: 'forms', title: 'Product form', type: 'array', of: [defineArrayMember({ type: 'string' })] }),
      defineField({ name: 'condition', title: 'Condition', type: 'array', of: [defineArrayMember({ type: 'string' })] }),
      defineField({ name: 'packaging', title: 'Packing', type: 'array', of: [defineArrayMember({ type: 'string' })] }),
      defineField({ name: 'volume', title: 'Volume', type: 'string' }),
      defineField({ name: 'seo', title: 'SEO', type: 'seoFields' }),
    ]),
  ],
});

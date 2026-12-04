import type { StructureResolver } from 'sanity/structure';

/*
 * Berita disembunyikan dari daftar Studio selama fitur berita di website
 * dimatikan (lihat src/config/features.ts). Skemanya tetap terdaftar, jadi
 * cukup hapus "news" dari HIDDEN_TYPES untuk menampilkannya lagi.
 */
const HIDDEN_TYPES = new Set(['news', 'homeHero']);

/*
 * Hero Beranda disembunyikan selama hero website teks saja (video dan foto
 * dimatikan di src/config/features.ts sejak 2026-12-04). Isi dokumennya
 * tetap tersimpan; ubah ke true untuk menampilkannya lagi.
 */
const SHOW_HOME_HERO = false;

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Konten')
    .items([
      ...(SHOW_HOME_HERO
        ? [
            S.listItem()
              .title('Hero Beranda')
              .id('homeHero')
              .child(S.document().schemaType('homeHero').documentId('homeHero')),
            S.divider(),
          ]
        : []),
      ...S.documentTypeListItems().filter((item) => !HIDDEN_TYPES.has(item.getId() ?? '')),
    ]);

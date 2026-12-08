# Panduan Editor Sanity

Panduan ini ditujukan untuk staf yang mengelola konten publik PT Katalis Lintas Global. Website tetap merupakan company profile.

## Prinsip keamanan

Semua konten dan aset pada dataset publik dapat diakses melalui internet. Jangan unggah data pribadi, tanda tangan, kontrak, dokumen internal, nomor identitas, informasi rekening, atau berkas legalitas yang belum disetujui untuk publik.

Gunakan hanya foto, nama mitra, fakta perusahaan, dan dokumen yang sudah mendapat persetujuan internal. Jangan menulis harga, stok, kapasitas, sertifikasi, nama ilmiah, atau wilayah distribusi tanpa sumber resmi.

## Masuk dan mengenali menu

1. Buka alamat Sanity Studio perusahaan yang diberikan Administrator.
2. Masuk memakai akun yang telah diundang.
3. Pilih kelompok konten: **Hero Beranda**, **Mitra Kerja**, **Kategori Produk**, **Produk**, **Dokumentasi Operasional**, **Legalitas & Sertifikasi**, atau **Fakta Perusahaan**.
4. Buat dokumen baru dengan tombol **Create/New**, atau buka dokumen yang sudah ada untuk mengubahnya.

## Hero Beranda

Hero beranda diatur dari menu **Hero Beranda** (hanya ada satu dokumen).

> **Hero beranda sedang teks saja (keputusan 2026-12-04).** Video dan foto bergantian sama-sama dimatikan, dan menu **Hero Beranda** disembunyikan dari Studio. Isi yang sudah tersimpan tidak hilang. Untuk menyalakannya lagi, minta pengembang mengubah saklar `heroPhotos` dan/atau `heroVideo` di `src/config/features.ts`, `SHOW_HOME_HERO` di `studio/structure.ts`, dan untuk video `HERO_VIDEO_HIDDEN` di `studio/schemaTypes/documents/homeHero.ts`. Panduan di bawah berlaku setelah dinyalakan.

Ada dua keadaan:

- **Dengan video (keputusan 2026-12-03):** hero hanya berisi video selebar layar. Website tidak menulis judul atau teks apa pun di atas video, jadi nama perusahaan, slogan, dan teks lain harus dibuat langsung di dalam video saat diedit. Di bawah video selalu ada tombol **Jadwalkan Pertemuan** dan **Lihat Produk Kami**.
- **Tanpa video:** hero menampilkan judul beranda dengan panel foto bergantian di sampingnya, seperti sebelumnya.

### Mengunggah video hero

1. **Video lebar (desktop):** ukuran 1920 × 1080 (16:9). Tampil di laptop dan tablet.
2. **Video tegak (ponsel):** ukuran 1080 × 1350 (4:5). Isinya sama dengan versi lebar, tapi teksnya ditata ulang agar terbaca di layar ponsel. Bila dikosongkan, ponsel memakai video lebar, yang tampil sebagai pita pendek dengan teks kecil.
3. Video tidak pernah dipotong. Bila ukurannya tidak pas, sisa bingkainya diisi biru tua. Tetap simpan teks agak ke tengah, jauh dari tepi.
4. Format MP4 (H.264), tanpa suara (video selalu diputar tanpa suara), durasi sekitar 10 sampai 30 detik, idealnya di bawah 15 MB per versi.
5. Isi **Judul video**. Judul ini dibacakan pembaca layar, jadi tuliskan isi video beserta teks yang muncul di dalamnya.
6. Unggah **Gambar sampul** (frame dari video, termasuk teksnya). Gambar ini tampil sebelum video dimuat dan untuk pengunjung yang mematikan animasi atau memakai mode hemat data.
7. Teks di dalam video tidak bisa diterjemahkan, jadi versi bahasa Inggris situs memakai video yang sama.

### Foto bergantian (selama belum ada video)

1. Pada **Foto bergantian**, unggah sampai 6 foto produk. Foto berganti otomatis kira-kira setiap 5 detik.
2. Panel memotong foto menjadi bingkai 4:3 (di ponsel 3:2). Klik foto, lalu atur **hotspot** (titik fokus) pada bagian ikan agar bagian penting tidak terpotong.
3. Isi teks alternatif yang menjelaskan isi foto, misalnya "Tuna loin segar di meja penanganan".
4. Bila **Foto bergantian** dikosongkan, website otomatis memakai foto pertama dari setiap produk aktif.

## Membuat berita

Menu Berita saat ini disembunyikan dan halaman berita tidak tampil di website (keputusan 2026-12-02). Untuk mengaktifkannya kembali, minta pengembang mengubah saklar `news` di `src/config/features.ts` dan menampilkan lagi menu Berita di `studio/structure.ts`. Langkah di bawah berlaku setelah berita diaktifkan.

1. Pilih **Berita**, lalu buat dokumen baru.
2. Isi **Title/Judul** dengan judul yang spesifik dan faktual.
3. Pada **Slug**, gunakan tombol **Generate**. Jangan mengubah slug berita yang sudah terbit tanpa koordinasi karena URL lama akan hilang.
4. Isi tanggal publikasi dan ringkasan 40–240 karakter.
5. Unggah gambar cover. Isi teks alternatif yang menjelaskan isi gambar, misalnya: “Tim Katalis memeriksa kemasan ikan di area kerja”. Hindari teks seperti “foto” atau nama file saja.
6. Isi badan artikel. Gambar dapat ditambahkan di antara paragraf; setiap gambar wajib memiliki teks alternatif dan keterangan bila diperlukan.
7. Isi bagian SEO jika judul atau deskripsi khusus dibutuhkan. Gunakan judul maksimal sekitar 60 karakter dan deskripsi maksimal sekitar 160 karakter.
8. Periksa ejaan, fakta, tanggal, foto, dan izin publikasi sebelum memilih **Publish**.

## Produk dan kategori

1. Buat atau pilih kategori aktif terlebih dahulu.
2. Isi nama, slug, ringkasan, deskripsi, dan minimal satu foto produk resmi.
3. Isi spesifikasi hanya bila datanya disetujui. Kolom kosong tidak akan ditampilkan di website.
4. Aktifkan **isActive** hanya untuk produk yang boleh tampil.
5. **Foto:** foto pertama dipakai di kartu produk dan sebagai foto utama. Di halaman detail, semua foto tampil utuh dalam bingkai yang sama (4:3), jadi foto tegak (portrait) maupun mendatar (landscape) tetap rapi. Foto mendatar mengisi bingkai paling penuh.
6. **Video produk (opsional, maksimal 4):** unggah file MP4, durasi sekitar 10 sampai 30 detik, ukuran idealnya di bawah 15 MB. Video diputar otomatis tanpa suara saat terlihat, jadi jangan mengandalkan suara. Isi **Judul video** (dibacakan untuk pembaca layar) dan, bila ada, **Gambar sampul**. Video tampil setelah foto pertama di galeri produk.
7. Video dari HP biasanya besar. Kecilkan dulu sebelum diunggah, misalnya dengan aplikasi kompres video di HP atau HandBrake di komputer (preset "Fast 720p30"). Video kecil lebih cepat dibuka dari ponsel dan lebih hemat kuota Sanity.
8. Publikasikan kategori sebelum produk yang merujuk kategori tersebut.

## Mitra, dokumentasi, fakta, dan legalitas

- **Mitra Kerja:** unggah logo resmi dan isi nama serta urutannya. Logo tampil sebagai gambar dan tidak dapat diklik.
- **Dokumentasi Operasional:** pilih tipe yang tepat—process, facility, team, fleet, atau activity—karena tipe menentukan halaman tempat foto muncul.
- Isi **Foto** atau **Video dokumentasi**. Bila keduanya diisi dalam satu entri, foto menjadi sampul video. Buat entri terpisah untuk menampilkan keduanya. Pilih **Proses** untuk pemeriksaan mutu, pengemasan, atau pengiriman dan **Fasilitas** untuk penyimpanan dingin. Beranda dan halaman produk menampilkan hingga dua entri sebagai pratinjau. Halaman **Mutu & Proses** menampilkan seluruh dokumentasi proses dan fasilitas yang aktif. Gunakan klip aksi tanpa narasi dan jelaskan aksinya di kolom **Keterangan**. Video diputar oleh pengunjung.
- Untuk mengganti gambar produk yang muncul di beranda, buka **Produk → Potongan foto untuk beranda**. Unggah PNG atau WebP transparan berisi satu loin utuh, dengan bentuk, warna, dan kemasan asli. Isi teks alternatifnya. Foto produk di galeri dikelola lewat **Foto produk**.
- **Fakta Perusahaan:** pilih penempatan Beranda atau Tentang Kami. Jangan memasukkan angka atau klaim yang belum disahkan.
- **Legalitas & Sertifikasi:** unggah hanya gambar pratinjau publik. Jangan mengunggah PDF, tanda tangan, kontrak, atau dokumen internal.

## Versi Bahasa Inggris

Website punya versi Bahasa Inggris di alamat `/en/` (misalnya `/en/products` dan `/en/news`). Teksnya diambil dari grup **English (opsional)** yang ada di bagian bawah setiap Produk, Kategori Produk, Berita, Fakta Perusahaan, dan Legalitas & Sertifikasi.

1. Isi dulu semua kolom Bahasa Indonesia seperti biasa; kolom itu tetap wajib.
2. Buka grup **English (opsional)**, lalu isi terjemahannya: nama, ringkasan, deskripsi atau isi berita, dan spesifikasi bila ada.
3. Untuk setiap gambar, isi juga **Teks alternatif (English)** dan, bila ada, **Keterangan (English)**.
4. Kolom English yang dibiarkan kosong otomatis memakai teks Bahasa Indonesia di halaman Inggris. Website tidak akan kosong, tetapi halaman Inggris jadi bercampur bahasa; usahakan semua kolom diisi sebelum Publish.
5. Slug dan foto dipakai bersama oleh kedua bahasa, jadi tidak perlu dibuat dua kali.
6. Status ketersediaan dan label halaman (misalnya "Kategori", "Ukuran / grade") diterjemahkan otomatis oleh website.

## Setelah Publish

1. Publish memicu build website otomatis. Perubahan tidak muncul seketika; tunggu sampai deployment Vercel selesai.
2. Buka URL publik dan periksa halaman terkait, gambar, teks alternatif, tampilan ponsel, serta tautannya.
3. Jika konten salah, perbaiki lalu Publish lagi.
4. Untuk menarik konten, gunakan **Unpublish**. Tunggu deployment berikutnya, lalu pastikan URL atau bagian tersebut sudah hilang.
5. Jika perubahan belum tampil atau deployment gagal, jangan membuat banyak publish berulang. Catat judul dokumen dan waktu Publish, lalu hubungi Administrator website untuk memeriksa log webhook dan deployment.

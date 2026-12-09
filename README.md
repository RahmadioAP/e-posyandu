# E-Posyandu

Aplikasi pencatatan Posyandu untuk kader dan warga (ibu hamil dan ibu balita).

- **Frontend:** React + Vite (`src/`)
- **Backend:** Node.js + Express (`server/`)
- **Database:** MySQL

## Halaman

| Alamat | Isi |
|---|---|
| `/` | Landing page |
| `/login`, `/register` | Login dan registrasi warga |
| `/warga` | Beranda, jadwal, profil, perkembangan kehamilan dan anak. Tambahkan `?peran=hamil`, `?peran=balita`, atau `?peran=both` untuk melihat tiap varian. |
| `/kader/login`, `/kader/daftar` | Login dan pendaftaran kader |
| `/kader` | Dashboard kader: data ibu hamil, balita, riwayat pemeriksaan, laporan |

## Menjalankan di komputer sendiri

Butuh **Node.js 22.9 atau lebih baru** dan **MySQL 8**. MySQL bawaan Laragon sudah cukup.

1. Pasang dependensi:
   ```
   npm install
   ```
2. Salin `.env.example` menjadi `.env`, lalu sesuaikan koneksi MySQL. Nilai bawaannya cocok untuk Laragon: user `root` tanpa kata sandi.
3. Buat database dan tabel:
   ```
   npm run db:migrate
   ```
4. Isi data contoh (opsional; hanya berjalan bila database masih kosong):
   ```
   npm run db:seed
   ```
5. Jalankan backend dan frontend di dua terminal terpisah:
   ```
   npm run server
   npm run dev
   ```
   Buka http://localhost:5173. Permintaan ke `/api` diteruskan otomatis ke backend di port 3001. Cek koneksi di http://localhost:5173/api/health.

## Mengubah struktur database

Buat file SQL baru di `server/migrations/` dengan nomor berikutnya, misalnya `002_tambah_kolom.sql`, lalu jalankan `npm run db:migrate`.

Jangan mengubah file migrasi yang sudah pernah dijalankan. Skrip hanya menjalankan file yang belum tercatat di tabel `migrasi`.

## Catatan

- File `.env` berisi kata sandi database dan tidak ikut di-commit.
- `npm run db:seed` menolak berjalan bila `NODE_ENV=production`, supaya data contoh tidak masuk ke database sungguhan.

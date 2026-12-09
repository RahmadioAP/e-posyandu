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
| `/warga` | Beranda, jadwal, profil, perkembangan kehamilan dan anak. Menu mengikuti peran yang dipilih saat registrasi (hamil, balita, atau keduanya). Wajib login sebagai warga. |
| `/kader/login`, `/kader/daftar` | Login dan pendaftaran kader |
| `/kader` | Dashboard kader: data ibu hamil, balita, riwayat pemeriksaan, laporan. Wajib login sebagai kader yang sudah disetujui. |
| `/kader/persetujuan` | Persetujuan pendaftaran kader baru, khusus kader koordinator |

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

## Akun dan login

- **Warga** mendaftar sendiri di `/register` dengan NIK, lalu masuk dengan NIK dan kata sandi.
- **Kader** mendaftar di `/kader/daftar` dengan Kode Posyandu. Akunnya berstatus *menunggu* sampai disetujui kader koordinator di menu **Persetujuan Kader**.
- Kata sandi disimpan sebagai hash `scrypt`. Sesi login disimpan di tabel `sesi` dan dikirim lewat cookie `httpOnly`.
- Setelah 5 kali gagal login untuk akun yang sama, login dikunci 15 menit.

Akun contoh dari `npm run db:seed` (kata sandinya ada di `server/seed.js`, konstanta `DEMO_SANDI`):

| Peran | Login |
|---|---|
| Kader koordinator | `koordinator@example.com` |
| Kader | `kader@example.com` |
| Kader menunggu persetujuan | `pendaftar@example.com` |
| Warga (hamil dan balita) | NIK `3201145209980002` |

Kode Posyandu contoh: `SUKAMAJU-04`.

## Status pemeriksaan otomatis

Setiap pemeriksaan dinilai otomatis oleh server (`server/risiko.js`). Hasilnya **Sehat**, **Perlu Pembinaan**, atau **Perlu Pantauan**.

| Peserta | Perlu Pantauan | Perlu Pembinaan |
|---|---|---|
| Ibu hamil | Tensi ≥ 140/90, LILA < 23 cm, atau Hb < 11 g/dL | LILA 23–23,4 cm, atau berat naik < 1 kg/bulan (setelah trimester 1) |
| Balita (metode KMS N/T) | Berat tidak naik 2 kunjungan berturut-turut (2T) | Berat tidak naik dari kunjungan sebelumnya (T) |

Kalau satu pemeriksaan diubah, pemeriksaan sesudahnya ikut dinilai ulang. Status gizi dan stunting berbasis z-score WHO belum dihitung.

Jalankan tes aturan ini dengan `npm test`.

## Mengubah struktur database

Buat file SQL baru di `server/migrations/` dengan nomor berikutnya, misalnya `002_tambah_kolom.sql`, lalu jalankan `npm run db:migrate`.

Jangan mengubah file migrasi yang sudah pernah dijalankan. Skrip hanya menjalankan file yang belum tercatat di tabel `migrasi`.

## Catatan

- File `.env` berisi kata sandi database dan tidak ikut di-commit.
- `npm run db:seed` menolak berjalan bila `NODE_ENV=production`, supaya data contoh tidak masuk ke database sungguhan.

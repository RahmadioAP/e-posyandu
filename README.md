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
| `/kader/agenda` | Agenda kegiatan Posyandu. Agenda tampil di beranda kader dan di halaman Jadwal warga sesuai sasarannya (semua warga, ibu balita, atau ibu hamil). |
| `/kader/persetujuan` | Kelola Kader (khusus koordinator): persetujuan kader baru, atur ulang sandi, nonaktifkan kader, kontak bidan pembina, dan riwayat aktivitas |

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
- **Kader** mendaftar di `/kader/daftar` dengan Kode Posyandu. Akunnya berstatus *menunggu* sampai disetujui kader koordinator di menu **Kelola Kader**.
- Kata sandi disimpan sebagai hash `scrypt`. Sesi login disimpan di tabel `sesi` dan dikirim lewat cookie `httpOnly`.
- Setelah 5 kali gagal login untuk akun yang sama, login dikunci 15 menit.
- Kader dan warga bisa mengganti kata sandinya sendiri: kader lewat menu nama di pojok kanan atas, warga di halaman Profil.
- **Lupa kata sandi.** Aplikasi tidak memakai email atau SMS. Pengaturan ulang dilakukan petugas:
  - Sandi warga diatur ulang oleh kader, dari detail ibu atau detail balita, setelah identitasnya dicocokkan dengan KTP atau Buku KIA.
  - Sandi kader diatur ulang oleh koordinator di menu **Kelola Kader**. Di menu yang sama, koordinator bisa menonaktifkan kader yang berhenti; riwayat pemeriksaannya tetap tersimpan.
- **Tanya Bidan**: koordinator mengisi nama dan nomor WhatsApp bidan pembina di **Kelola Kader**. Tombol Tanya Bidan di Beranda kader dan di halaman Perkembangan warga membuka WhatsApp ke nomor itu. Selama kontak kosong, tombolnya disembunyikan.
- **Riwayat aktivitas**: atur ulang sandi (kader dan warga), persetujuan dan status kader, perubahan kontak bidan, serta penghapusan data ibu, balita, dan agenda dicatat di tabel `log_aktivitas` beserta pelaku dan waktunya. Koordinator melihatnya di **Kelola Kader**. Kata sandi tidak pernah dicatat.

  Sistem membuat kata sandi sementara yang hanya ditampilkan sekali. Pemilik akun wajib menggantinya saat masuk, dan semua sesi lamanya dikeluarkan.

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
| Balita (z-score WHO) | BB/U < −3 SD (sangat kurang), TB/U < −3 SD (sangat pendek), BB/TB < −3 SD (gizi buruk) atau > +3 SD (obesitas) | BB/U < −2 SD, TB/U < −2 SD (pendek), BB/TB < −2 SD (gizi kurang) atau > +2 SD (gizi lebih) |

Kalau satu pemeriksaan diubah, pemeriksaan sesudahnya ikut dinilai ulang.

Z-score dihitung di `server/gizi.js` dari tabel standar pertumbuhan WHO 2006 (`server/who/`, sumbernya di `server/who/SUMBER.md`). Kategorinya mengikuti Permenkes No. 2 Tahun 2020. Anak di bawah 24 bulan dinilai dengan BB/PB, dan anak 24 bulan ke atas dengan BB/TB. Posisi ukur (telentang atau berdiri) belum dicatat. Nilai z yang tidak wajar ditampilkan sebagai "Periksa ulang pengukuran" dan tidak memengaruhi status.

Setelah aturan penilaian diubah, nilai ulang semua pemeriksaan yang tersimpan dengan `npm run db:nilai-ulang`.

Jalankan tes aturan ini dengan `npm test`.

## Mengubah struktur database

Buat file SQL baru di `server/migrations/` dengan nomor berikutnya, misalnya `002_tambah_kolom.sql`, lalu jalankan `npm run db:migrate`.

Jangan mengubah file migrasi yang sudah pernah dijalankan. Skrip hanya menjalankan file yang belum tercatat di tabel `migrasi`.

## Laporan dan unduhan

- **Unduh Excel** di halaman Laporan menghasilkan berkas `.xlsx` berisi dua lembar: rekap per bulan dan daftar pemeriksaan pada periode terpilih. Tombol **Unduh** di tiap baris rekap mengunduh pemeriksaan bulan itu saja.
- **Unduh Rekap** di Data Ibu Hamil, Data Balita, dan Riwayat Pemeriksaan mengunduh data yang sedang tampil, sesuai pencarian dan filter.
- **Unduh PDF** membuka jendela cetak browser. Pilih **Simpan sebagai PDF** sebagai tujuan cetak.

Berkas Excel dibuat langsung di browser (`src/xlsx.js`), tanpa library tambahan. Angka disimpan sebagai angka, jadi tetap terbaca benar di Excel berbahasa Indonesia maupun Inggris.

## Memasang di server

Panduan ini untuk VPS Ubuntu 22.04/24.04 dengan domain sendiri, misalnya `posyandu.desaku.id`. Di mode produksi, satu proses Node menyajikan halaman sekaligus API.

1. **Pasang Node.js 22, MySQL 8, dan Nginx:**
   ```
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt install -y nodejs mysql-server nginx
   ```
2. **Buat database dan user khusus.** Jangan memakai `root`. Ganti `SANDI_KUAT` dengan sandi acak:
   ```
   sudo mysql -e "CREATE DATABASE eposyandu; CREATE USER 'eposyandu'@'localhost' IDENTIFIED BY 'SANDI_KUAT'; GRANT ALL ON eposyandu.* TO 'eposyandu'@'localhost';"
   ```
3. **Ambil kode dan pasang dependensinya:**
   ```
   sudo git clone <url-repo> /opt/e-posyandu && cd /opt/e-posyandu
   sudo npm ci && sudo npm run build
   ```
4. **Buat `.env`** dari `.env.example`, lalu isi:
   ```
   DB_USER=eposyandu
   DB_PASSWORD=SANDI_KUAT
   NODE_ENV=production
   TRUST_PROXY=loopback
   ```
   Lalu kunci berkasnya dan buat tabel:
   ```
   sudo chown -R www-data:www-data /opt/e-posyandu && sudo chmod 600 .env
   sudo -u www-data npm run db:migrate
   ```
   Jangan jalankan `db:seed`; perintah itu memang ditolak di mode produksi.
5. **Daftarkan posyandu dan koordinator pertama:**
   ```
   sudo mysql eposyandu -e "INSERT INTO posyandu (kode, nama, desa, alamat) VALUES ('MELATI-04', 'Posyandu Melati RW 04', 'Sukamaju', 'Balai Desa Sukamaju');"
   ```
   Buka `/kader/daftar` dan daftar dengan kode posyandu tersebut. Setelah itu, jadikan akun itu koordinator:
   ```
   sudo mysql eposyandu -e "UPDATE kader SET peran='koordinator', status='aktif', disetujui_at=NOW() WHERE email='email@koordinator.id';"
   ```
   Kader berikutnya cukup mendaftar sendiri, lalu disetujui koordinator di menu **Persetujuan Kader**.
6. **Jalankan sebagai layanan** supaya otomatis hidup lagi setelah server restart. Buat berkas `/etc/systemd/system/e-posyandu.service`:
   ```
   [Unit]
   Description=E-Posyandu
   After=network.target mysql.service

   [Service]
   WorkingDirectory=/opt/e-posyandu
   ExecStart=/usr/bin/npm start
   Restart=always
   User=www-data

   [Install]
   WantedBy=multi-user.target
   ```
   Lalu aktifkan:
   ```
   sudo systemctl enable --now e-posyandu
   ```
7. **Pasang Nginx dan HTTPS.** HTTPS wajib, karena data kesehatan dan sandi lewat di jaringan, dan cookie login hanya dikirim lewat HTTPS di mode produksi. Isi `/etc/nginx/sites-available/e-posyandu`:
   ```
   server {
     server_name posyandu.desaku.id;
     location / {
       proxy_pass http://127.0.0.1:3001;
       proxy_set_header Host $host;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       proxy_set_header X-Forwarded-Proto $scheme;
     }
   }
   ```
   Lalu aktifkan dan pasang sertifikat:
   ```
   sudo ln -s /etc/nginx/sites-available/e-posyandu /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   sudo apt install -y certbot python3-certbot-nginx && sudo certbot --nginx -d posyandu.desaku.id
   ```
8. **Cadangkan database setiap hari.** Contoh crontab root (`sudo crontab -e`) yang menyimpan cadangan 30 hari:
   ```
   0 2 * * * mysqldump eposyandu | gzip > /var/backups/eposyandu-$(date +\%F).sql.gz && find /var/backups -name 'eposyandu-*' -mtime +30 -delete
   ```
   Sesekali salin berkas cadangan ke tempat lain, misalnya Google Drive pengurus. Cadangan yang hanya ada di server yang sama ikut hilang bila server rusak.

**Memperbarui aplikasi:**
```
cd /opt/e-posyandu && sudo git pull && sudo npm ci && sudo npm run build
sudo chown -R www-data:www-data /opt/e-posyandu && sudo -u www-data npm run db:migrate && sudo systemctl restart e-posyandu
```

## Catatan

- File `.env` berisi kata sandi database dan tidak ikut di-commit.
- `npm run db:seed` menolak berjalan bila `NODE_ENV=production`, supaya data contoh tidak masuk ke database sungguhan.

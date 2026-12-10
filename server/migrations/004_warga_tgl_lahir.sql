-- Tanggal lahir warga, diisi dari halaman Profil (dipakai juga untuk data ibu yang terhubung lewat NIK).
ALTER TABLE warga ADD COLUMN tgl_lahir DATE NULL;

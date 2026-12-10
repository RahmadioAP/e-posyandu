-- Kader yang berhenti dinonaktifkan (bukan dihapus) agar riwayat pemeriksaan tetap menyebut namanya.
ALTER TABLE kader MODIFY status ENUM('menunggu', 'aktif', 'ditolak', 'nonaktif') NOT NULL DEFAULT 'menunggu';
-- Diisi saat sandi diatur ulang oleh kader/koordinator; pemilik akun wajib menggantinya saat masuk.
ALTER TABLE kader ADD COLUMN wajib_ganti_sandi BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE warga ADD COLUMN wajib_ganti_sandi BOOLEAN NOT NULL DEFAULT FALSE;

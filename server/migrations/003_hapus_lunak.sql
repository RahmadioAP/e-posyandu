-- Data kesehatan tidak dihapus permanen: "hapus" di aplikasi hanya menandai dihapus_at.
ALTER TABLE ibu ADD COLUMN dihapus_at DATETIME NULL;
ALTER TABLE balita ADD COLUMN dihapus_at DATETIME NULL;

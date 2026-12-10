-- Bidan pembina posyandu: tujuan tombol "Tanya Bidan". Diisi koordinator di halaman Kelola Kader.
ALTER TABLE posyandu
  ADD COLUMN bidan_nama VARCHAR(100) NULL,
  ADD COLUMN bidan_wa VARCHAR(15) NULL;

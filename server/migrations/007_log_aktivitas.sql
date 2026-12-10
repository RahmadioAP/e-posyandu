-- Jejak tindakan sensitif (atur ulang sandi, status akun, hapus data) agar koordinator bisa menelusurinya.
CREATE TABLE log_aktivitas (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  posyandu_id INT UNSIGNED NOT NULL,
  kader_id INT UNSIGNED NOT NULL,
  aksi VARCHAR(60) NOT NULL,
  sasaran VARCHAR(150) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (posyandu_id, created_at),
  FOREIGN KEY (posyandu_id) REFERENCES posyandu(id),
  FOREIGN KEY (kader_id) REFERENCES kader(id)
);

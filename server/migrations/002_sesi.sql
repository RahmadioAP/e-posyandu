-- Sesi login. Yang disimpan hanya hash token; token aslinya hanya ada di cookie pengguna.
CREATE TABLE sesi (
  token_hash CHAR(64) PRIMARY KEY,
  jenis ENUM('kader', 'warga') NOT NULL,
  akun_id INT UNSIGNED NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (jenis, akun_id),
  INDEX (expires_at)
);

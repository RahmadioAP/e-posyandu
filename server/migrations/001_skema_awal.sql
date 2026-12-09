-- Skema awal E-Posyandu. Satu file = satu langkah migrasi; jangan ubah file yang sudah dijalankan, buat file baru.

CREATE TABLE posyandu (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  desa VARCHAR(100) NOT NULL,
  alamat VARCHAR(255) NULL,
  kode VARCHAR(20) NOT NULL UNIQUE, -- Kode Posyandu yang diisi kader saat mendaftar
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE kader (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  posyandu_id INT UNSIGNED NOT NULL,
  nama VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  wa VARCHAR(20) NULL,
  jabatan VARCHAR(100) NULL,
  peran ENUM('kader', 'koordinator') NOT NULL DEFAULT 'kader',
  status ENUM('menunggu', 'aktif', 'ditolak') NOT NULL DEFAULT 'menunggu',
  disetujui_oleh INT UNSIGNED NULL,
  disetujui_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (posyandu_id) REFERENCES posyandu(id),
  FOREIGN KEY (disetujui_oleh) REFERENCES kader(id)
);

-- Data ibu yang dicatat kader. Ibu hamil = ibu dengan kehamilan berstatus aktif.
CREATE TABLE ibu (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  posyandu_id INT UNSIGNED NOT NULL,
  nik CHAR(16) NOT NULL UNIQUE,
  nama VARCHAR(100) NOT NULL,
  tgl_lahir DATE NOT NULL,
  suami VARCHAR(100) NULL,
  pekerjaan_suami VARCHAR(100) NULL,
  wa VARCHAR(20) NULL,
  alamat VARCHAR(255) NOT NULL,
  rt_rw VARCHAR(30) NULL,
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (posyandu_id) REFERENCES posyandu(id)
);

-- Akun warga. Terhubung ke data ibu lewat NIK yang sama (tanpa foreign key: warga boleh daftar sebelum dicatat kader).
CREATE TABLE warga (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nik CHAR(16) NOT NULL UNIQUE,
  nama VARCHAR(100) NOT NULL,
  suami VARCHAR(100) NULL,
  wa VARCHAR(20) NOT NULL,
  alamat VARCHAR(255) NOT NULL,
  peran ENUM('hamil', 'balita', 'both') NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE balita (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ibu_id INT UNSIGNED NOT NULL,
  nik CHAR(16) NULL UNIQUE,
  nama VARCHAR(100) NOT NULL,
  jk ENUM('L', 'P') NOT NULL,
  tempat_lahir VARCHAR(100) NULL,
  tgl_lahir DATE NOT NULL,
  bb_lahir DECIMAL(4,2) NULL,
  tb_lahir DECIMAL(4,1) NULL,
  lk_lahir DECIMAL(4,1) NULL,
  ayah VARCHAR(100) NULL,
  pekerjaan_ayah VARCHAR(100) NULL,
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (ibu_id) REFERENCES ibu(id)
);

CREATE TABLE kehamilan (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ibu_id INT UNSIGNED NOT NULL,
  ke TINYINT UNSIGNED NOT NULL,
  gpa VARCHAR(12) NOT NULL,
  hpht DATE NULL,
  hpl DATE NULL,
  status ENUM('aktif', 'selesai', 'tidak_aktif') NOT NULL DEFAULT 'aktif',
  risiko_awal SET('Non-Risiko', 'Hipertensi', 'Anemia') NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY (ibu_id, ke),
  FOREIGN KEY (ibu_id) REFERENCES ibu(id)
);

-- Satu baris = satu kunjungan, untuk ibu hamil (kehamilan_id) atau balita (balita_id).
CREATE TABLE pemeriksaan (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  jenis ENUM('ibu', 'balita') NOT NULL,
  kehamilan_id INT UNSIGNED NULL,
  balita_id INT UNSIGNED NULL,
  kader_id INT UNSIGNED NULL,
  petugas VARCHAR(100) NULL, -- nama pemeriksa bila bukan akun kader (mis. bidan)
  tanggal DATE NOT NULL,
  bb DECIMAL(5,2) NULL,
  tb DECIMAL(4,1) NULL,
  lk DECIMAL(4,1) NULL,
  lila DECIMAL(4,1) NULL,
  sistolik SMALLINT UNSIGNED NULL,
  diastolik SMALLINT UNSIGNED NULL,
  hb DECIMAL(4,1) NULL,
  vitamin_a VARCHAR(50) NULL,
  imunisasi VARCHAR(100) NULL,
  catatan TEXT NULL,
  status ENUM('sehat', 'pantauan', 'pembinaan') NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (kehamilan_id) REFERENCES kehamilan(id),
  FOREIGN KEY (balita_id) REFERENCES balita(id),
  FOREIGN KEY (kader_id) REFERENCES kader(id),
  CHECK ((jenis = 'ibu' AND kehamilan_id IS NOT NULL AND balita_id IS NULL)
      OR (jenis = 'balita' AND balita_id IS NOT NULL AND kehamilan_id IS NULL)),
  INDEX (tanggal)
);

CREATE TABLE agenda (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  posyandu_id INT UNSIGNED NOT NULL,
  tanggal DATE NOT NULL,
  jam_mulai TIME NOT NULL,
  jam_selesai TIME NOT NULL,
  kategori VARCHAR(50) NOT NULL,
  sasaran ENUM('semua', 'balita', 'ibu') NOT NULL DEFAULT 'semua',
  judul VARCHAR(150) NOT NULL,
  deskripsi TEXT NULL,
  catatan VARCHAR(100) NULL,
  lokasi VARCHAR(100) NULL,
  penanggung_jawab VARCHAR(100) NULL,
  FOREIGN KEY (posyandu_id) REFERENCES posyandu(id),
  INDEX (tanggal)
);

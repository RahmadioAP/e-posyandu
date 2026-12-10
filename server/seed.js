// Mengisi data contoh untuk pengembangan dan demo. Hanya berjalan bila database masih kosong.
import { pool } from './db.js'
import { hashSandi } from './auth.js'
import { hitungUlang } from './risiko.js'

const DEMO_SANDI = 'posyandu123'

if (process.env.NODE_ENV === 'production') {
  console.error('Seed ditolak: NODE_ENV=production. Data contoh tidak boleh masuk ke database sungguhan.')
  process.exit(1)
}

const conn = await pool.getConnection()
const ins = async (table, row) => {
  const [r] = await conn.query(`INSERT INTO ${table} SET ?`, [row])
  return r.insertId
}

try {
  const [[{ n }]] = await conn.query('SELECT COUNT(*) AS n FROM posyandu')
  if (n > 0) {
    console.log('Database sudah berisi data, seed dilewati.')
  } else {
    await conn.beginTransaction()

    const posyandu_id = await ins('posyandu', { nama: 'Posyandu Melati RW 04', desa: 'Sukamaju', alamat: 'Balai Desa Sukamaju', kode: 'SUKAMAJU-04', bidan_nama: 'Bidan Rina Marlina', bidan_wa: '081311223344' })
    // Akun contoh: semua memakai kata sandi DEMO_SANDI. Hanya untuk pengembangan.
    const password_hash = await hashSandi(DEMO_SANDI)
    const koordinator = await ins('kader', { posyandu_id, nama: 'Ibu Hj. Siti Aminah', email: 'koordinator@example.com', password_hash, wa: '081280080808', jabatan: 'Koordinator Kader RW 04', peran: 'koordinator', status: 'aktif' })
    const kaderSiti = await ins('kader', { posyandu_id, nama: 'Ibu Siti Rahmawati', email: 'kader@example.com', password_hash, jabatan: 'Kader Posyandu Utama', status: 'aktif', disetujui_oleh: koordinator, disetujui_at: '2026-06-01 09:00:00' })
    await ins('kader', { posyandu_id, nama: 'Ibu Wahyu Ningsih', email: 'pendaftar@example.com', password_hash })
    await ins('warga', { nik: '3201145209980002', nama: 'Rahmawati Putri Ningsih', suami: 'Ahmad Dahlan', wa: '081298765432', alamat: 'Jl. Melati Raya No. 4 - RT 01 / RW 04', peran: 'both', password_hash })

    const ibu = (row) => ins('ibu', { posyandu_id, ...row })
    const hamil = (ibu_id, ke, gpa, status, hpht = null, hpl = null, risiko_awal = 'Non-Risiko') =>
      ins('kehamilan', { ibu_id, ke, gpa, status, hpht, hpl, risiko_awal })
    const periksaIbu = (kehamilan_id, row) => ins('pemeriksaan', { jenis: 'ibu', kehamilan_id, petugas: 'Bidan Rina Marlina', ...row })
    const periksaBalita = (balita_id, row) => ins('pemeriksaan', { jenis: 'balita', balita_id, kader_id: kaderSiti, ...row })

    // Ibu Rahmawati: akun contoh di halaman warga (G4P3A0, 3 anak, sedang hamil ke-4).
    const rahma = await ibu({ nik: '3201145209980002', nama: 'Rahmawati Putri Ningsih', tgl_lahir: '1998-04-12', suami: 'Ahmad Dahlan', pekerjaan_suami: 'Wiraswasta Mebel Mandiri', wa: '081298765432', alamat: 'Jl. Melati Raya No. 4', rt_rw: 'RT 01 / RW 04' })
    await hamil(rahma, 1, 'G1P0A0', 'selesai')
    await hamil(rahma, 2, 'G2P1A0', 'selesai')
    await hamil(rahma, 3, 'G3P2A0', 'selesai')
    const rahma4 = await hamil(rahma, 4, 'G4P3A0', 'aktif', '2026-05-09', '2027-02-12')
    await periksaIbu(rahma4, { tanggal: '2026-09-04', bb: 59.2, lila: 26, sistolik: 110, diastolik: 70, hb: 11.5 })
    await periksaIbu(rahma4, { tanggal: '2026-10-02', bb: 60.8, lila: 26, sistolik: 110, diastolik: 70 })
    await periksaIbu(rahma4, { tanggal: '2026-11-06', bb: 62.5, lila: 26, sistolik: 110, diastolik: 70, hb: 11.8, catatan: 'Tidak ada keluhan pusing atau bengkak. Lanjutkan kunjungan rutin.' })

    const tglUkur = ['2026-06-05', '2026-07-03', '2026-08-07', '2026-09-04', '2026-10-02', '2026-11-06']
    const anak = [
      { nik: '3201142510220004', nama: 'Arlen', jk: 'L', tgl_lahir: '2022-09-06', bb: [16.2, 16.4, 16.6, 16.9, 17.0, 17.2], tb: [102.1, 102.8, 103.4, 104.0, 104.7, 105.4], lk: [50.3, 50.4, 50.5, 50.6, 50.7, 50.8] },
      { nik: '3201145803240002', nama: 'Nara', jk: 'P', tgl_lahir: '2024-11-06', bb: [10.6, 10.8, 11.0, 11.1, 11.3, 11.5], tb: [82.0, 82.9, 83.7, 84.5, 85.2, 86.0], lk: [47.0, 47.1, 47.2, 47.4, 47.5, 47.6] },
      { nik: '3201141404260001', nama: 'Damar', jk: 'L', tgl_lahir: '2026-03-06', bb: [6.6, 7.1, 7.5, 7.8, 8.1, 8.4], tb: [63.8, 65.4, 66.8, 68.0, 69.0, 70.2], lk: [41.6, 42.3, 42.9, 43.4, 43.8, 44.1] },
    ]
    for (const { bb, tb, lk, ...a } of anak) {
      const id = await ins('balita', { ibu_id: rahma, tempat_lahir: 'Bogor', ayah: 'Ahmad Dahlan', pekerjaan_ayah: 'Wiraswasta', ...a })
      for (const [i, tanggal] of tglUkur.entries()) await periksaBalita(id, { tanggal, bb: bb[i], tb: tb[i], lk: lk[i] })
    }

    // Ibu hamil lain untuk daftar kader: Sehat, Perlu Pantauan, Perlu Pembinaan, dan sudah melahirkan.
    const rosi = await ibu({ nik: '3201126804950001', nama: 'Rosi Nanda Amalia', tgl_lahir: '1995-05-05', suami: 'Muhammad Pratama', pekerjaan_suami: 'Karyawan Swasta', wa: '081234560001', alamat: 'Jl. Melati Raya No. 4', rt_rw: 'RT 01 / RW 04' })
    const rosi1 = await hamil(rosi, 1, 'G1P0A0', 'aktif', '2026-09-01', '2027-06-08')
    await periksaIbu(rosi1, { tanggal: '2026-11-06', bb: 45.7, tb: 158.5, lila: 25, sistolik: 115, diastolik: 75 })

    const khadijah = await ibu({ nik: '3201124204000003', nama: 'Siti Khadijah', tgl_lahir: '2000-04-02', suami: 'Ahmad Fauzi', pekerjaan_suami: 'Petani', wa: '081234560002', alamat: 'Jl. Melati Raya No. 9', rt_rw: 'RT 01 / RW 04' })
    const khadijah1 = await hamil(khadijah, 1, 'G1P0A0', 'aktif', '2026-08-15', '2027-05-22')
    await periksaIbu(khadijah1, { tanggal: '2026-11-06', bb: 52.1, lila: 25.4, sistolik: 112, diastolik: 72 })

    const nurul = await ibu({ nik: '3201125206980004', nama: 'Nurul Aisyah', tgl_lahir: '1997-11-09', suami: 'Rizky Ananda', pekerjaan_suami: 'Wiraswasta Mebel Mandiri', wa: '081234560003', alamat: 'Jl. Anggrek No. 17', rt_rw: 'RT 05 / RW 04' })
    await hamil(nurul, 1, 'G1P0A0', 'selesai')
    const nurul2 = await hamil(nurul, 2, 'G2P1A0', 'aktif', '2026-04-20', '2027-01-25', 'Hipertensi')
    await periksaIbu(nurul2, { tanggal: '2026-11-06', bb: 54.2, lila: 21.5, sistolik: 145, diastolik: 95, catatan: 'Tensi di atas batas acuan, rujuk ke bidan. LILA kurang, perlu PMT.' })

    const dewi = await ibu({ nik: '3201126110990005', nama: 'Dewi Lestari', tgl_lahir: '1999-10-21', suami: 'Budi Santoso', pekerjaan_suami: 'Buruh', wa: '081234560004', alamat: 'Jl. Anggrek No. 3', rt_rw: 'RT 05 / RW 04' })
    const dewi1 = await hamil(dewi, 1, 'G1P0A0', 'aktif', '2026-06-10', '2027-03-17')
    await periksaIbu(dewi1, { tanggal: '2026-10-02', bb: 48.1, lila: 23.2, sistolik: 110, diastolik: 70 })
    await periksaIbu(dewi1, { tanggal: '2026-11-06', bb: 48.6, lila: 23.2, sistolik: 112, diastolik: 70, catatan: 'Kenaikan berat badan belum sesuai target. LILA mendekati batas acuan.' })

    const maya = await ibu({ nik: '3201124707960006', nama: 'Maya Sari', tgl_lahir: '1996-07-07', suami: 'Hendra Saputra', pekerjaan_suami: 'Petani', wa: '081234560005', alamat: 'RT 02 / RW 04, Dusun Sukamaju', rt_rw: 'RT 02 / RW 04' })
    await hamil(maya, 1, 'G1P0A0', 'selesai')

    // Balita lain: satu dengan kondisi risiko, satu perlu pembinaan.
    const fatih = await ins('balita', { ibu_id: maya, nik: '3201142510230004', nama: 'Muhammad Al-Fatih', jk: 'L', tempat_lahir: 'Bogor', tgl_lahir: '2022-05-15', bb_lahir: 3.2, tb_lahir: 49.5, lk_lahir: 34, ayah: 'Hendra Saputra', pekerjaan_ayah: 'Petani' })
    await periksaBalita(fatih, { tanggal: '2026-09-04', bb: 12.1, tb: 87.5, lk: 47.8, lila: 14 })
    await periksaBalita(fatih, { tanggal: '2026-10-02', bb: 12.1, tb: 87.5, lk: 47.8, lila: 14 })
    await periksaBalita(fatih, { tanggal: '2026-11-06', bb: 11.8, tb: 86.8, lk: 47.8, lila: 14, catatan: 'Berat badan tidak naik dua kali berturut-turut, rujuk ke bidan.' })

    const aisyah = await ins('balita', { ibu_id: nurul, nik: '3201146306230005', nama: 'Aisyah Putri', jk: 'P', tempat_lahir: 'Bogor', tgl_lahir: '2025-09-23', bb_lahir: 3.0, tb_lahir: 48, lk_lahir: 33.5, ayah: 'Rizky Ananda', pekerjaan_ayah: 'Wiraswasta' })
    await periksaBalita(aisyah, { tanggal: '2026-11-06', bb: 8.4, tb: 75, lk: 44, lila: 13.5, vitamin_a: 'Sudah diberikan', imunisasi: 'Sesuai usia', catatan: 'Pemeriksaan pertama di Posyandu. Lanjutkan penimbangan rutin setiap bulan.' })

    const agenda = (row) => ins('agenda', { posyandu_id, lokasi: 'Balai Desa Sukamaju', ...row })
    await agenda({ tanggal: '2026-12-04', jam_mulai: '08:00', jam_selesai: '11:00', kategori: 'Pemeriksaan Rutin', judul: 'Penimbangan Balita & Pemeriksaan Kehamilan Rutin', deskripsi: 'Penimbangan berat badan, pengukuran tinggi badan balita, pemeriksaan tekanan darah dan kehamilan (ANC), serta pencatatan Buku KIA/KMS di Balai Desa Sukamaju.', catatan: 'Wajib Bawa Buku KIA', penanggung_jawab: 'Ibu Wahyu Ningsih' })
    await agenda({ tanggal: '2026-12-10', jam_mulai: '08:30', jam_selesai: '11:30', kategori: 'Ibu Hamil', sasaran: 'ibu', judul: 'Pemeriksaan Ibu Hamil & Kelas Bumil', deskripsi: 'Pemeriksaan kehamilan (ANC), pengukuran LILA, tensi, edukasi tanda bahaya kehamilan, dan pembagian Tablet Tambah Darah.', catatan: 'Bawa Buku KIA Pink', penanggung_jawab: 'Bidan Rina Marlina' })
    await agenda({ tanggal: '2026-12-12', jam_mulai: '08:30', jam_selesai: '11:30', kategori: 'Imunisasi & PMT', judul: 'Imunisasi Dasar Lengkap, Vitamin A & Pembagian PMT', deskripsi: 'Pemberian imunisasi bayi/balita sesuai jadwal usia, imunisasi TT ibu hamil, pembagian Tablet Tambah Darah (TTD), dan penyaluran PMT bergizi.', catatan: 'Gratis PMT & Vaksin', penanggung_jawab: 'Bidan Rina Marlina' })

    // Status tiap pemeriksaan dinilai dengan aturan yang sama seperti saat kader mencatat.
    const [subjek] = await conn.query('SELECT DISTINCT jenis, COALESCE(kehamilan_id, balita_id) AS id FROM pemeriksaan')
    for (const x of subjek) await hitungUlang(conn, x.jenis, x.id)

    await conn.commit()
    console.log('Data contoh berhasil diisi.')
  }
} catch (err) {
  await conn.rollback()
  throw err
} finally {
  conn.release()
  await pool.end()
}

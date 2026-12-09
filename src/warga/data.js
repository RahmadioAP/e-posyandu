// shortcut: data contoh statis sesuai isi Figma halaman warga, ganti dengan API saat backend siap.
export const IBU = {
  nama: 'Ibu Rahmawati', lengkap: 'Ibu Rahmawati Putri Ningsih', inisial: 'IR', nik: '3201145209980002',
  lahir: '12 April 1998', gpa: 'G4P3A0', suami: 'Bpk. Ahmad Dahlan', kerja: 'Wiraswasta Mebel Mandiri',
  wa: '081298765432', alamat: 'Jl. Melati Raya No. 4 - RT 01 / RW 04',
}
export const wa = (no) => 'https://wa.me/62' + no.replace(/^0/, '')
export const KADER_WA = wa('081280080808')

export const kontak = [
  { inisial: 'SA', tone: 'green', nama: 'Ibu Hj. Siti Aminah', peran: 'Kader Posyandu RW 04', wa: '081280080808' },
  { inisial: 'RM', tone: 'blue', nama: 'Bidan Rina Marlina, S.Tr.Keb', peran: 'Bidan Desa Sukamaju (24 Jam)', tel: '081377001122' },
]

export const agenda = [
  { tgl: '04', hari: 'Jumat, 04 Desember 2026', jam: '08.00 - 11.00 WIB', tag: 'Pemeriksaan Rutin', tone: 'blue',
    judul: 'Penimbangan Balita & Pemeriksaan Kehamilan Rutin', ringkas: 'Penimbangan Rutin Balita & Pemeriksaan Ibu Hamil (ANC)',
    isi: 'Penimbangan berat badan, pengukuran tinggi badan balita, pemeriksaan tekanan darah dan kehamilan (ANC), serta pencatatan Buku KIA/KMS di Balai Desa Sukamaju.',
    catatan: ['Wajib Bawa Buku KIA', 'orange'], pj: 'Balai Desa Sukamaju' },
  { tgl: '12', hari: 'Sabtu, 12 Desember 2026', jam: '08.30 - 11.30 WIB', tag: 'Imunisasi & PMT', tone: 'green',
    judul: 'Imunisasi Dasar Lengkap, Vitamin A & Pembagian PMT',
    isi: 'Pemberian imunisasi bayi/balita sesuai jadwal usia, imunisasi TT ibu hamil, pembagian Tablet Tambah Darah (TTD), dan penyaluran PMT bergizi.',
    catatan: ['Gratis PMT & Vaksin', 'green'], pj: 'Bidan Rina Marlina' },
]

const bulan6 = ['Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov']
export const anak = [
  { id: 'arlen', nama: 'Arlen', urutan: 'Anak pertama', usia: 50, jk: 'Laki-laki', nik: '3201142510220004', bulan: bulan6,
    bb: ['17,2 kg', 'Naik 0,2 kg dari bulan lalu'], tb: ['105,4 cm', 'Naik 0,7 cm dari bulan lalu'], lk: '50,8 cm', gizi: 'Gizi normal',
    tren: { bb: [16.2, 16.4, 16.6, 16.9, 17.0, 17.2], tb: [102.1, 102.8, 103.4, 104.0, 104.7, 105.4], lk: [50.3, 50.4, 50.5, 50.6, 50.7, 50.8] },
    tahap: 'Tahapan usia 48–60 bulan',
    kembang: [['Motorik kasar', 'Berdiri dengan satu kaki'], ['Bahasa', 'Bercerita dengan kalimat sederhana'], ['Sosial & kemandirian', 'Memakai pakaian sendiri']],
    riwayat: [['6 Nov 2026', '50 bulan', '17,2 kg', '105,4 cm', 'Gizi normal', 'Kader Siti'], ['2 Okt 2026', '49 bulan', '17,0 kg', '104,7 cm', 'Gizi normal', 'Kader Siti'], ['4 Sep 2026', '48 bulan', '16,9 kg', '104,0 cm', 'Gizi normal', 'Kader Siti']] },
  { id: 'nara', nama: 'Nara', urutan: 'Anak kedua', usia: 24, jk: 'Perempuan', nik: '3201145803240002', bulan: bulan6,
    bb: ['11,5 kg', 'Naik 0,2 kg dari bulan lalu'], tb: ['86,0 cm', 'Naik 0,8 cm dari bulan lalu'], lk: '47,6 cm', gizi: 'Gizi normal',
    tren: { bb: [10.6, 10.8, 11.0, 11.1, 11.3, 11.5], tb: [82.0, 82.9, 83.7, 84.5, 85.2, 86.0], lk: [47.0, 47.1, 47.2, 47.4, 47.5, 47.6] },
    tahap: 'Tahapan usia 18–24 bulan',
    kembang: [['Motorik kasar', 'Berlari dan menendang bola'], ['Bahasa', 'Menyebut 2–3 kata bermakna'], ['Sosial & kemandirian', 'Makan sendiri dengan sendok']],
    riwayat: [['6 Nov 2026', '24 bulan', '11,5 kg', '86,0 cm', 'Gizi normal', 'Kader Siti'], ['2 Okt 2026', '23 bulan', '11,3 kg', '85,2 cm', 'Gizi normal', 'Kader Siti'], ['4 Sep 2026', '22 bulan', '11,1 kg', '84,5 cm', 'Gizi normal', 'Kader Siti']] },
  { id: 'damar', nama: 'Damar', urutan: 'Anak ketiga', usia: 8, jk: 'Laki-laki', nik: '3201141404260001', bulan: bulan6,
    bb: ['8,4 kg', 'Naik 0,3 kg dari bulan lalu'], tb: ['70,2 cm', 'Naik 1,2 cm dari bulan lalu'], lk: '44,1 cm', gizi: 'Gizi normal',
    tren: { bb: [6.6, 7.1, 7.5, 7.8, 8.1, 8.4], tb: [63.8, 65.4, 66.8, 68.0, 69.0, 70.2], lk: [41.6, 42.3, 42.9, 43.4, 43.8, 44.1] },
    tahap: 'Tahapan usia 6–9 bulan',
    kembang: [['Motorik kasar', 'Duduk tanpa bantuan'], ['Bahasa', 'Mengoceh "mama", "papa"'], ['Sosial & kemandirian', 'Mengenali orang terdekat']],
    riwayat: [['6 Nov 2026', '8 bulan', '8,4 kg', '70,2 cm', 'Gizi normal', 'Kader Siti'], ['2 Okt 2026', '7 bulan', '8,1 kg', '69,0 cm', 'Gizi normal', 'Kader Siti'], ['4 Sep 2026', '6 bulan', '7,8 kg', '68,0 cm', 'Gizi normal', 'Kader Siti']] },
]

export const kehamilan = [
  { ke: 4, aktif: true, ket: '26 minggu • Sedang hamil', minggu: 26, trimester: 2, hpht: '9 Mei 2026', hpl: '12 Februari 2027',
    riwayat: [['6 Nov 2026', '26 minggu', '62,5 kg', '110/70 mmHg', '11,8 g/dL', 'Bidan Rina'], ['2 Okt 2026', '21 minggu', '60,8 kg', '110/70 mmHg', '—', 'Bidan Rina'], ['4 Sep 2026', '17 minggu', '59,2 kg', '110/70 mmHg', '11,5 g/dL', 'Bidan Rina']] },
  { ke: 3, ket: '2026 • Selesai', riwayat: [] },
  { ke: 2, ket: '2024 • Selesai', riwayat: [] },
  { ke: 1, ket: '2022 • Selesai', riwayat: [] },
]

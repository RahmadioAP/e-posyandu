// Kolom berkas Excel untuk daftar dan laporan kader. Baris = data dari API (sudah tersaring di halaman).
import { unduhXlsx } from '../xlsx.js'
import { STATUS } from './ui.jsx'
import { hariIni } from '../format.js'

const alamat = (r) => [r.alamat, r.rt_rw].filter(Boolean).join(' ')
const n = (v) => (v == null || v === '' ? null : Number(v))
const kolomGizi = (g) => ['bbU', 'tbU', 'bbTb'].flatMap((k) => [g?.[k]?.z ?? null, g?.[k]?.kategori ?? null])

export const lembarPemeriksaan = (rows, nama = 'Pemeriksaan') => ({
  nama,
  kolom: [{ judul: 'Tanggal', lebar: 12 }, { judul: 'Jenis', lebar: 10 }, { judul: 'Nama', lebar: 26 }, { judul: 'NIK', lebar: 19 }, { judul: 'Usia', lebar: 11 },
    { judul: 'BB (kg)', lebar: 9 }, { judul: 'TB (cm)', lebar: 9 }, { judul: 'LK (cm)', lebar: 9 }, { judul: 'LILA (cm)', lebar: 9 }, { judul: 'Tensi (mmHg)', lebar: 12 },
    { judul: 'Hb (g/dL)', lebar: 9 }, { judul: 'Z BB/U', lebar: 8 }, { judul: 'BB/U', lebar: 24 }, { judul: 'Z TB/U', lebar: 8 }, { judul: 'TB/U', lebar: 14 },
    { judul: 'Z BB/TB', lebar: 8 }, { judul: 'BB/TB', lebar: 18 }, { judul: 'Status', lebar: 16 }, { judul: 'Pemeriksa', lebar: 22 }, { judul: 'Catatan', lebar: 40 }],
  baris: rows.map((p) => {
    const balita = p.balita_id != null
    return [p.tanggal, balita ? 'Balita' : 'Ibu Hamil', p.nama, p.nik, balita ? `${p.usia?.bulan} bulan` : p.usia ? `${p.usia.minggu} minggu` : null,
      n(p.bb), n(p.tb), n(p.lk), n(p.lila), p.sistolik ? `${p.sistolik}/${p.diastolik}` : null, n(p.hb), ...kolomGizi(p.gizi), STATUS[p.status] ?? p.status, p.pemeriksa, p.catatan]
  }),
})

export const unduhPemeriksaan = (rows) => unduhXlsx(`riwayat-pemeriksaan-${hariIni()}`, [lembarPemeriksaan(rows)])

export const unduhIbu = (rows, label) => unduhXlsx(`data-ibu-hamil-${hariIni()}`, [{
  nama: 'Ibu Hamil',
  kolom: [{ judul: 'NIK', lebar: 19 }, { judul: 'Nama', lebar: 26 }, { judul: 'Tanggal Lahir', lebar: 13 }, { judul: 'Suami', lebar: 22 }, { judul: 'Alamat', lebar: 34 },
    { judul: 'HPHT', lebar: 12 }, { judul: 'HPL', lebar: 12 }, { judul: 'Usia Kehamilan', lebar: 15 }, { judul: 'Kunjungan Terakhir', lebar: 17 }, { judul: 'Kondisi', lebar: 20 }],
  baris: rows.map((r) => [r.nik, r.nama, r.tgl_lahir, r.suami, alamat(r), r.hpht, r.hpl, r.usia ? `${r.usia.minggu} minggu (T${r.usia.trimester})` : null, r.kunjungan, label(r)]),
}])

export const unduhBalita = (rows) => unduhXlsx(`data-balita-${hariIni()}`, [{
  nama: 'Balita',
  kolom: [{ judul: 'NIK', lebar: 19 }, { judul: 'Nama', lebar: 24 }, { judul: 'L/P', lebar: 5 }, { judul: 'Tempat Lahir', lebar: 14 }, { judul: 'Tanggal Lahir', lebar: 13 },
    { judul: 'Usia (bulan)', lebar: 11 }, { judul: 'Nama Ibu', lebar: 24 }, { judul: 'Nama Ayah', lebar: 22 }, { judul: 'Alamat', lebar: 34 }, { judul: 'Kunjungan Terakhir', lebar: 17 },
    { judul: 'Z BB/U', lebar: 8 }, { judul: 'BB/U', lebar: 24 }, { judul: 'Z TB/U', lebar: 8 }, { judul: 'TB/U', lebar: 14 }, { judul: 'Z BB/TB', lebar: 8 }, { judul: 'BB/TB', lebar: 18 }, { judul: 'Status', lebar: 16 }],
  baris: rows.map((r) => [r.nik, r.nama, r.jk, r.tempat_lahir, r.tgl_lahir, r.usia, r.ibu, r.ayah, alamat(r), r.kunjungan, ...kolomGizi(r.gizi), r.kunjungan ? STATUS[r.status] : 'Belum ditimbang']),
}])

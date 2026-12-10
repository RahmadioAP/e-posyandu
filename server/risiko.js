// Penilaian status pemeriksaan: sehat, pembinaan, atau pantauan (paling berat).
// Batas mengikuti frame "Info Risiko" dan catatan acuan di desain Figma.

import { nilaiGizi } from './gizi.js'

const HARI = 864e5
const tgl = (s) => new Date(s + 'T00:00:00Z')
const BOBOT = { sehat: 0, pembinaan: 1, pantauan: 2 }
const terberat = (faktor) => faktor.reduce((s, f) => (BOBOT[f.status] > BOBOT[s] ? f.status : s), 'sehat')
const id = (n, d = 1) => Number(n).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d })

export function usiaKehamilan(hpht, pada) {
  if (!hpht) return null
  const minggu = Math.floor((tgl(pada) - tgl(hpht)) / HARI / 7)
  return { minggu, trimester: minggu < 14 ? 1 : minggu < 28 ? 2 : 3 }
}

export function usiaBulan(lahir, pada) {
  const a = tgl(lahir), b = tgl(pada)
  return (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth() - (b.getUTCDate() < a.getUTCDate() ? 1 : 0)
}

// riwayat: pemeriksaan satu kehamilan, urut tanggal naik; yang dinilai adalah yang terakhir.
export function nilaiIbu(riwayat, hpht) {
  const p = riwayat.at(-1)
  const faktor = []
  const f = (status, nilai, tag, judul, ket) => faktor.push({ status, nilai, tag, judul, ket })

  if (p.sistolik >= 140 || p.diastolik >= 90)
    f('pantauan', `${p.sistolik} / ${p.diastolik}`, 'Tekanan Darah', 'Darah Tinggi (Tensi)', 'Tensi di atas batas acuan 140/90 (Perlu segera diperiksa bidan)')
  if (p.lila != null && p.lila < 23)
    f('pantauan', `${id(p.lila)} cm`, 'Gizi Kurang', 'Lengan Kecil (LILA)', 'Kurang dari acuan 23 cm (KEK, perlu diberi PMT)')
  else if (p.lila != null && p.lila < 23.5)
    f('pembinaan', `${id(p.lila)} cm`, 'Gizi Kurang', 'Lengan Kecil (LILA)', 'Mendekati batas acuan 23 cm')
  if (p.hb != null && p.hb < 11)
    f('pantauan', `${id(p.hb)} g/dL`, 'Anemia', 'Hemoglobin (Hb)', 'Di bawah acuan 11 g/dL (Perlu tablet tambah darah)')

  // Kenaikan berat badan setelah trimester 1: acuan minimal 1 kg per bulan.
  const sebelum = riwayat.at(-2)
  const usia = usiaKehamilan(hpht, p.tanggal)
  if (sebelum && p.bb != null && sebelum.bb != null && usia?.minggu >= 13) {
    const hari = (tgl(p.tanggal) - tgl(sebelum.tanggal)) / HARI
    const naik = p.bb - sebelum.bb
    if (hari >= 21 && (naik / hari) * 30 < 1)
      f('pembinaan', `${naik >= 0 ? '+' : '−'} ${id(Math.abs(naik))} kg`, 'Berat Badan', 'Kenaikan Berat Badan', 'Kenaikan belum sesuai target acuan (minimal 1 kg per bulan)')
  }
  return { status: terberat(faktor), faktor }
}

// Metode KMS: N = berat naik dari kunjungan sebelumnya, T = tetap/turun. 1T → pembinaan, 2T berturut → pantauan.
export function trenBalita(riwayat) {
  return riwayat.map((p, i) => (i === 0 || p.bb == null || riwayat[i - 1].bb == null ? null : p.bb > riwayat[i - 1].bb ? 'N' : 'T'))
}

const JUDUL_GIZI = { bbU: 'BB/U', tbU: 'TB/U' }
const KET_GIZI = {
  pantauan: 'Di bawah −3 SD atau di atas +3 SD standar WHO (Rujuk ke bidan/puskesmas)',
  pembinaan: 'Di luar batas normal standar WHO (Konseling gizi dan pantau bulan depan)',
}

// anak: { jk, tgl_lahir } untuk z-score WHO; tanpa anak hanya tren KMS yang dinilai.
export function nilaiBalita(riwayat, anak) {
  const tren = trenBalita(riwayat)
  const p = riwayat.at(-1)
  const faktor = []
  const gizi = anak ? nilaiGizi(anak, p) : null
  for (const [k, g] of Object.entries(gizi ?? {})) {
    if (!g?.status) continue
    faktor.push({
      status: g.status,
      nilai: `${g.z > 0 ? '+' : g.z < 0 ? '−' : ''}${id(Math.abs(g.z), 2)} SD`,
      tag: g.dasar ?? JUDUL_GIZI[k],
      judul: g.kategori,
      ket: KET_GIZI[g.status],
    })
  }
  if (tren.at(-1) === 'T') {
    const duaT = tren.at(-2) === 'T'
    const selisih = p.bb - riwayat.at(-2).bb
    faktor.push({
      status: duaT ? 'pantauan' : 'pembinaan',
      nilai: `${selisih >= 0 ? '+' : '−'} ${id(Math.abs(selisih))} kg`,
      tag: duaT ? '2T' : 'T',
      judul: duaT ? 'Berat Badan Tidak Naik 2 Kali' : 'Berat Badan Tidak Naik',
      ket: duaT ? 'Tidak naik dua kunjungan berturut-turut (Rujuk ke bidan)' : 'Tidak naik dari kunjungan sebelumnya',
    })
  }
  return { status: terberat(faktor), faktor, tren: tren.at(-1), gizi }
}

// Menilai ulang semua pemeriksaan satu kehamilan/balita, karena mengubah satu kunjungan memengaruhi penilaian kunjungan sesudahnya.
export async function hitungUlang(db, jenis, subjekId) {
  const kolom = jenis === 'ibu' ? 'kehamilan_id' : 'balita_id'
  const [rows] = await db.query(`SELECT id, tanggal, bb, tb, lila, sistolik, diastolik, hb, status FROM pemeriksaan WHERE ${kolom} = ? ORDER BY tanggal, id`, [subjekId])
  const angka = rows.map((r) => ({ ...r, bb: num(r.bb), tb: num(r.tb), lila: num(r.lila), hb: num(r.hb) }))
  let hpht = null, anak = null
  if (jenis === 'ibu') [[{ hpht }]] = await db.query('SELECT hpht FROM kehamilan WHERE id = ?', [subjekId])
  else [[anak]] = await db.query('SELECT jk, tgl_lahir FROM balita WHERE id = ?', [subjekId])
  for (let i = 0; i < angka.length; i++) {
    const riwayat = angka.slice(0, i + 1)
    const { status } = jenis === 'ibu' ? nilaiIbu(riwayat, hpht) : nilaiBalita(riwayat, anak)
    if (status !== rows[i].status) await db.query('UPDATE pemeriksaan SET status = ? WHERE id = ?', [status, rows[i].id])
  }
}

// mysql2 mengembalikan DECIMAL sebagai string.
export const num = (v) => (v == null ? null : Number(v))

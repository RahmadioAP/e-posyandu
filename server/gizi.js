// Status gizi balita dari z-score standar WHO 2006, dengan kategori Permenkes No. 2 Tahun 2020.
// Tabel LMS ada di server/who (lihat SUMBER.md).
import { readFileSync } from 'node:fs'

function baca(nama) {
  const peta = { 1: new Map(), 2: new Map() }
  for (const baris of readFileSync(new URL(`./who/${nama}.txt`, import.meta.url), 'utf8').trim().split(/\r?\n/).slice(1)) {
    const [sex, kunci, l, m, s] = baris.split('\t')
    peta[sex].set(Number(kunci).toFixed(1), { l: +l, m: +m, s: +s })
  }
  return peta
}
const TABEL = { bbU: baca('weianthro'), tbU: baca('lenanthro'), bbPb: baca('wflanthro'), bbTb: baca('wfhanthro') }

const HARI = 864e5
export const umurHari = (lahir, pada) => Math.round((Date.parse(pada + 'T00:00:00Z') - Date.parse(lahir + 'T00:00:00Z')) / HARI)
const nilaiPada = ({ l, m, s }, z) => m * (1 + l * s * z) ** (1 / l)

// z = ((X/M)^L − 1) / (L·S); untuk indikator berat, |z| > 3 dihitung ulang memakai jarak SD 2–3 (metode WHO).
function zScore(x, lms, sesuaikan) {
  const { l, m, s } = lms
  let z = ((x / m) ** l - 1) / (l * s)
  if (sesuaikan && z > 3) { const sd3 = nilaiPada(lms, 3); z = 3 + (x - sd3) / (sd3 - nilaiPada(lms, 2)) }
  if (sesuaikan && z < -3) { const sd3 = nilaiPada(lms, -3); z = -3 + (x - sd3) / (nilaiPada(lms, -2) - sd3) }
  return Math.round(z * 100) / 100
}

// LMS untuk panjang/tinggi di antara langkah 0,1 cm diinterpolasi linear.
function lmsPanjang(peta, cm) {
  const bawah = Math.floor(cm * 10 + 1e-9) / 10, atas = Math.round((bawah + 0.1) * 10) / 10
  const a = peta.get(bawah.toFixed(1)), b = peta.get(atas.toFixed(1))
  if (!a) return null
  if (!b || cm === bawah) return a
  const t = (cm - bawah) / 0.1
  return { l: a.l + (b.l - a.l) * t, m: a.m + (b.m - a.m) * t, s: a.s + (b.s - a.s) * t }
}

// Kategori Permenkes 2/2020. status: dampak ke status pemeriksaan (null = tidak memengaruhi).
const KATEGORI = {
  bbU: [[-3, 'Berat badan sangat kurang', 'pantauan'], [-2, 'Berat badan kurang', 'pembinaan'], [1, 'Berat badan normal', null], [Infinity, 'Risiko berat badan lebih', null]],
  tbU: [[-3, 'Sangat pendek', 'pantauan'], [-2, 'Pendek', 'pembinaan'], [3, 'Normal', null], [Infinity, 'Tinggi', null]],
  bbTb: [[-3, 'Gizi buruk', 'pantauan'], [-2, 'Gizi kurang', 'pembinaan'], [1, 'Gizi baik', null], [2, 'Berisiko gizi lebih', null], [3, 'Gizi lebih', 'pembinaan'], [Infinity, 'Obesitas', 'pantauan']],
}
// Batas nilai tidak wajar WHO: kemungkinan salah ukur atau salah ketik.
const WAJAR = { bbU: [-6, 5], tbU: [-6, 6], bbTb: [-5, 5] }

function kategori(jenis, z) {
  if (z < WAJAR[jenis][0] || z > WAJAR[jenis][1]) return { z, kategori: 'Periksa ulang pengukuran', status: null, tidakWajar: true }
  // Batas bawah "< -3" dan "< -2"; batas atas "≤ +1", "≤ +2", "≤ +3".
  const [, nama, status] = KATEGORI[jenis].find(([batas], i) => (i < 2 ? z < batas : z <= batas))
  return { z, kategori: nama, status }
}

// anak: { jk: 'L'|'P', tgl_lahir }, ukur: { tanggal, bb, tb }. Indikator yang tidak bisa dihitung bernilai null.
// shortcut: posisi ukur tidak dicatat; dianggap telentang (PB) di bawah 24 bulan dan berdiri (TB) sesudahnya, tanpa koreksi 0,7 cm.
export function nilaiGizi(anak, ukur) {
  const sex = anak.jk === 'L' ? 1 : 2
  const hari = umurHari(anak.tgl_lahir, ukur.tanggal)
  if (hari < 0 || hari > 1826) return { bbU: null, tbU: null, bbTb: null }
  const umur = TABEL.bbU[sex].get(hari.toFixed(1))
  const pjg = TABEL.tbU[sex].get(hari.toFixed(1))
  const bawah2 = hari < 731
  const lmsBbTb = ukur.tb != null && lmsPanjang((bawah2 ? TABEL.bbPb : TABEL.bbTb)[sex], ukur.tb)
  return {
    bbU: ukur.bb != null ? kategori('bbU', zScore(ukur.bb, umur, true)) : null,
    tbU: ukur.tb != null ? kategori('tbU', zScore(ukur.tb, pjg, false)) : null,
    bbTb: ukur.bb != null && lmsBbTb ? { ...kategori('bbTb', zScore(ukur.bb, lmsBbTb, true)), dasar: bawah2 ? 'BB/PB' : 'BB/TB' } : null,
  }
}

// Garis standar BB/U per bulan (0–60) untuk grafik KMS: −3, −2, median, +2, +3 SD.
export function kurvaBbU(jk) {
  const peta = TABEL.bbU[jk === 'L' ? 1 : 2]
  const bulan = Array.from({ length: 61 }, (_, i) => i)
  const sd = Object.fromEntries([-3, -2, 0, 2, 3].map((z) => [z, bulan.map((b) => +nilaiPada(peta.get(Math.min(1826, Math.round(b * 30.4375)).toFixed(1)), z).toFixed(2))]))
  return { bulan, sd }
}

import test from 'node:test'
import assert from 'node:assert/strict'
import { nilaiGizi, kurvaBbU, umurHari } from './gizi.js'

const L = { jk: 'L', tgl_lahir: '2025-01-01' }
const P = { jk: 'P', tgl_lahir: '2024-01-01' }
// Tabel WHO bulanan dicetak 1 desimal.
const dekat = (a, b, tol = 0.06) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b}`)

test('kurva BB/U laki-laki 12 bulan sesuai tabel WHO', () => {
  const k = kurvaBbU('L')
  dekat(k.sd[0][12], 9.6); dekat(k.sd[-2][12], 7.7); dekat(k.sd[-3][12], 6.9); dekat(k.sd[2][12], 12.0); dekat(k.sd[3][12], 13.3)
})

test('z-score BB/U dan kategori Permenkes', () => {
  const pada = '2026-01-01' // 365 hari
  assert.equal(umurHari(L.tgl_lahir, pada), 365)
  dekat(nilaiGizi(L, { tanggal: pada, bb: 9.6 }).bbU.z, 0, 0.1)
  assert.equal(nilaiGizi(L, { tanggal: pada, bb: 9.6 }).bbU.kategori, 'Berat badan normal')
  assert.equal(nilaiGizi(L, { tanggal: pada, bb: 7.4 }).bbU.kategori, 'Berat badan kurang')
  assert.equal(nilaiGizi(L, { tanggal: pada, bb: 6.5 }).bbU.status, 'pantauan')
  // di atas +3 SD memakai penyesuaian WHO: 3 + (14 − 13,3) / (13,3 − 12,0) ≈ 3,5
  dekat(nilaiGizi(L, { tanggal: pada, bb: 14 }).bbU.z, 3.5, 0.1)
  assert.equal(nilaiGizi(L, { tanggal: pada, bb: 30 }).bbU.tidakWajar, true)
})

test('TB/U stunting dan BB/PB vs BB/TB menurut umur', () => {
  const g1 = nilaiGizi(P, { tanggal: '2025-07-01', bb: 9, tb: 69 }) // ±18 bulan, PB pendek sekali
  assert.equal(g1.tbU.kategori, 'Sangat pendek')
  assert.equal(g1.bbTb.dasar, 'BB/PB')
  const g2 = nilaiGizi(P, { tanggal: '2026-07-01', bb: 12, tb: 88.4 }) // ±30 bulan
  assert.equal(g2.bbTb.dasar, 'BB/TB')
  assert.equal(g2.tbU.kategori, 'Normal')
  assert.equal(nilaiGizi(P, { tanggal: '2026-07-01', bb: 12, tb: null }).bbTb, null)
  assert.deepEqual(nilaiGizi(P, { tanggal: '2030-01-01', bb: 12, tb: 100 }), { bbU: null, tbU: null, bbTb: null })
})

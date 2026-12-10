import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nilaiIbu, nilaiBalita, usiaKehamilan, usiaBulan } from './risiko.js'

const p = (tanggal, x = {}) => ({ tanggal, bb: 60, lila: 26, sistolik: 110, diastolik: 70, hb: null, ...x })

test('usia kehamilan dan balita', () => {
  assert.deepEqual(usiaKehamilan('2026-05-09', '2026-11-06'), { minggu: 25, trimester: 2 })
  assert.equal(usiaKehamilan('2026-09-01', '2026-11-06').trimester, 1)
  assert.equal(usiaBulan('2022-05-15', '2026-11-06'), 53)
  assert.equal(usiaBulan('2026-03-06', '2026-11-06'), 8)
  assert.equal(usiaBulan('2026-03-07', '2026-11-06'), 7)
})

test('ibu: sehat bila semua dalam batas acuan', () => {
  assert.equal(nilaiIbu([p('2026-10-02', { bb: 60 }), p('2026-11-06', { bb: 61.5 })], '2026-05-09').status, 'sehat')
})

test('ibu: tensi tinggi, LILA < 23, atau Hb < 11 perlu pantauan', () => {
  assert.equal(nilaiIbu([p('2026-11-06', { sistolik: 140 })], null).status, 'pantauan')
  assert.equal(nilaiIbu([p('2026-11-06', { diastolik: 90 })], null).status, 'pantauan')
  assert.equal(nilaiIbu([p('2026-11-06', { lila: 22.9 })], null).status, 'pantauan')
  assert.equal(nilaiIbu([p('2026-11-06', { hb: 10.9 })], null).status, 'pantauan')
})

test('ibu: LILA mendekati batas atau BB naik < 1 kg/bulan perlu pembinaan', () => {
  assert.equal(nilaiIbu([p('2026-11-06', { lila: 23.2 })], null).status, 'pembinaan')
  const r = nilaiIbu([p('2026-10-02', { bb: 48.1 }), p('2026-11-06', { bb: 48.6 })], '2026-06-10')
  assert.equal(r.status, 'pembinaan')
  assert.equal(r.faktor[0].nilai, '+ 0,5 kg')
  // Trimester 1 dan jarak kunjungan < 3 minggu tidak dinilai kenaikannya.
  assert.equal(nilaiIbu([p('2026-10-02', { bb: 48 }), p('2026-11-06', { bb: 48 })], '2026-09-01').status, 'sehat')
  assert.equal(nilaiIbu([p('2026-11-01', { bb: 48 }), p('2026-11-06', { bb: 48 })], '2026-05-01').status, 'sehat')
})

test('ibu: faktor terberat menentukan status', () => {
  const r = nilaiIbu([p('2026-11-06', { lila: 23.2, sistolik: 145, diastolik: 95 })], null)
  assert.equal(r.status, 'pantauan')
  assert.equal(r.faktor.length, 2)
})

test('balita: metode N/T KMS', () => {
  const b = (...bb) => bb.map((v, i) => ({ tanggal: `2026-0${i + 1}-01`, bb: v }))
  assert.equal(nilaiBalita(b(10)).status, 'sehat')
  assert.equal(nilaiBalita(b(10, 10.2)).status, 'sehat')
  assert.equal(nilaiBalita(b(10, 10.2)).tren, 'N')
  assert.equal(nilaiBalita(b(10, 10.2, 10.2)).status, 'pembinaan')
  assert.equal(nilaiBalita(b(12.1, 12.1, 11.8)).status, 'pantauan')
  assert.equal(nilaiBalita(b(12.1, 12.1, 11.8, 11.9)).status, 'sehat')
})

test('balita: z-score WHO ikut menentukan status', () => {
  const anak = { jk: 'P', tgl_lahir: '2024-01-01' }
  const normal = nilaiBalita([{ tanggal: '2026-07-01', bb: 12, tb: 88.4 }], anak)
  assert.equal(normal.status, 'sehat')
  assert.equal(normal.gizi.tbU.kategori, 'Normal')
  const pendek = nilaiBalita([{ tanggal: '2026-07-01', bb: 11, tb: 82 }], anak)
  assert.equal(pendek.gizi.tbU.kategori, 'Pendek')
  assert.equal(pendek.status, 'pembinaan')
  const sangatPendek = nilaiBalita([{ tanggal: '2025-07-01', bb: 9, tb: 69 }], anak)
  assert.equal(sangatPendek.status, 'pantauan')
  assert.ok(sangatPendek.faktor.some((f) => f.judul === 'Sangat pendek' && f.tag === 'TB/U'))
})

// Menilai ulang status semua pemeriksaan dengan aturan terbaru (server/risiko.js, server/gizi.js).
// Jalankan setelah aturan penilaian berubah: npm run db:nilai-ulang
import { pool } from './db.js'
import { hitungUlang } from './risiko.js'

const [[{ sebelum }]] = await pool.query("SELECT GROUP_CONCAT(CONCAT(id, ':', COALESCE(status, '')) ORDER BY id) AS sebelum FROM pemeriksaan")
const [kehamilan] = await pool.query('SELECT DISTINCT kehamilan_id AS id FROM pemeriksaan WHERE kehamilan_id IS NOT NULL')
const [balita] = await pool.query('SELECT DISTINCT balita_id AS id FROM pemeriksaan WHERE balita_id IS NOT NULL')
for (const { id } of kehamilan) await hitungUlang(pool, 'ibu', id)
for (const { id } of balita) await hitungUlang(pool, 'balita', id)
const [[{ sesudah }]] = await pool.query("SELECT GROUP_CONCAT(CONCAT(id, ':', COALESCE(status, '')) ORDER BY id) AS sesudah FROM pemeriksaan")
const a = (sebelum ?? '').split(','), b = (sesudah ?? '').split(',')
const berubah = b.filter((x, i) => x !== a[i])
console.log(`${kehamilan.length} kehamilan dan ${balita.length} balita dinilai ulang; ${berubah.length} status pemeriksaan berubah.`)
if (berubah.length) console.log('Berubah (id:status baru):', berubah.join(', '))
await pool.end()

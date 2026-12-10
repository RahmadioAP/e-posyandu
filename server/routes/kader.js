import { Router } from 'express'
import { pool } from '../db.js'
import { wajib, hashSandi, hapusSesiAkun, sandiSementara } from '../auth.js'
import { galat, idParam, nik, isi, wa } from '../validasi.js'
import { catat } from '../catat.js'

const r = Router()

// Kader aktif di posyandu yang sama, untuk pilihan "Kader pemeriksa".
r.get('/aktif', wajib('kader'), async (req, res) => {
  const [rows] = await pool.query("SELECT id, nama FROM kader WHERE posyandu_id = ? AND status = 'aktif' ORDER BY nama", [req.akun.posyandu_id])
  res.json(rows)
})

// Persetujuan akun kader baru: hanya koordinator, hanya untuk posyandu miliknya sendiri.
r.get('/pendaftar', wajib('kader', { koordinator: true }), async (req, res) => {
  const [rows] = await pool.query(
    "SELECT id, nama, email, created_at FROM kader WHERE posyandu_id = ? AND status = 'menunggu' ORDER BY created_at",
    [req.akun.posyandu_id])
  res.json(rows)
})

r.post('/pendaftar/:id', wajib('kader', { koordinator: true }), async (req, res) => {
  const status = { setujui: 'aktif', tolak: 'ditolak' }[req.body?.aksi]
  if (!status) return res.status(400).json({ error: 'Aksi harus setujui atau tolak' })
  const [[k]] = await pool.query('SELECT nama, email FROM kader WHERE id = ? AND posyandu_id = ?', [Number(req.params.id) || 0, req.akun.posyandu_id])
  const [hasil] = await pool.query(
    "UPDATE kader SET status = ?, disetujui_oleh = ?, disetujui_at = NOW() WHERE id = ? AND posyandu_id = ? AND status = 'menunggu'",
    [status, req.akun.id, Number(req.params.id) || 0, req.akun.posyandu_id])
  if (!hasil.affectedRows) return res.status(404).json({ error: 'Pendaftar tidak ditemukan atau sudah diproses' })
  await catat(req, status === 'aktif' ? 'Menyetujui pendaftaran kader' : 'Menolak pendaftaran kader', `${k.nama} (${k.email})`)
  res.json({ ok: true })
})

// ---------- Kelola kader (koordinator) ----------
const koordinator = wajib('kader', { koordinator: true })

// Kontak bidan pembina posyandu untuk tombol "Tanya Bidan".
r.get('/bidan', wajib('kader'), async (req, res) => {
  const [[p]] = await pool.query('SELECT bidan_nama AS nama, bidan_wa AS wa FROM posyandu WHERE id = ?', [req.akun.posyandu_id])
  res.json(p)
})

r.put('/bidan', koordinator, async (req, res) => {
  const kosong = !req.body?.nama?.trim() && !req.body?.wa?.trim()
  const nama = kosong ? null : isi(req.body.nama, 'Nama bidan', 100)
  const no = kosong ? null : wa(req.body.wa?.trim())
  await pool.query('UPDATE posyandu SET bidan_nama = ?, bidan_wa = ? WHERE id = ?', [nama, no, req.akun.posyandu_id])
  await catat(req, nama ? 'Mengubah kontak bidan' : 'Mengosongkan kontak bidan', nama && `${nama} (${no})`)
  res.json({ nama, wa: no })
})

r.get('/tim', koordinator, async (req, res) => {
  const [rows] = await pool.query(
    "SELECT id, nama, email, jabatan, peran, status, wajib_ganti_sandi, disetujui_at FROM kader WHERE posyandu_id = ? AND status IN ('aktif', 'nonaktif') ORDER BY status, peran = 'koordinator' DESC, nama",
    [req.akun.posyandu_id])
  res.json(rows)
})

// Kader lain di posyandu yang sama; koordinator tidak mengubah akunnya sendiri atau koordinator lain lewat sini.
async function anggota(req) {
  const [[k]] = await pool.query("SELECT id, nama, peran, status FROM kader WHERE id = ? AND posyandu_id = ? AND status IN ('aktif', 'nonaktif')", [idParam(req), req.akun.posyandu_id])
  if (!k) throw galat(404, 'Kader tidak ditemukan')
  if (k.id === req.akun.id) throw galat(400, 'Untuk akun sendiri, gunakan menu Ganti Kata Sandi')
  if (k.peran === 'koordinator') throw galat(403, 'Akun koordinator lain tidak dapat diubah dari sini')
  return k
}

r.post('/tim/:id/status', koordinator, async (req, res) => {
  const k = await anggota(req)
  const status = req.body?.aktif === true ? 'aktif' : req.body?.aktif === false ? 'nonaktif' : null
  if (!status) throw galat(400, 'Status tidak valid')
  await pool.query('UPDATE kader SET status = ? WHERE id = ?', [status, k.id])
  if (status === 'nonaktif') await hapusSesiAkun('kader', k.id)
  await catat(req, status === 'aktif' ? 'Mengaktifkan kader' : 'Menonaktifkan kader', k.nama)
  res.json({ ok: true })
})

r.post('/tim/:id/sandi', koordinator, async (req, res) => {
  const k = await anggota(req)
  const sandi = sandiSementara()
  await pool.query('UPDATE kader SET password_hash = ?, wajib_ganti_sandi = TRUE WHERE id = ?', [await hashSandi(sandi), k.id])
  await hapusSesiAkun('kader', k.id)
  await catat(req, 'Atur ulang sandi kader', k.nama)
  res.json({ nama: k.nama, sandi })
})

// ---------- Atur ulang sandi warga (semua kader) ----------
// Hanya warga yang data ibunya tercatat di posyandu kader ini; kader diharapkan mencocokkan KTP/Buku KIA lebih dulu.
r.post('/warga-sandi', wajib('kader'), async (req, res) => {
  const n = nik(req.body?.nik)
  const [[w]] = await pool.query(
    `SELECT w.id, w.nama FROM warga w JOIN ibu i ON i.nik = w.nik
     WHERE w.nik = ? AND i.posyandu_id = ? AND i.dihapus_at IS NULL`, [n, req.akun.posyandu_id])
  if (!w) throw galat(404, 'Akun warga dengan NIK ini tidak ditemukan di Posyandu Anda')
  const sandi = sandiSementara()
  await pool.query('UPDATE warga SET password_hash = ?, wajib_ganti_sandi = TRUE WHERE id = ?', [await hashSandi(sandi), w.id])
  await hapusSesiAkun('warga', w.id)
  await catat(req, 'Atur ulang sandi warga', `${w.nama} (NIK ${n})`)
  res.json({ nama: w.nama, sandi })
})

// Riwayat tindakan sensitif di posyandu ini, terbaru dulu.
r.get('/aktivitas', koordinator, async (req, res) => {
  const [rows] = await pool.query(
    `SELECT l.id, l.aksi, l.sasaran, l.created_at, k.nama AS pelaku
     FROM log_aktivitas l JOIN kader k ON k.id = l.kader_id
     WHERE l.posyandu_id = ? ORDER BY l.id DESC LIMIT 200`, [req.akun.posyandu_id])
  res.json(rows)
})

export default r

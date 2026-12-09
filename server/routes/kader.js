import { Router } from 'express'
import { pool } from '../db.js'
import { wajib } from '../auth.js'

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
  const [hasil] = await pool.query(
    "UPDATE kader SET status = ?, disetujui_oleh = ?, disetujui_at = NOW() WHERE id = ? AND posyandu_id = ? AND status = 'menunggu'",
    [status, req.akun.id, Number(req.params.id) || 0, req.akun.posyandu_id])
  if (!hasil.affectedRows) return res.status(404).json({ error: 'Pendaftar tidak ditemukan atau sudah diproses' })
  res.json({ ok: true })
})

export default r

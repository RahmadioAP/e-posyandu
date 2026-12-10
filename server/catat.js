import { pool } from './db.js'

// Mencatat tindakan sensitif seorang kader ke log_aktivitas. Jangan pernah menyertakan kata sandi.
export const catat = (req, aksi, sasaran = null) =>
  pool.query('INSERT INTO log_aktivitas (posyandu_id, kader_id, aksi, sasaran) VALUES (?, ?, ?, ?)', [req.akun.posyandu_id, req.akun.id, aksi, sasaran])

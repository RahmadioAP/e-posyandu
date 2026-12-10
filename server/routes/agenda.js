// Agenda kegiatan Posyandu, dikelola kader. Warga melihatnya lewat /api/warga/saya.
import { Router } from 'express'
import { pool } from '../db.js'
import { wajib } from '../auth.js'
import { galat, hariIni, teks, isi, tanggal, jam, idParam, tambahHari } from '../validasi.js'
import { catat } from '../catat.js'

const r = Router()
const kader = wajib('kader')
const SASARAN = ['semua', 'balita', 'ibu']

function bacaAgenda(b = {}) {
  const data = {
    tanggal: tanggal(b.tanggal, 'Tanggal', { bolehNanti: true }),
    jam_mulai: jam(b.jam_mulai, 'Jam mulai'),
    jam_selesai: jam(b.jam_selesai, 'Jam selesai'),
    kategori: isi(b.kategori, 'Kategori', 50),
    sasaran: SASARAN.includes(b.sasaran) ? b.sasaran : 'semua',
    judul: isi(b.judul, 'Judul kegiatan', 150),
    deskripsi: teks(b.deskripsi, 2000) || null,
    catatan: teks(b.catatan, 100) || null,
    lokasi: teks(b.lokasi, 100) || null,
    penanggung_jawab: teks(b.penanggung_jawab, 100) || null,
  }
  if (data.jam_selesai <= data.jam_mulai) throw galat(400, 'Jam selesai harus setelah jam mulai')
  // Agenda dibuat untuk ke depan; tanggal lampau hanya boleh untuk koreksi data yang sudah ada.
  if (data.tanggal > tambahHari(hariIni(), 366)) throw galat(400, 'Tanggal paling jauh satu tahun dari hari ini')
  return data
}

async function ambil(id, posyandu) {
  const [[a]] = await pool.query('SELECT * FROM agenda WHERE id = ? AND posyandu_id = ?', [id, posyandu])
  if (!a) throw galat(404, 'Agenda tidak ditemukan')
  return a
}

// ?semua=1 menyertakan agenda yang sudah lewat (90 hari terakhir).
r.get('/', kader, async (req, res) => {
  const dari = req.query.semua ? tambahHari(hariIni(), -90) : hariIni()
  const [rows] = await pool.query('SELECT * FROM agenda WHERE posyandu_id = ? AND tanggal >= ? ORDER BY tanggal, jam_mulai', [req.akun.posyandu_id, dari])
  res.json(rows)
})

r.post('/', kader, async (req, res) => {
  const data = bacaAgenda(req.body)
  if (data.tanggal < hariIni()) throw galat(400, 'Tanggal agenda baru tidak boleh sebelum hari ini')
  const [h] = await pool.query('INSERT INTO agenda SET ?', [{ ...data, posyandu_id: req.akun.posyandu_id }])
  res.status(201).json({ id: h.insertId })
})

r.put('/:id', kader, async (req, res) => {
  const a = await ambil(idParam(req), req.akun.posyandu_id)
  await pool.query('UPDATE agenda SET ? WHERE id = ?', [bacaAgenda(req.body), a.id])
  res.json({ ok: true })
})

r.delete('/:id', kader, async (req, res) => {
  const a = await ambil(idParam(req), req.akun.posyandu_id)
  await pool.query('DELETE FROM agenda WHERE id = ?', [a.id])
  await catat(req, 'Menghapus agenda', `${a.judul} (${a.tanggal})`)
  res.json({ ok: true })
})

export default r

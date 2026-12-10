// Data untuk warga yang login: hanya data ibu dengan NIK yang sama dengan akunnya, beserta anak-anaknya.
import { Router } from 'express'
import { pool } from '../db.js'
import { wajib } from '../auth.js'
import { hariIni, isi, tanggal, wa } from '../validasi.js'
import { nilaiIbu, nilaiBalita, trenBalita, usiaKehamilan, usiaBulan, num } from '../risiko.js'
import { nilaiGizi } from '../gizi.js'

const r = Router()
const warga = wajib('warga')

const angkaUkur = (p) => ({ ...p, bb: num(p.bb), tb: num(p.tb), lk: num(p.lk), lila: num(p.lila), hb: num(p.hb) })
const PERIKSA = `SELECT p.id, p.tanggal, p.bb, p.tb, p.lk, p.lila, p.sistolik, p.diastolik, p.hb, p.status, p.catatan, COALESCE(k.nama, p.petugas) AS pemeriksa
  FROM pemeriksaan p LEFT JOIN kader k ON k.id = p.kader_id`

r.get('/saya', warga, async (req, res) => {
  const today = hariIni()
  const [[akun]] = await pool.query('SELECT nik, nama, suami, wa, alamat, tgl_lahir, peran FROM warga WHERE id = ?', [req.akun.id])
  const [[ibu]] = await pool.query(
    'SELECT i.*, p.nama AS posyandu, p.desa, p.bidan_nama, p.bidan_wa FROM ibu i JOIN posyandu p ON p.id = i.posyandu_id WHERE i.nik = ? AND i.dihapus_at IS NULL', [akun.nik])

  let kehamilan = [], anak = [], kontak = [], agenda
  if (ibu) {
    const [ks] = await pool.query('SELECT id, ke, gpa, hpht, hpl, status FROM kehamilan WHERE ibu_id = ? ORDER BY ke DESC', [ibu.id])
    kehamilan = await Promise.all(ks.map(async (k) => {
      const [rows] = await pool.query(PERIKSA + ' WHERE p.kehamilan_id = ? ORDER BY p.tanggal, p.id', [k.id])
      const riwayat = rows.map((p) => ({ ...angkaUkur(p), usia: usiaKehamilan(k.hpht, p.tanggal) }))
      return { ...k, usia: k.status === 'aktif' ? usiaKehamilan(k.hpht, today) : null, riwayat, penilaian: riwayat.length ? nilaiIbu(riwayat, k.hpht) : null }
    }))
    const [bs] = await pool.query('SELECT id, nama, jk, tgl_lahir FROM balita WHERE ibu_id = ? AND dihapus_at IS NULL ORDER BY tgl_lahir', [ibu.id])
    anak = await Promise.all(bs.map(async (b) => {
      const [rows] = await pool.query(PERIKSA + ' WHERE p.balita_id = ? ORDER BY p.tanggal, p.id', [b.id])
      const riwayat = rows.map((p) => ({ ...angkaUkur(p), usia: usiaBulan(b.tgl_lahir, p.tanggal) }))
      const tren = trenBalita(riwayat)
      return { ...b, usia: usiaBulan(b.tgl_lahir, today), riwayat: riwayat.map((p, i) => ({ ...p, tren: tren[i], gizi: nilaiGizi(b, p) })), penilaian: riwayat.length ? nilaiBalita(riwayat, b) : null }
    }))
    ;[kontak] = await pool.query(
      "SELECT nama, wa, jabatan, peran FROM kader WHERE posyandu_id = ? AND status = 'aktif' AND wa IS NOT NULL ORDER BY peran = 'koordinator' DESC, nama", [ibu.posyandu_id])
    ;[agenda] = await pool.query('SELECT * FROM agenda WHERE posyandu_id = ? AND tanggal >= ? ORDER BY tanggal, jam_mulai', [ibu.posyandu_id, today])
  } else {
    // shortcut: warga yang belum dicatat kader belum terikat ke posyandu mana pun; tampilkan semua jadwal. Perlu pilihan posyandu saat registrasi bila ada lebih dari satu posyandu.
    ;[agenda] = await pool.query('SELECT * FROM agenda WHERE tanggal >= ? ORDER BY tanggal, jam_mulai', [today])
  }

  res.json({
    akun,
    // Data ibu yang dicatat kader; null bila NIK ini belum didaftarkan di Posyandu.
    ibu: ibu && { nama: ibu.nama, tgl_lahir: ibu.tgl_lahir, suami: ibu.suami, pekerjaan_suami: ibu.pekerjaan_suami, wa: ibu.wa, alamat: [ibu.alamat, ibu.rt_rw].filter(Boolean).join(' - '), posyandu: ibu.posyandu, desa: ibu.desa },
    bidan: ibu?.bidan_wa ? { nama: ibu.bidan_nama, wa: ibu.bidan_wa } : null,
    kehamilan, anak, kontak, agenda,
  })
})

// Warga mengubah data dirinya. NIK tidak bisa diubah karena menjadi penghubung ke data Posyandu dan ID login.
r.put('/saya', warga, async (req, res) => {
  const b = req.body ?? {}
  const data = {
    nama: isi(b.nama, 'Nama', 100),
    suami: isi(b.suami, 'Nama suami', 100),
    tgl_lahir: tanggal(b.tgl_lahir, 'Tanggal lahir'),
    wa: wa(b.wa),
    alamat: isi(b.alamat, 'Alamat', 255),
  }
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    await conn.query('UPDATE warga SET ? WHERE id = ?', [data, req.akun.id])
    await conn.query('UPDATE ibu SET ?, rt_rw = NULL WHERE nik = ? AND dihapus_at IS NULL', [data, req.akun.nik])
    await conn.commit()
  } catch (err) {
    await conn.rollback()
    throw err
  } finally {
    conn.release()
  }
  res.json({ ok: true })
})

export default r

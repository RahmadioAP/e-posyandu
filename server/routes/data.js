// Data peserta dan pemeriksaan untuk kader. Setiap kueri dibatasi ke posyandu milik kader yang login.
import { Router } from 'express'
import { pool } from '../db.js'
import { wajib } from '../auth.js'
import { nilaiIbu, nilaiBalita, trenBalita, hitungUlang, usiaKehamilan, usiaBulan, num } from '../risiko.js'

const r = Router()
const kader = wajib('kader')

// ---------- Validasi masukan ----------
export const galat = (status, pesan) => Object.assign(new Error(pesan), { status, pesan })
const hariIni = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10) // WIB
const teks = (v, maks = 150) => (typeof v === 'string' ? v.trim().slice(0, maks) : '')
function isi(v, label, maks) {
  const t = teks(v, maks)
  if (!t) throw galat(400, `${label} wajib diisi`)
  return t
}
function nik(v, label = 'NIK') {
  if (!/^\d{16}$/.test(v ?? '')) throw galat(400, `${label} harus 16 digit angka`)
  return v
}
function tanggal(v, label) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v ?? '') || Number.isNaN(Date.parse(v))) throw galat(400, `${label} tidak valid`)
  if (v > hariIni()) throw galat(400, `${label} tidak boleh setelah hari ini`)
  return v
}
function angka(v, label, min, maks, { opsional = false } = {}) {
  if (v === '' || v == null) {
    if (opsional) return null
    throw galat(400, `${label} wajib diisi`)
  }
  const n = Number(v)
  if (!Number.isFinite(n) || n < min || n > maks) throw galat(400, `${label} harus antara ${min} dan ${maks}`)
  return n
}
const wa = (v) => {
  if (!/^08\d{8,11}$/.test(v ?? '')) throw galat(400, 'Nomor WhatsApp diawali 08, 10–13 digit')
  return v
}
const idParam = (req) => Number(req.params.id) || 0
const tambahHari = (s, n) => new Date(Date.parse(s + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10)

// ---------- Ibu ----------
async function ambilIbu(id, posyandu) {
  const [[ibu]] = await pool.query('SELECT * FROM ibu WHERE id = ? AND posyandu_id = ? AND dihapus_at IS NULL', [id, posyandu])
  if (!ibu) throw galat(404, 'Data ibu tidak ditemukan')
  return ibu
}

// Daftar Ibu Hamil: ibu yang punya catatan kehamilan, atau yang baru didaftarkan dan belum punya balita.
r.get('/ibu', kader, async (req, res) => {
  const [rows] = await pool.query(`
    SELECT i.id, i.nik, i.nama, i.suami, i.tgl_lahir, i.alamat, i.rt_rw,
      k.id AS kehamilan_id, k.status AS k_status, k.hpht, k.hpl,
      (SELECT MAX(p.tanggal) FROM pemeriksaan p JOIN kehamilan k2 ON k2.id = p.kehamilan_id WHERE k2.ibu_id = i.id) AS kunjungan,
      (SELECT p.status FROM pemeriksaan p WHERE p.kehamilan_id = k.id ORDER BY p.tanggal DESC, p.id DESC LIMIT 1) AS status
    FROM ibu i
    LEFT JOIN kehamilan k ON k.id = (SELECT id FROM kehamilan WHERE ibu_id = i.id ORDER BY status = 'aktif' DESC, ke DESC LIMIT 1)
    WHERE i.posyandu_id = ? AND i.dihapus_at IS NULL
      AND (k.id IS NOT NULL OR NOT EXISTS (SELECT 1 FROM balita b WHERE b.ibu_id = i.id AND b.dihapus_at IS NULL))
    ORDER BY i.nama`, [req.akun.posyandu_id])
  const today = hariIni()
  res.json(rows.map(({ k_status, ...x }) => {
    const hamil = k_status === 'aktif'
    return { ...x, hamil, usia: hamil ? usiaKehamilan(x.hpht, today) : null, kondisi: hamil ? x.status || 'sehat' : x.kehamilan_id ? 'tidak-aktif' : 'baru' }
  }))
})

r.get('/ibu/:id', kader, async (req, res) => {
  const ibu = await ambilIbu(idParam(req), req.akun.posyandu_id)
  const [kehamilan] = await pool.query('SELECT id, ke, gpa, hpht, hpl, status, risiko_awal FROM kehamilan WHERE ibu_id = ? ORDER BY ke DESC', [ibu.id])
  const [periksa] = await pool.query(`
    SELECT p.id, p.kehamilan_id, p.tanggal, p.bb, p.tb, p.lila, p.sistolik, p.diastolik, p.hb, p.status
    FROM pemeriksaan p JOIN kehamilan k ON k.id = p.kehamilan_id WHERE k.ibu_id = ? ORDER BY p.tanggal, p.id`, [ibu.id])
  const today = hariIni()
  const hasil = kehamilan.map((k) => {
    const riwayat = periksa.filter((p) => p.kehamilan_id === k.id)
      .map((p) => ({ ...p, bb: num(p.bb), tb: num(p.tb), lila: num(p.lila), hb: num(p.hb), usia: usiaKehamilan(k.hpht, p.tanggal) }))
    return {
      ...k,
      risiko_awal: k.risiko_awal ? k.risiko_awal.split(',') : [],
      usia: k.status === 'aktif' ? usiaKehamilan(k.hpht, today) : null,
      riwayat,
      penilaian: riwayat.length ? nilaiIbu(riwayat, k.hpht) : null,
    }
  })
  res.json({ ...ibu, kehamilan: hasil })
})

function dataIbu(b) {
  return {
    nik: nik(b.nik),
    nama: isi(b.nama, 'Nama ibu', 100),
    suami: isi(b.suami, 'Nama suami', 100),
    tgl_lahir: tanggal(b.tgl_lahir, 'Tanggal lahir'),
    wa: wa(b.wa),
    alamat: isi(b.alamat, 'Alamat', 255),
  }
}
const NIK_DOBEL = 'NIK sudah terdaftar di E-Posyandu'
// NIK unik juga untuk data yang sudah dihapus; beri tahu kader agar tidak mengira datanya masih tampil.
async function pesanNikDobel(tabel, nikBaru, pesan) {
  const [[x]] = await pool.query(`SELECT dihapus_at FROM ${tabel} WHERE nik = ?`, [nikBaru])
  return galat(409, x?.dihapus_at ? 'NIK ini pernah terdaftar lalu dihapus. Hubungi pengelola sistem untuk memulihkan datanya.' : pesan)
}

r.post('/ibu', kader, async (req, res) => {
  const data = dataIbu(req.body ?? {})
  try {
    const [h] = await pool.query('INSERT INTO ibu SET ?', [{ ...data, posyandu_id: req.akun.posyandu_id }])
    res.status(201).json({ id: h.insertId })
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw await pesanNikDobel('ibu', data.nik, NIK_DOBEL)
    throw err
  }
})

r.put('/ibu/:id', kader, async (req, res) => {
  const ibu = await ambilIbu(idParam(req), req.akun.posyandu_id)
  const data = dataIbu(req.body ?? {})
  try {
    // RT/RW kini ikut di kolom alamat (satu isian di formulir).
    await pool.query('UPDATE ibu SET ?, rt_rw = NULL WHERE id = ?', [data, ibu.id])
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw await pesanNikDobel('ibu', data.nik, NIK_DOBEL)
    throw err
  }
  res.json({ ok: true })
})

r.delete('/ibu/:id', kader, async (req, res) => {
  const ibu = await ambilIbu(idParam(req), req.akun.posyandu_id)
  const [[{ n }]] = await pool.query('SELECT COUNT(*) AS n FROM balita WHERE ibu_id = ? AND dihapus_at IS NULL', [ibu.id])
  if (n) throw galat(409, 'Ibu ini masih memiliki data balita. Hapus atau pindahkan data balitanya terlebih dahulu.')
  await pool.query('UPDATE ibu SET dihapus_at = NOW() WHERE id = ?', [ibu.id])
  res.json({ ok: true })
})

// ---------- Kehamilan ----------
const RISIKO = ['Non-Risiko', 'Hipertensi', 'Anemia']
function dataKehamilan(b) {
  const gpa = teks(b.gpa, 12).toUpperCase()
  if (!/^G\d{1,2}P\d{1,2}A\d{1,2}$/.test(gpa)) throw galat(400, 'Gravida/Paritas harus berformat GxPxAx, contoh G1P0A0')
  const hpht = tanggal(b.hpht, 'HPHT')
  if (hpht < tambahHari(hariIni(), -300)) throw galat(400, 'HPHT lebih dari 300 hari yang lalu')
  const risiko = Array.isArray(b.risiko) ? RISIKO.filter((x) => b.risiko.includes(x)) : []
  return { gpa, hpht, hpl: tambahHari(hpht, 280), risiko_awal: risiko.join(',') || null }
}

r.post('/ibu/:id/kehamilan', kader, async (req, res) => {
  const ibu = await ambilIbu(idParam(req), req.akun.posyandu_id)
  const data = dataKehamilan(req.body ?? {})
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    // Hanya satu kehamilan aktif per ibu; kehamilan sebelumnya dianggap selesai.
    await conn.query("UPDATE kehamilan SET status = 'selesai' WHERE ibu_id = ? AND status = 'aktif'", [ibu.id])
    const [[{ ke }]] = await conn.query('SELECT COALESCE(MAX(ke), 0) + 1 AS ke FROM kehamilan WHERE ibu_id = ? FOR UPDATE', [ibu.id])
    const [h] = await conn.query('INSERT INTO kehamilan SET ?', [{ ...data, ibu_id: ibu.id, ke, status: 'aktif' }])
    await conn.commit()
    res.status(201).json({ id: h.insertId })
  } catch (err) {
    await conn.rollback()
    throw err
  } finally {
    conn.release()
  }
})

r.put('/kehamilan/:id', kader, async (req, res) => {
  const [[k]] = await pool.query(
    'SELECT k.id FROM kehamilan k JOIN ibu i ON i.id = k.ibu_id WHERE k.id = ? AND i.posyandu_id = ? AND i.dihapus_at IS NULL',
    [idParam(req), req.akun.posyandu_id])
  if (!k) throw galat(404, 'Data kehamilan tidak ditemukan')
  await pool.query('UPDATE kehamilan SET ? WHERE id = ?', [dataKehamilan(req.body ?? {}), k.id])
  await hitungUlang(pool, 'ibu', k.id) // HPHT memengaruhi penilaian kenaikan berat badan
  res.json({ ok: true })
})

// ---------- Balita ----------
async function ambilBalita(id, posyandu) {
  const [[b]] = await pool.query(`
    SELECT b.*, i.nik AS nik_ibu, i.nama AS ibu, i.wa AS wa_ibu, i.alamat, i.rt_rw
    FROM balita b JOIN ibu i ON i.id = b.ibu_id
    WHERE b.id = ? AND i.posyandu_id = ? AND b.dihapus_at IS NULL AND i.dihapus_at IS NULL`, [id, posyandu])
  if (!b) throw galat(404, 'Data balita tidak ditemukan')
  return b
}

r.get('/balita', kader, async (req, res) => {
  const [rows] = await pool.query(`
    SELECT b.id, b.nik, b.nama, b.jk, b.tgl_lahir, b.tempat_lahir, b.ayah, i.nama AS ibu, i.alamat, i.rt_rw,
      (SELECT MAX(tanggal) FROM pemeriksaan WHERE balita_id = b.id) AS kunjungan,
      (SELECT status FROM pemeriksaan WHERE balita_id = b.id ORDER BY tanggal DESC, id DESC LIMIT 1) AS status
    FROM balita b JOIN ibu i ON i.id = b.ibu_id
    WHERE i.posyandu_id = ? AND b.dihapus_at IS NULL AND i.dihapus_at IS NULL
    ORDER BY b.nama`, [req.akun.posyandu_id])
  const today = hariIni()
  // Balita = anak di bawah 5 tahun; lebih dari itu dianggap tidak aktif lagi di Posyandu.
  res.json(rows.map((b) => ({ ...b, usia: usiaBulan(b.tgl_lahir, today), aktif: usiaBulan(b.tgl_lahir, today) < 60, status: b.status || 'sehat' })))
})

r.get('/balita/:id', kader, async (req, res) => {
  const b = await ambilBalita(idParam(req), req.akun.posyandu_id)
  const [rows] = await pool.query(`
    SELECT p.id, p.tanggal, p.bb, p.tb, p.lk, p.lila, p.status, COALESCE(k.nama, p.petugas) AS pemeriksa
    FROM pemeriksaan p LEFT JOIN kader k ON k.id = p.kader_id WHERE p.balita_id = ? ORDER BY p.tanggal, p.id`, [b.id])
  const riwayat = rows.map((p) => ({ ...p, bb: num(p.bb), tb: num(p.tb), lk: num(p.lk), lila: num(p.lila), usia: usiaBulan(b.tgl_lahir, p.tanggal) }))
  const tren = trenBalita(riwayat)
  res.json({
    ...b, bb_lahir: num(b.bb_lahir), tb_lahir: num(b.tb_lahir), lk_lahir: num(b.lk_lahir),
    usia: usiaBulan(b.tgl_lahir, hariIni()),
    riwayat: riwayat.map((p, i) => ({ ...p, tren: tren[i] })),
    penilaian: riwayat.length ? nilaiBalita(riwayat) : null,
  })
})

async function dataBalita(b, posyandu) {
  const nikIbu = nik(b.nik_ibu, 'NIK ibu')
  const [[ibu]] = await pool.query('SELECT id FROM ibu WHERE nik = ? AND posyandu_id = ? AND dihapus_at IS NULL', [nikIbu, posyandu])
  if (!ibu) throw galat(400, 'Ibu dengan NIK tersebut belum terdaftar. Tambahkan data ibu terlebih dahulu.')
  if (!['L', 'P'].includes(b.jk)) throw galat(400, 'Pilih jenis kelamin')
  return {
    ibu_id: ibu.id,
    nik: nik(b.nik, 'NIK balita'),
    nama: isi(b.nama, 'Nama balita', 100),
    tgl_lahir: tanggal(b.tgl_lahir, 'Tanggal lahir'),
    jk: b.jk,
    bb_lahir: angka(b.bb_lahir, 'Berat badan lahir', 0.5, 6),
    tb_lahir: angka(b.tb_lahir, 'Panjang badan lahir', 25, 65),
    ayah: teks(b.ayah, 100) || null,
  }
}
const NIK_BALITA_DOBEL = 'NIK balita sudah terdaftar di E-Posyandu'

r.post('/balita', kader, async (req, res) => {
  const data = await dataBalita(req.body ?? {}, req.akun.posyandu_id)
  try {
    const [h] = await pool.query('INSERT INTO balita SET ?', [data])
    res.status(201).json({ id: h.insertId })
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw await pesanNikDobel('balita', data.nik, NIK_BALITA_DOBEL)
    throw err
  }
})

r.put('/balita/:id', kader, async (req, res) => {
  const b = await ambilBalita(idParam(req), req.akun.posyandu_id)
  const data = await dataBalita(req.body ?? {}, req.akun.posyandu_id)
  try {
    await pool.query('UPDATE balita SET ? WHERE id = ?', [data, b.id])
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw await pesanNikDobel('balita', data.nik, NIK_BALITA_DOBEL)
    throw err
  }
  res.json({ ok: true })
})

r.delete('/balita/:id', kader, async (req, res) => {
  const b = await ambilBalita(idParam(req), req.akun.posyandu_id)
  await pool.query('UPDATE balita SET dihapus_at = NOW() WHERE id = ?', [b.id])
  res.json({ ok: true })
})

// ---------- Pemeriksaan ----------
const SELECT_PERIKSA = `
  SELECT p.*, COALESCE(kd.nama, p.petugas) AS pemeriksa,
    COALESCE(b.nama, i.nama) AS nama, COALESCE(b.nik, i.nik) AS nik,
    b.jk, b.tgl_lahir, i.nama AS ibu, k.hpht, k.gpa, k.ibu_id
  FROM pemeriksaan p
  LEFT JOIN balita b ON b.id = p.balita_id
  LEFT JOIN kehamilan k ON k.id = p.kehamilan_id
  JOIN ibu i ON i.id = COALESCE(b.ibu_id, k.ibu_id)
  LEFT JOIN kader kd ON kd.id = p.kader_id
  WHERE i.posyandu_id = ? AND i.dihapus_at IS NULL AND (b.id IS NULL OR b.dihapus_at IS NULL)`

function bentukPeriksa(p) {
  const x = { ...p }
  for (const k of ['bb', 'tb', 'lk', 'lila', 'hb']) x[k] = num(p[k])
  x.usia = p.jenis === 'ibu' ? usiaKehamilan(p.hpht, p.tanggal) : { bulan: usiaBulan(p.tgl_lahir, p.tanggal) }
  return x
}

r.get('/pemeriksaan', kader, async (req, res) => {
  const [rows] = await pool.query(SELECT_PERIKSA + ' ORDER BY p.tanggal DESC, p.id DESC', [req.akun.posyandu_id])
  res.json(rows.map(bentukPeriksa))
})

async function ambilPeriksa(id, posyandu) {
  const [[p]] = await pool.query(SELECT_PERIKSA + ' AND p.id = ?', [posyandu, id])
  if (!p) throw galat(404, 'Data pemeriksaan tidak ditemukan')
  return p
}

r.get('/pemeriksaan/:id', kader, async (req, res) => {
  res.json(bentukPeriksa(await ambilPeriksa(idParam(req), req.akun.posyandu_id)))
})

async function dataPeriksa(b, jenis, posyandu, batasAwal) {
  const [[kd]] = await pool.query("SELECT id FROM kader WHERE id = ? AND posyandu_id = ? AND status = 'aktif'", [Number(b.kader_id) || 0, posyandu])
  if (!kd) throw galat(400, 'Pilih kader pemeriksa')
  const tgl = tanggal(b.tanggal, 'Tanggal pemeriksaan')
  if (tgl < batasAwal) throw galat(400, jenis === 'ibu' ? 'Tanggal pemeriksaan sebelum HPHT' : 'Tanggal pemeriksaan sebelum tanggal lahir')
  const umum = { tanggal: tgl, kader_id: kd.id, petugas: null, catatan: teks(b.catatan, 1000) || null }
  if (jenis === 'ibu') {
    return {
      ...umum,
      bb: angka(b.bb, 'Berat badan', 25, 200),
      tb: angka(b.tb, 'Tinggi badan', 100, 220),
      lila: angka(b.lila, 'Lingkar lengan', 10, 50),
      sistolik: angka(b.sistolik, 'Tekanan darah sistolik', 60, 250),
      diastolik: angka(b.diastolik, 'Tekanan darah diastolik', 30, 150),
      hb: angka(b.hb, 'Hemoglobin', 3, 20, { opsional: true }),
    }
  }
  const pilihan = (v, opsi) => (opsi.includes(v) ? v : null)
  return {
    ...umum,
    bb: angka(b.bb, 'Berat badan', 1, 40),
    tb: angka(b.tb, 'Tinggi / panjang badan', 30, 130),
    lk: angka(b.lk, 'Lingkar kepala', 25, 60),
    lila: angka(b.lila, 'Lingkar lengan', 5, 30),
    vitamin_a: pilihan(b.vitamin_a, ['Sudah diberikan', 'Belum diberikan']),
    imunisasi: pilihan(b.imunisasi, ['Sesuai usia', 'Belum lengkap']),
  }
}

r.post('/pemeriksaan', kader, async (req, res) => {
  const b = req.body ?? {}
  const posyandu = req.akun.posyandu_id
  let subjek, batas
  if (b.jenis === 'ibu') {
    const ibu = await ambilIbu(Number(b.peserta_id) || 0, posyandu)
    const [[k]] = await pool.query("SELECT id, hpht FROM kehamilan WHERE ibu_id = ? AND status = 'aktif'", [ibu.id])
    if (!k) throw galat(400, 'Ibu ini tidak sedang hamil. Catat kehamilan baru terlebih dahulu.')
    subjek = { kehamilan_id: k.id }
    batas = k.hpht
  } else if (b.jenis === 'balita') {
    const bal = await ambilBalita(Number(b.peserta_id) || 0, posyandu)
    subjek = { balita_id: bal.id }
    batas = bal.tgl_lahir
  } else throw galat(400, 'Jenis peserta harus ibu atau balita')

  const data = await dataPeriksa(b, b.jenis, posyandu, batas)
  const [h] = await pool.query('INSERT INTO pemeriksaan SET ?', [{ ...data, ...subjek, jenis: b.jenis }])
  await hitungUlang(pool, b.jenis, subjek.kehamilan_id ?? subjek.balita_id)
  res.status(201).json({ id: h.insertId })
})

r.put('/pemeriksaan/:id', kader, async (req, res) => {
  const p = await ambilPeriksa(idParam(req), req.akun.posyandu_id)
  const data = await dataPeriksa(req.body ?? {}, p.jenis, req.akun.posyandu_id, p.jenis === 'ibu' ? p.hpht : p.tgl_lahir)
  await pool.query('UPDATE pemeriksaan SET ? WHERE id = ?', [data, p.id])
  await hitungUlang(pool, p.jenis, p.kehamilan_id ?? p.balita_id)
  res.json({ ok: true })
})

// ---------- Ringkasan Beranda ----------
r.get('/ringkasan', kader, async (req, res) => {
  const posyandu = req.akun.posyandu_id
  const today = hariIni()
  const bulanIni = today.slice(0, 7)
  const [balita] = await pool.query(`
    SELECT b.id, b.tgl_lahir FROM balita b JOIN ibu i ON i.id = b.ibu_id
    WHERE i.posyandu_id = ? AND b.dihapus_at IS NULL AND i.dihapus_at IS NULL`, [posyandu])
  const balitaAktif = balita.filter((b) => usiaBulan(b.tgl_lahir, today) < 60)
  const [hamil] = await pool.query(`
    SELECT k.id, (SELECT status FROM pemeriksaan WHERE kehamilan_id = k.id ORDER BY tanggal DESC, id DESC LIMIT 1) AS status
    FROM kehamilan k JOIN ibu i ON i.id = k.ibu_id
    WHERE i.posyandu_id = ? AND i.dihapus_at IS NULL AND k.status = 'aktif'`, [posyandu])
  const [periksa] = await pool.query(`
    SELECT p.jenis, p.balita_id, p.kehamilan_id, p.tanggal, p.bb FROM pemeriksaan p
    LEFT JOIN balita b ON b.id = p.balita_id LEFT JOIN kehamilan k ON k.id = p.kehamilan_id
    JOIN ibu i ON i.id = COALESCE(b.ibu_id, k.ibu_id)
    WHERE i.posyandu_id = ? AND i.dihapus_at IS NULL AND (b.id IS NULL OR b.dihapus_at IS NULL)
    ORDER BY p.tanggal, p.id`, [posyandu])

  const aktifId = new Set(balitaAktif.map((b) => b.id))
  const hamilId = new Set(hamil.map((k) => k.id))
  const hadir = (jenis, ids, bulan) => new Set(periksa.filter((p) => p.jenis === jenis && p.tanggal.startsWith(bulan) && ids.has(p.balita_id ?? p.kehamilan_id)).map((p) => p.balita_id ?? p.kehamilan_id)).size

  // 6 bulan terakhir, termasuk bulan ini.
  const bulan = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1 - (5 - i), 1))
    return d.toISOString().slice(0, 7)
  })
  // Tren berat badan: persentase balita yang beratnya naik (N) dari kunjungan sebelumnya.
  const perBalita = Map.groupBy(periksa.filter((p) => p.jenis === 'balita'), (p) => p.balita_id)
  const naik = []
  for (const rows of perBalita.values()) trenBalita(rows.map((p) => ({ bb: num(p.bb) }))).forEach((t, i) => t && naik.push({ bulan: rows[i].tanggal.slice(0, 7), t }))

  const [[agenda]] = await pool.query(
    'SELECT tanggal, jam_mulai, jam_selesai, judul, lokasi FROM agenda WHERE posyandu_id = ? AND tanggal >= ? ORDER BY tanggal, jam_mulai LIMIT 1', [posyandu, today])

  const statusIbu = { sehat: 0, pembinaan: 0, pantauan: 0 }
  hamil.forEach((k) => { if (k.status) statusIbu[k.status]++ })

  res.json({
    bulan: bulanIni,
    hariIni: today,
    agenda: agenda ?? null,
    balita: { total: balitaAktif.length, hadir: hadir('balita', aktifId, bulanIni) },
    ibu: { total: hamil.length, hadir: hadir('ibu', hamilId, bulanIni) },
    tren: bulan.map((b) => ({ bulan: b, hadir: hadir('balita', new Set(balita.map((x) => x.id)), b) })),
    statusIbu,
    trenBB: bulan.slice(-4).map((b) => {
      const n = naik.filter((x) => x.bulan === b)
      return { bulan: b, persen: n.length ? Math.round((n.filter((x) => x.t === 'N').length / n.length) * 100) : null }
    }),
  })
})

export default r

import { Router } from 'express'
import { pool } from '../db.js'
import { hashSandi, cocokSandi, HASH_PALSU, buatSesi, hapusSesi, akunDariSesi, terkunci, catatGagal, resetGagal, wajib, hapusSesiAkun } from '../auth.js'

const r = Router()

const teks = (v, maks = 150) => (typeof v === 'string' ? v.trim().slice(0, maks) : '')
const SANDI_MAKS = 128
const PERAN = ['hamil', 'balita', 'both']
const tolak = (res, status, error) => res.status(status).json({ error })
const TERKUNCI = 'Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit.'

r.get('/saya', async (req, res) => {
  const akun = await akunDariSesi(req)
  if (!akun) return tolak(res, 401, 'Belum masuk')
  res.json(akun)
})

r.post('/keluar', async (req, res) => {
  await hapusSesi(req, res)
  res.json({ ok: true })
})

r.post('/warga/daftar', async (req, res) => {
  const b = req.body ?? {}
  const data = { nama: teks(b.nama, 100), suami: teks(b.suami, 100) || null, nik: teks(b.nik, 16), wa: teks(b.wa, 20), alamat: teks(b.alamat, 255), peran: b.peran }
  const sandi = typeof b.sandi === 'string' ? b.sandi : ''
  if (!data.nama || !data.alamat) return tolak(res, 400, 'Nama dan alamat wajib diisi')
  if (!/^\d{16}$/.test(data.nik)) return tolak(res, 400, 'NIK harus 16 digit angka')
  if (!/^08\d{8,11}$/.test(data.wa)) return tolak(res, 400, 'Nomor WhatsApp diawali 08, 10–13 digit')
  if (!PERAN.includes(data.peran)) return tolak(res, 400, 'Pilih peran pendaftaran')
  if (sandi.length < 6 || sandi.length > SANDI_MAKS) return tolak(res, 400, 'Kata sandi minimal 6 karakter')
  if (b.setuju !== true) return tolak(res, 400, 'Persetujuan pencatatan data wajib dicentang')

  try {
    const [hasil] = await pool.query('INSERT INTO warga SET ?', [{ ...data, password_hash: await hashSandi(sandi) }])
    await buatSesi(res, 'warga', hasil.insertId, false)
    res.status(201).json({ ok: true })
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return tolak(res, 409, 'NIK sudah terdaftar. Silakan masuk dengan akun tersebut.')
    throw err
  }
})

r.post('/warga/masuk', async (req, res) => {
  const nik = teks(req.body?.nik, 16)
  const sandi = String(req.body?.sandi ?? '').slice(0, SANDI_MAKS)
  const kunci = `warga:${nik}:${req.ip}`
  if (terkunci(kunci)) return tolak(res, 429, TERKUNCI)
  const [[w]] = await pool.query('SELECT id, password_hash FROM warga WHERE nik = ?', [nik])
  if (!(await cocokSandi(sandi, w?.password_hash ?? HASH_PALSU)) || !w) {
    catatGagal(kunci)
    return tolak(res, 401, 'NIK atau kata sandi salah')
  }
  resetGagal(kunci)
  await buatSesi(res, 'warga', w.id, req.body?.ingat === true)
  res.json({ ok: true })
})

r.post('/kader/daftar', async (req, res) => {
  const b = req.body ?? {}
  const nama = teks(b.nama, 100)
  const email = teks(b.email, 150).toLowerCase()
  const kode = teks(b.kode, 20).toUpperCase()
  const sandi = typeof b.sandi === 'string' ? b.sandi : ''
  if (!nama) return tolak(res, 400, 'Nama wajib diisi')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return tolak(res, 400, 'Format email tidak valid')
  if (sandi.length < 8 || sandi.length > SANDI_MAKS) return tolak(res, 400, 'Kata sandi minimal 8 karakter')
  if (b.setuju !== true) return tolak(res, 400, 'Syarat & Ketentuan wajib disetujui')

  const [[p]] = await pool.query('SELECT id FROM posyandu WHERE kode = ?', [kode])
  if (!p) return tolak(res, 400, 'Kode Posyandu tidak dikenal. Tanyakan kode yang benar ke koordinator.')
  try {
    await pool.query('INSERT INTO kader SET ?', [{ posyandu_id: p.id, nama, email, password_hash: await hashSandi(sandi) }])
    res.status(201).json({ ok: true })
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return tolak(res, 409, 'Email sudah terdaftar')
    throw err
  }
})

r.post('/kader/masuk', async (req, res) => {
  const email = teks(req.body?.email, 150).toLowerCase()
  const sandi = String(req.body?.sandi ?? '').slice(0, SANDI_MAKS)
  const kunci = `kader:${email}:${req.ip}`
  if (terkunci(kunci)) return tolak(res, 429, TERKUNCI)
  const [[k]] = await pool.query('SELECT id, status, password_hash FROM kader WHERE email = ?', [email])
  if (!(await cocokSandi(sandi, k?.password_hash ?? HASH_PALSU)) || !k) {
    catatGagal(kunci)
    return tolak(res, 401, 'Email atau kata sandi salah')
  }
  resetGagal(kunci)
  // Status hanya diberitahukan setelah kata sandi terbukti benar.
  if (k.status === 'menunggu') return tolak(res, 403, 'Akun Anda masih menunggu persetujuan kader koordinator.')
  if (k.status === 'ditolak') return tolak(res, 403, 'Pendaftaran akun Anda ditolak. Hubungi kader koordinator.')
  if (k.status === 'nonaktif') return tolak(res, 403, 'Akun Anda sudah dinonaktifkan. Hubungi kader koordinator bila perlu diaktifkan kembali.')
  await buatSesi(res, 'kader', k.id, req.body?.ingat === true)
  res.json({ ok: true })
})

// Ganti sandi oleh pemilik akun (kader atau warga). Sesi lain milik akun ini diakhiri.
const sendiri = async (req, res, next) => {
  const akun = await akunDariSesi(req)
  if (!akun) return tolak(res, 401, 'Silakan masuk terlebih dahulu')
  req.akun = akun
  next()
}
r.post('/sandi', sendiri, async (req, res) => {
  const { jenis, id } = req.akun
  const tabel = jenis === 'kader' ? 'kader' : 'warga'
  const min = jenis === 'kader' ? 8 : 6
  const lama = String(req.body?.lama ?? '').slice(0, SANDI_MAKS)
  const baru = typeof req.body?.baru === 'string' ? req.body.baru : ''
  const kunci = `sandi:${jenis}:${id}`
  if (terkunci(kunci)) return tolak(res, 429, TERKUNCI)
  if (baru.length < min || baru.length > SANDI_MAKS) return tolak(res, 400, `Kata sandi baru minimal ${min} karakter`)
  const [[a]] = await pool.query(`SELECT password_hash FROM ${tabel} WHERE id = ?`, [id])
  if (!(await cocokSandi(lama, a.password_hash))) {
    catatGagal(kunci)
    return tolak(res, 400, 'Kata sandi saat ini salah')
  }
  if (baru === lama) return tolak(res, 400, 'Kata sandi baru harus berbeda dari yang lama')
  resetGagal(kunci)
  await pool.query(`UPDATE ${tabel} SET password_hash = ?, wajib_ganti_sandi = FALSE WHERE id = ?`, [await hashSandi(baru), id])
  await hapusSesiAkun(jenis, id, req)
  res.json({ ok: true })
})

export default r

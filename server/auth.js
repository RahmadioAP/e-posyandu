import { randomBytes, randomInt, scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'
import { pool } from './db.js'

const scryptAsync = promisify(scrypt)
const COOKIE = 'sesi'
const HARI = 24 * 60 * 60 * 1000

// Disimpan sebagai "scrypt$<salt hex>$<hash hex>".
export async function hashSandi(sandi) {
  const salt = randomBytes(16)
  const hash = await scryptAsync(sandi, salt, 64)
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`
}

export async function cocokSandi(sandi, tersimpan) {
  const [algo, salt, hash] = String(tersimpan).split('$')
  if (algo !== 'scrypt' || !salt || !hash) return false
  const hitung = await scryptAsync(sandi, Buffer.from(salt, 'hex'), 64)
  return timingSafeEqual(hitung, Buffer.from(hash, 'hex'))
}

// Dipakai saat akun tidak ditemukan, supaya lama respons tidak membocorkan NIK/email mana yang terdaftar.
export const HASH_PALSU = await hashSandi(randomBytes(16).toString('hex'))

const sha256 = (s) => createHash('sha256').update(s).digest('hex')

function bacaCookie(req) {
  const c = req.headers.cookie || ''
  const m = c.match(/(?:^|;\s*)sesi=([A-Za-z0-9_-]+)/)
  return m ? m[1] : null
}

export async function buatSesi(res, jenis, akunId, ingat) {
  const token = randomBytes(32).toString('base64url')
  const umur = ingat ? 30 * HARI : HARI
  await pool.query('DELETE FROM sesi WHERE expires_at < NOW()')
  await pool.query('INSERT INTO sesi (token_hash, jenis, akun_id, expires_at) VALUES (?, ?, ?, ?)',
    [sha256(token), jenis, akunId, new Date(Date.now() + umur)])
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    ...(ingat && { maxAge: umur }), // tanpa "ingat": cookie hilang saat browser ditutup
  })
}

export async function hapusSesi(req, res) {
  const token = bacaCookie(req)
  if (token) await pool.query('DELETE FROM sesi WHERE token_hash = ?', [sha256(token)])
  res.clearCookie(COOKIE, { path: '/' })
}

// Mengembalikan akun pemilik sesi yang masih berlaku, atau null.
export async function akunDariSesi(req) {
  const token = bacaCookie(req)
  if (!token) return null
  const [[s]] = await pool.query('SELECT jenis, akun_id FROM sesi WHERE token_hash = ? AND expires_at > NOW()', [sha256(token)])
  if (!s) return null
  if (s.jenis === 'kader') {
    const [[k]] = await pool.query(
      `SELECT k.id, k.nama, k.email, k.jabatan, k.peran, k.posyandu_id, k.wajib_ganti_sandi, p.nama AS posyandu
       FROM kader k JOIN posyandu p ON p.id = k.posyandu_id WHERE k.id = ? AND k.status = 'aktif'`, [s.akun_id])
    return k ? { jenis: 'kader', ...k } : null
  }
  const [[w]] = await pool.query('SELECT id, nik, nama, peran, wajib_ganti_sandi FROM warga WHERE id = ?', [s.akun_id])
  return w ? { jenis: 'warga', ...w } : null
}

// Middleware: hanya akun berjenis tertentu (dan, bila diminta, hanya koordinator) yang boleh lanjut.
export function wajib(jenis, { koordinator = false } = {}) {
  return async (req, res, next) => {
    const akun = await akunDariSesi(req)
    if (!akun || akun.jenis !== jenis) return res.status(401).json({ error: 'Silakan masuk terlebih dahulu' })
    if (koordinator && akun.peran !== 'koordinator') return res.status(403).json({ error: 'Hanya kader koordinator yang dapat melakukan ini' })
    req.akun = akun
    next()
  }
}

// shortcut: penghitung di memori, hilang saat server restart dan tidak berbagi antar-proses; pindah ke Redis/DB bila server dijalankan lebih dari satu proses.
const gagal = new Map()
const JENDELA = 15 * 60 * 1000
const BATAS = 5

export function terkunci(kunci) {
  const g = gagal.get(kunci)
  return Boolean(g && g.n >= BATAS && Date.now() - g.sejak < JENDELA)
}

export function catatGagal(kunci) {
  const g = gagal.get(kunci)
  if (!g || Date.now() - g.sejak >= JENDELA) gagal.set(kunci, { n: 1, sejak: Date.now() })
  else g.n++
  if (gagal.size > 10000) gagal.clear()
}

export const resetGagal = (kunci) => gagal.delete(kunci)

// Mengakhiri semua sesi sebuah akun, kecuali sesi permintaan ini bila `req` diberikan.
export async function hapusSesiAkun(jenis, akunId, req) {
  const token = req && bacaCookie(req)
  await pool.query('DELETE FROM sesi WHERE jenis = ? AND akun_id = ? AND token_hash <> ?', [jenis, akunId, token ? sha256(token) : ''])
}

// Sandi sementara yang mudah didiktekan: tanpa huruf/angka yang mirip (l, 1, o, 0, i).
const HURUF = 'abcdefghjkmnpqrstuvwxyz23456789'
export const sandiSementara = () => Array.from({ length: 10 }, (_, i) => (i === 5 ? '-' : '') + HURUF[randomInt(HURUF.length)]).join('')

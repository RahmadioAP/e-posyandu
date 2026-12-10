// Validasi masukan dari klien; galat() menghasilkan error 4xx dengan pesan untuk pengguna.
export const galat = (status, pesan) => Object.assign(new Error(pesan), { status, pesan })
export const hariIni = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10) // WIB
export const teks = (v, maks = 150) => (typeof v === 'string' ? v.trim().slice(0, maks) : '')
export function isi(v, label, maks) {
  const t = teks(v, maks)
  if (!t) throw galat(400, `${label} wajib diisi`)
  return t
}
export function nik(v, label = 'NIK') {
  if (!/^\d{16}$/.test(v ?? '')) throw galat(400, `${label} harus 16 digit angka`)
  return v
}
export function tanggal(v, label, { bolehNanti = false } = {}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v ?? '') || Number.isNaN(Date.parse(v))) throw galat(400, `${label} tidak valid`)
  if (!bolehNanti && v > hariIni()) throw galat(400, `${label} tidak boleh setelah hari ini`)
  return v
}
export function angka(v, label, min, maks, { opsional = false } = {}) {
  if (v === '' || v == null) {
    if (opsional) return null
    throw galat(400, `${label} wajib diisi`)
  }
  const n = Number(v)
  if (!Number.isFinite(n) || n < min || n > maks) throw galat(400, `${label} harus antara ${min} dan ${maks}`)
  return n
}
export const wa = (v) => {
  if (!/^08\d{8,11}$/.test(v ?? '')) throw galat(400, 'Nomor WhatsApp diawali 08, 10–13 digit')
  return v
}
export const idParam = (req) => Number(req.params.id) || 0
export const tambahHari = (s, n) => new Date(Date.parse(s + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10)
export function jam(v, label) {
  if (!/^([01]\d|2[0-3]):[0-5]\d(:00)?$/.test(v ?? '')) throw galat(400, `${label} tidak valid`)
  return v.slice(0, 5)
}

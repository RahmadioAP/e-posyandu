// Format tampilan untuk tanggal 'YYYY-MM-DD' dan angka dari API.
const d = (s) => new Date(s + 'T00:00:00')
export const tglPanjang = (s) => (s ? d(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '—')
export const tglPendek = (s) => (s ? d(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')
export const namaBulan = (ym, panjang = true) => d(ym + '-01').toLocaleDateString('id-ID', panjang ? { month: 'long', year: 'numeric' } : { month: 'short' })
export const angka = (n, digit = 1) => (n == null ? '—' : Number(n).toLocaleString('id-ID', { minimumFractionDigits: digit, maximumFractionDigits: digit }))
export const hariIni = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10)

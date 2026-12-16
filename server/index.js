import express from 'express'
import { fileURLToPath } from 'node:url'
import { pool } from './db.js'
import authRoutes from './routes/auth.js'
import kaderRoutes from './routes/kader.js'
import dataRoutes from './routes/data.js'
import wargaRoutes from './routes/warga.js'
import agendaRoutes from './routes/agenda.js'

const app = express()
app.disable('x-powered-by')
// Di belakang reverse proxy (Nginx), isi TRUST_PROXY=loopback agar req.ip berisi IP pengguna, bukan IP proxy.
// Vercel menimpa X-Forwarded-For dengan IP pengguna, jadi aman dipercaya di sana.
if (process.env.TRUST_PROXY || process.env.VERCEL) app.set('trust proxy', process.env.TRUST_PROXY || true)
app.use(express.json({ limit: '100kb' }))

app.get('/api/health', async (req, res) => {
  await pool.query('SELECT 1')
  res.json({ ok: true })
})

app.use('/api/auth', authRoutes)
app.use('/api/kader', kaderRoutes)
app.use('/api/warga', wargaRoutes)
app.use('/api/agenda', agendaRoutes)
app.use('/api', dataRoutes)

app.use('/api', (req, res) => res.status(404).json({ error: 'Alamat API tidak ditemukan' }))

// Produksi: server ini juga menyajikan hasil `npm run build`, sehingga cukup satu proses dan satu port.
if (process.env.NODE_ENV === 'production') {
  const dist = fileURLToPath(new URL('../dist', import.meta.url))
  app.use(express.static(dist, { index: false, maxAge: '7d' }))
  app.get(/.*/, (req, res) => res.sendFile('index.html', { root: dist, maxAge: 0 }))
}

// Express 5 meneruskan error dari handler async ke sini; detailnya hanya ditulis ke log server.
app.use((err, req, res, next) => {
  // Kesalahan dari permintaan itu sendiri: pesan validasi kita (err.pesan), atau mis. JSON rusak dari express.json().
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: err.pesan || 'Permintaan tidak valid' })
  console.error(err)
  res.status(500).json({ error: 'Terjadi kesalahan di server' })
})

export default app

// Di Vercel, app dijalankan sebagai fungsi lewat api/index.js, bukan lewat listen().
const port = Number(process.env.PORT || 3001)
if (!process.env.VERCEL) app.listen(port, () => console.log(`API E-Posyandu berjalan di http://localhost:${port}`))

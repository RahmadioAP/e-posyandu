import express from 'express'
import { pool } from './db.js'

const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '100kb' }))

app.get('/api/health', async (req, res) => {
  await pool.query('SELECT 1')
  res.json({ ok: true })
})

app.use('/api', (req, res) => res.status(404).json({ error: 'Alamat API tidak ditemukan' }))

// Express 5 meneruskan error dari handler async ke sini; detailnya hanya ditulis ke log server.
app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ error: 'Terjadi kesalahan di server' })
})

const port = Number(process.env.PORT || 3001)
app.listen(port, () => console.log(`API E-Posyandu berjalan di http://localhost:${port}`))

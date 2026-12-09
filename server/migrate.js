// Menjalankan file server/migrations/*.sql yang belum pernah dijalankan, urut nama file.
import { readdir, readFile } from 'node:fs/promises'
import mysql from 'mysql2/promise'
import { config } from './db.js'

const dir = new URL('./migrations/', import.meta.url)
const { database, ...server } = config
const conn = await mysql.createConnection({ ...server, multipleStatements: true })

try {
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`)
  await conn.query(`USE \`${database}\``)
  await conn.query('CREATE TABLE IF NOT EXISTS migrasi (nama VARCHAR(255) PRIMARY KEY, dijalankan_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)')

  const [rows] = await conn.query('SELECT nama FROM migrasi')
  const sudah = new Set(rows.map((r) => r.nama))
  const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()
  const baru = files.filter((f) => !sudah.has(f))

  for (const f of baru) {
    // MySQL tidak membungkus CREATE/ALTER dalam transaksi: bila satu file gagal di tengah, perbaiki manual sebelum mengulang.
    await conn.query(await readFile(new URL(f, dir), 'utf8'))
    await conn.query('INSERT INTO migrasi (nama) VALUES (?)', [f])
    console.log('✓', f)
  }
  console.log(baru.length ? `${baru.length} migrasi dijalankan di database "${database}".` : `Database "${database}" sudah terbaru.`)
} finally {
  await conn.end()
}

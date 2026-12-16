import mysql from 'mysql2/promise'

const env = process.env

export const config = {
  host: env.DB_HOST || '127.0.0.1',
  port: Number(env.DB_PORT || 3306),
  user: env.DB_USER || 'root',
  password: env.DB_PASSWORD || '',
  database: env.DB_NAME || 'eposyandu',
  dateStrings: true, // DATE dikembalikan sebagai 'YYYY-MM-DD', tanpa geser zona waktu
  timezone: '+07:00',
  // Database online (TiDB Cloud, dll.) umumnya mewajibkan koneksi terenkripsi: isi DB_SSL=true. Lokal dan Railway: kosongkan.
  ...(env.DB_SSL === 'true' && { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } }),
}

if (!/^\w+$/.test(config.database)) throw new Error('DB_NAME hanya boleh huruf, angka, dan _')

export const pool = mysql.createPool({ ...config, connectionLimit: 10 })

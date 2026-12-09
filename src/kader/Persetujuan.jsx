import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Btn } from './ui.jsx'
import { api } from '../api.js'
import { useAkun } from '../auth.jsx'

const tgl = (s) => new Date(s.replace(' ', 'T')).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })

// Tidak ada di Figma: daftar kader yang mendaftar dengan Kode Posyandu dan menunggu persetujuan koordinator.
export default function Persetujuan() {
  const akun = useAkun()
  const [rows, setRows] = useState(null)
  const [err, setErr] = useState('')
  const [proses, setProses] = useState(null)

  const muat = () => api('/kader/pendaftar').then(setRows, (x) => setErr(x.message))
  useEffect(() => { if (akun.peran === 'koordinator') muat() }, [])
  if (akun.peran !== 'koordinator') return <Navigate to="/kader" replace />

  async function putuskan(id, aksi) {
    setProses(id); setErr('')
    try { await api(`/kader/pendaftar/${id}`, { aksi }); await muat() } catch (x) { setErr(x.message) }
    setProses(null)
  }

  return (
    <div className="kpage">
      <div className="pagehead">
        <div><h1>Persetujuan Kader</h1><p>Setujui kader yang mendaftar dengan Kode Posyandu {akun.posyandu}. Akun baru dapat dipakai setelah disetujui.</p></div>
      </div>
      {err && <p className="form-msg" role="alert">{err}</p>}
      <div className="kcard ktable-wrap pad">
        <table className="ktable plain">
          <thead><tr><th>Nama</th><th>Email</th><th>Tanggal Daftar</th><th>Aksi</th></tr></thead>
          <tbody>
            {rows?.map((k) => (
              <tr key={k.id}>
                <td className="nm">{k.nama}</td>
                <td>{k.email}</td>
                <td>{tgl(k.created_at)}</td>
                <td>
                  <div className="actions">
                    <Btn kind="green" disabled={proses === k.id} onClick={() => putuskan(k.id, 'setujui')}>Setujui</Btn>
                    <Btn kind="plain" disabled={proses === k.id} onClick={() => putuskan(k.id, 'tolak')}>Tolak</Btn>
                  </div>
                </td>
              </tr>
            ))}
            {rows?.length === 0 && <tr><td colSpan={4} className="muted">Tidak ada pendaftar yang menunggu persetujuan.</td></tr>}
            {!rows && !err && <tr><td colSpan={4} className="muted">Memuat…</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}

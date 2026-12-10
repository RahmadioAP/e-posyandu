import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Btn, Badge } from './ui.jsx'
import { AturUlangSandiModal } from './forms.jsx'
import { api } from '../api.js'
import { useAkun } from '../auth.jsx'

const tgl = (s) => new Date(s.replace(' ', 'T')).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })

// Tidak ada di Figma: koordinator menyetujui pendaftar baru dan mengelola akun kader (atur ulang sandi, nonaktifkan).
export default function Persetujuan() {
  const akun = useAkun()
  const [rows, setRows] = useState(null)
  const [err, setErr] = useState('')
  const [proses, setProses] = useState(null)
  const [tim, setTim] = useState(null)
  const [reset, setReset] = useState(null)

  const muat = () => Promise.all([api('/kader/pendaftar').then(setRows), api('/kader/tim').then(setTim)]).catch((x) => setErr(x.message))
  useEffect(() => { if (akun.peran === 'koordinator') muat() }, [])
  if (akun.peran !== 'koordinator') return <Navigate to="/kader" replace />

  async function putuskan(id, aksi) {
    setProses(id); setErr('')
    try { await api(`/kader/pendaftar/${id}`, { aksi }); await muat() } catch (x) { setErr(x.message) }
    setProses(null)
  }

  async function ubahStatus(k) {
    const aktif = k.status !== 'aktif'
    if (!aktif && !window.confirm(`Nonaktifkan akun ${k.nama}? Kader ini tidak bisa masuk lagi sampai diaktifkan kembali. Riwayat pemeriksaannya tetap tersimpan.`)) return
    setProses(k.id); setErr('')
    try { await api(`/kader/tim/${k.id}/status`, { aktif }); await muat() } catch (x) { setErr(x.message) }
    setProses(null)
  }

  return (
    <div className="kpage">
      <div className="pagehead">
        <div><h1>Kelola Kader</h1><p>Setujui kader yang mendaftar dengan Kode Posyandu {akun.posyandu}, atur ulang kata sandi kader yang lupa, dan nonaktifkan kader yang sudah berhenti.</p></div>
      </div>
      {err && <p className="form-msg" role="alert">{err}</p>}
      <div className="kcard ktable-wrap pad kelola">
        <h2>Menunggu persetujuan</h2>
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

      <div className="kcard ktable-wrap pad kelola">
        <h2>Kader terdaftar</h2>
        <table className="ktable plain">
          <thead><tr><th>Nama</th><th>Email</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            {tim?.map((k) => (
              <tr key={k.id}>
                <td className="nm">{k.nama}{k.id === akun.id && ' (Anda)'}</td>
                <td>{k.email}</td>
                <td>
                  <Badge tone={k.status === 'aktif' ? 'green' : 'gray'}>{k.peran === 'koordinator' ? 'Koordinator' : k.status === 'aktif' ? 'Aktif' : 'Nonaktif'}</Badge>
                  {Boolean(k.wajib_ganti_sandi) && <> <Badge tone="orange">Belum ganti sandi sementara</Badge></>}
                </td>
                <td>
                  {k.peran !== 'koordinator' && (
                    <div className="actions">
                      <Btn kind="ghost" icon="lock" disabled={proses === k.id} onClick={() => setReset(k)}>Atur Ulang Sandi</Btn>
                      <Btn kind="plain" disabled={proses === k.id} onClick={() => ubahStatus(k)}>{k.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}</Btn>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {reset && <AturUlangSandiModal nama={reset.nama} path={`/kader/tim/${reset.id}/sandi`} onClose={() => setReset(null)} onDone={muat}
        cek="Pastikan permintaan ini benar dari kader yang bersangkutan. Sistem akan membuat kata sandi sementara, dan semua sesi kader ini akan dikeluarkan." />}
    </div>
  )
}

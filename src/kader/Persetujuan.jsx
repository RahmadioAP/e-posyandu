import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Btn, Badge, Field, Input } from './ui.jsx'
import { AturUlangSandiModal } from './forms.jsx'
import { api } from '../api.js'
import { useAkun } from '../auth.jsx'

// Bidan pembina: tujuan tombol "Tanya Bidan" di Beranda kader dan halaman warga.
function KontakBidan({ onSaved }) {
  const [f, setF] = useState(null)
  const [pesan, setPesan] = useState(['', ''])
  useEffect(() => { api('/kader/bidan').then((b) => setF({ nama: b.nama ?? '', wa: b.wa ?? '' }), (x) => setPesan(['err', x.message])) }, [])
  // Tautan "Isi Kontak Bidan" dari Beranda membawa #bidan.
  useEffect(() => { if (f && location.hash === '#bidan') document.getElementById('bidan')?.scrollIntoView({ block: 'center' }) }, [Boolean(f)])
  async function simpan(e) {
    e.preventDefault(); setPesan(['', ''])
    try { await api('/kader/bidan', f, 'PUT'); onSaved?.(); setPesan(['ok', f.wa ? 'Kontak bidan disimpan.' : 'Kontak bidan dikosongkan.']) } catch (x) { setPesan(['err', x.message]) }
  }
  return (
    <form id="bidan" className="kcard pad kelola bidan-form" onSubmit={simpan} noValidate>
      <h2>Kontak bidan pembina</h2>
      <p className="muted">Dipakai tombol Tanya Bidan di Beranda kader dan tombol hubungi bidan di halaman warga. Kosongkan keduanya untuk menyembunyikan.</p>
      {f && (
        <div className="bidan-row">
          <Field label="Nama bidan"><Input value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} placeholder="Bidan Rina Marlina" maxLength={100} /></Field>
          <Field label="Nomor WhatsApp"><Input value={f.wa} onChange={(e) => setF({ ...f, wa: e.target.value.replace(/\D/g, '') })} placeholder="08xxxxxxxxxx" inputMode="numeric" maxLength={13} /></Field>
          <Btn kind="green" type="submit">Simpan</Btn>
        </div>
      )}
      {pesan[0] && <p className={'form-msg' + (pesan[0] === 'ok' ? ' ok' : '')} role={pesan[0] === 'ok' ? 'status' : 'alert'}>{pesan[1]}</p>}
    </form>
  )
}

const waktu = (s) => new Date(s.replace(' ', 'T')).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const tgl = (s) => new Date(s.replace(' ', 'T')).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })

// Tidak ada di Figma: koordinator menyetujui pendaftar baru dan mengelola akun kader (atur ulang sandi, nonaktifkan).
export default function Persetujuan() {
  const akun = useAkun()
  const [rows, setRows] = useState(null)
  const [err, setErr] = useState('')
  const [proses, setProses] = useState(null)
  const [tim, setTim] = useState(null)
  const [reset, setReset] = useState(null)
  const [log, setLog] = useState(null)
  const [semuaLog, setSemuaLog] = useState(false)

  const muat = () => Promise.all([api('/kader/pendaftar').then(setRows), api('/kader/tim').then(setTim), api('/kader/aktivitas').then(setLog)]).catch((x) => setErr(x.message))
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

      <KontakBidan onSaved={muat} />

      <div className="kcard ktable-wrap pad kelola">
        <h2>Riwayat aktivitas</h2>
        <p className="muted">Catatan atur ulang sandi, persetujuan dan status kader, perubahan kontak bidan, serta penghapusan data di Posyandu ini.</p>
        <table className="ktable plain">
          <thead><tr><th>Waktu</th><th>Oleh</th><th>Aktivitas</th><th>Sasaran</th></tr></thead>
          <tbody>
            {(semuaLog ? log : log?.slice(0, 10))?.map((l) => (
              <tr key={l.id}><td>{waktu(l.created_at)}</td><td>{l.pelaku}</td><td>{l.aksi}</td><td>{l.sasaran ?? '—'}</td></tr>
            ))}
            {log && !log.length && <tr><td colSpan={4} className="empty">Belum ada aktivitas tercatat.</td></tr>}
          </tbody>
        </table>
        {log?.length > 10 && <button type="button" className="linkbtn" onClick={() => setSemuaLog(!semuaLog)}>{semuaLog ? 'Tampilkan 10 terbaru' : `Tampilkan semua (${log.length})`}</button>}
      </div>
      {reset && <AturUlangSandiModal nama={reset.nama} path={`/kader/tim/${reset.id}/sandi`} onClose={() => setReset(null)} onDone={muat}
        cek="Pastikan permintaan ini benar dari kader yang bersangkutan. Sistem akan membuat kata sandi sementara, dan semua sesi kader ini akan dikeluarkan." />}
    </div>
  )
}

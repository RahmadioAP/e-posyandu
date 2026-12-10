import { useState } from 'react'
import { Btn, Badge, Muat } from './ui.jsx'
import { AgendaModal } from './forms.jsx'
import { api, useApi } from '../api.js'
import { tglPanjang, hariIni } from '../format.js'

const jam = (t) => t.slice(0, 5).replace(':', '.')
const SASARAN = { semua: ['Semua warga', 'blue'], balita: ['Ibu balita', 'green'], ibu: ['Ibu hamil', 'orange'] }

// Tidak ada di Figma: kader mengatur jadwal kegiatan yang tampil di beranda kader dan halaman Jadwal warga.
export default function Agenda() {
  const { data, error, muat } = useApi('/agenda?semua=1')
  const [modal, setModal] = useState(null)
  const [err, setErr] = useState('')
  const kini = hariIni()

  async function hapusAgenda(a) {
    if (!window.confirm(`Hapus agenda "${a.judul}" tanggal ${tglPanjang(a.tanggal)}? Agenda yang dihapus tidak bisa dikembalikan.`)) return
    setErr('')
    try { await api(`/agenda/${a.id}`, {}, 'DELETE'); muat() } catch (x) { setErr(x.message) }
  }

  const baris = (a) => (
    <tr key={a.id} className={a.tanggal < kini ? 'lewat' : undefined}>
      <td className="nm">{tglPanjang(a.tanggal)}{a.tanggal === kini && <> <Badge tone="green">Hari ini</Badge></>}<small>{jam(a.jam_mulai)} – {jam(a.jam_selesai)} WIB</small></td>
      <td><b>{a.judul}</b><small>{a.kategori}{a.lokasi && ` • ${a.lokasi}`}</small></td>
      <td><Badge tone={SASARAN[a.sasaran][1]}>{SASARAN[a.sasaran][0]}</Badge></td>
      <td>{a.penanggung_jawab ?? '—'}</td>
      <td><div className="actions">
        <Btn kind="ghost sm" icon="edit" onClick={() => setModal(a)}>Ubah</Btn>
        <Btn kind="plain sm" onClick={() => hapusAgenda(a)}>Hapus</Btn>
      </div></td>
    </tr>
  )

  const datang = data?.filter((a) => a.tanggal >= kini) ?? []
  const lewat = data?.filter((a) => a.tanggal < kini).reverse() ?? []
  const tabel = (judul, rows, kosong) => (
    <section className="kcard ktable-wrap pad agenda-t">
      <h2>{judul}</h2>
      <table className="ktable plain">
        <thead><tr><th>Tanggal &amp; Jam</th><th>Kegiatan</th><th>Sasaran</th><th>Penanggung Jawab</th><th>Aksi</th></tr></thead>
        <tbody>
          {rows.map(baris)}
          {!rows.length && <tr><td colSpan={5} className="muted">{kosong}</td></tr>}
        </tbody>
      </table>
    </section>
  )

  return (
    <div className="kpage">
      <div className="pagehead">
        <div><h1>Agenda Posyandu</h1><p>Atur jadwal kegiatan. Agenda tampil di beranda kader dan di halaman Jadwal warga sesuai sasarannya.</p></div>
        <div className="actions"><Btn icon="plus" onClick={() => setModal('baru')}>Tambah Agenda</Btn></div>
      </div>
      {err && <p className="form-msg" role="alert">{err}</p>}
      {data ? (
        <>
          {tabel('Agenda mendatang', datang, 'Belum ada agenda mendatang. Tambahkan agar warga tahu jadwal Posyandu berikutnya.')}
          {tabel('Sudah lewat (90 hari terakhir)', lewat, 'Belum ada agenda yang lewat.')}
        </>
      ) : <Muat error={error} />}
      {modal && <AgendaModal data={modal === 'baru' ? null : modal} onClose={() => setModal(null)} onSaved={muat} />}
    </div>
  )
}

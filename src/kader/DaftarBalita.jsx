import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Img, Btn, Badge, StatCard, Select, SearchBox, DateFilter, Pagination, paginate, STATUS, Muat } from './ui.jsx'
import { RowMenu, hapus } from './DaftarIbu.jsx'
import { BalitaModal } from './forms.jsx'
import { useApi } from '../api.js'
import { tglPanjang, tglPendek, hariIni } from '../format.js'
import { unduhBalita } from './ekspor.js'

const empty = { status: '', jk: '', kondisi: '', kunjungan: '', tanggal: '', bbTb: '', tbU: '', bbU: '' }
const toneStatus = { sehat: 'green', pembinaan: 'orange', pantauan: 'red' }
const jkLabel = { L: 'Laki-laki', P: 'Perempuan' }
// Kategori Permenkes 2/2020, dihitung server dari pemeriksaan terakhir (server/gizi.js).
export const GIZI = {
  bbTb: ['Gizi buruk', 'Gizi kurang', 'Gizi baik', 'Berisiko gizi lebih', 'Gizi lebih', 'Obesitas'],
  tbU: ['Sangat pendek', 'Pendek', 'Normal', 'Tinggi'],
  bbU: ['Berat badan sangat kurang', 'Berat badan kurang', 'Berat badan normal', 'Risiko berat badan lebih'],
}
export const toneGizi = (g) => (g?.status === 'pantauan' ? 'red' : g?.status === 'pembinaan' ? 'orange' : 'gray')

export default function DaftarBalita() {
  const navigate = useNavigate()
  const { data, error, muat } = useApi('/balita')
  const [q, setQ] = useState('')
  const [f, setF] = useState(empty)
  const [applied, setApplied] = useState({ q: '', ...empty })
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState(null)
  const [err, setErr] = useState('')
  const set = (k) => (v) => setF({ ...f, [k]: v })

  const semua = data ?? []
  const bulanIni = hariIni().slice(0, 7)
  const rows = semua.filter((r) =>
    [r.nama, r.ibu, r.ayah].join(' ').toLowerCase().includes(applied.q.toLowerCase()) &&
    (!applied.status || (applied.status === 'Aktif') === r.aktif) &&
    (!applied.jk || jkLabel[r.jk] === applied.jk) &&
    (!applied.kondisi || STATUS[r.status] === applied.kondisi) &&
    (!applied.tanggal || r.kunjungan === applied.tanggal) &&
    ['bbTb', 'tbU', 'bbU'].every((k) => !applied[k] || r.gizi?.[k]?.kategori === applied[k]) &&
    (!applied.kunjungan || (applied.kunjungan === 'Sudah ditimbang bulan ini') === Boolean(r.kunjungan?.startsWith(bulanIni))))
  const pg = paginate(rows, page)
  const hitung = (s) => semua.filter((r) => r.aktif && r.status === s).length

  return (
    <div className="kpage">
      <div className="kcard titlebar">
        <h1>Daftar Balita</h1>
        <div className="actions">
          <Btn kind="outline" icon="download" onClick={() => unduhBalita(rows)} disabled={!rows.length}>Unduh Rekap</Btn>
          <Btn icon="plus" onClick={() => setModal({})}>Tambah Balita</Btn>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard label="Total Terdaftar" value={semua.length} icon="people" tone="dark" />
        <StatCard label="Total Balita Aktif" value={semua.filter((r) => r.aktif).length} icon="baby-face-green" tone="green" />
        <StatCard label="Perlu Pembinaan" value={hitung('pembinaan')} unit="Balita" icon="warning-orange" tone="orange" />
        <StatCard label="Perlu Pantauan" value={hitung('pantauan')} unit="Balita" icon="eye-red" tone="red" />
      </div>

      <form className="kcard kfilters" noValidate onSubmit={(e) => { e.preventDefault(); setApplied({ q, ...f }); setPage(1) }}>
        <SearchBox placeholder="Ketik Nama Balita atau Nama Ibu atau Ayah..." value={q} onChange={setQ} />
        <div className="filter-row balita-a">
          <Select label="Status" options={['Aktif', 'Tidak Aktif']} value={f.status} onChange={set('status')} />
          <Select label="Jenis Kelamin" options={['Laki-laki', 'Perempuan']} value={f.jk} onChange={set('jk')} />
          <Select label="Kondisi" options={Object.values(STATUS)} value={f.kondisi} onChange={set('kondisi')} />
          <Select label="Penimbangan" options={['Sudah ditimbang bulan ini', 'Belum ditimbang bulan ini']} value={f.kunjungan} onChange={set('kunjungan')} />
        </div>
        <div className="filter-row balita-b">
          <DateFilter label="Tgl Kunjungan Terakhir" value={f.tanggal} onChange={set('tanggal')} />
          <Select label="Status Gizi (BB/TB)" options={GIZI.bbTb} value={f.bbTb} onChange={set('bbTb')} />
          <Select label="Stunting (TB/U)" options={GIZI.tbU} value={f.tbU} onChange={set('tbU')} />
          <Select label="Berat Badan (BB/U)" options={GIZI.bbU} value={f.bbU} onChange={set('bbU')} />
          <button type="reset" className="kbtn reset" onClick={() => { setQ(''); setF(empty); setApplied({ q: '', ...empty }) }}>Reset</button>
          <button type="submit" className="kbtn green"><Img name="filter" />Terapkan</button>
        </div>
      </form>

      {err && <p className="form-msg" role="alert">{err}</p>}
      <div className="kcard ktable-wrap">
        <table className="ktable balita">
          <thead><tr><th>Nama Peserta</th><th>NIK</th><th>Tempat,<br />Tanggal Lahir</th><th>Alamat &amp; RT/RW</th><th>Kunjungan<br />Terakhir</th><th>Kondisi</th><th>Aksi</th></tr></thead>
          <tbody>
            {pg.rows.map((r) => (
              <tr key={r.id}>
                <td><Link to={String(r.id)} className="person"><span className="kavatar"><Img name="avatar-balita" /></span><b className="big">{r.nama}</b></Link></td>
                <td className="mono">{r.nik ?? '—'}</td>
                <td>{r.tempat_lahir ? `${r.tempat_lahir}, ` : ''}{tglPanjang(r.tgl_lahir)}</td>
                <td>{r.alamat}<small>{r.rt_rw}</small></td>
                <td>{r.kunjungan ? <span className="visit ok"><Img name="check-green" />{tglPendek(r.kunjungan)}</span> : <span className="muted">Belum ada</span>}</td>
                <td><div className="tags"><Badge tone={toneStatus[r.status]}>{STATUS[r.status]}</Badge>{['tbU', 'bbTb'].map((k) => r.gizi?.[k]?.status && <Badge key={k} tone={toneGizi(r.gizi[k])}>{r.gizi[k].kategori}</Badge>)}<Badge tone="gray">{r.usia} bln</Badge></div></td>
                <td><RowMenu onDetail={() => navigate(String(r.id))} onEdit={() => navigate(String(r.id), { state: { ubah: true } })} onDelete={() => hapus(`/balita/${r.id}`, r.nama, setErr, muat)} /></td>
              </tr>
            ))}
            {data && !pg.rows.length && <tr><td colSpan={7} className="empty">{semua.length ? 'Tidak ada balita yang cocok dengan filter.' : 'Belum ada data balita. Klik Tambah Balita untuk mendaftarkan.'}</td></tr>}
            {!data && <tr><td colSpan={7} className="empty"><Muat error={error} /></td></tr>}
          </tbody>
        </table>
        <Pagination {...pg} unit="balita" onPage={setPage} />
      </div>

      {modal && <BalitaModal data={null} onClose={() => setModal(null)} onSaved={(id) => navigate(String(id))} />}
    </div>
  )
}

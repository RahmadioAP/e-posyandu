import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Img, Btn, Badge, StatCard, Select, SearchBox, DateFilter, Pagination, paginate, Muat } from './ui.jsx'
import { IbuModal } from './forms.jsx'
import { api, useApi } from '../api.js'
import { tglPendek, tglPanjang } from '../format.js'
import { unduhIbu } from './ekspor.js'

export const kondisiIbu = { pantauan: ['Perlu Pantauan', 'red'], pembinaan: ['Perlu Pembinaan', 'orange'], 'tidak-aktif': ['Tidak Aktif', 'gray'], baru: ['Belum Ada Kehamilan', 'gray'] }

export function RowMenu({ onDetail, onEdit, onDelete }) {
  const [open, setOpen] = useState(false)
  const item = (icon, label, fn) => <button type="button" role="menuitem" onClick={() => { setOpen(false); fn() }}><Img name={icon} />{label}</button>
  return (
    <div className="rowmenu">
      <button type="button" className="kebab" aria-label="Aksi" aria-expanded={open} onClick={() => setOpen(!open)}><Img name="more" /></button>
      {open && (
        <div className="rowmenu-list" role="menu" onMouseLeave={() => setOpen(false)}>
          {item('edit', 'Edit Data', onEdit)}
          {item('eye', 'Lihat Data', onDetail)}
          {item('trash', 'Delete', onDelete)}
        </div>
      )}
    </div>
  )
}

// Hapus = ditandai terhapus di server (data kesehatan tidak dibuang permanen).
export async function hapus(path, nama, setErr, selesai) {
  if (!window.confirm(`Hapus data ${nama}? Data tidak akan tampil lagi di daftar.`)) return
  try { await api(path, {}, 'DELETE'); selesai() } catch (x) { setErr(x.message) }
}

export default function DaftarIbu() {
  const navigate = useNavigate()
  const { data, error, muat } = useApi('/ibu')
  const [q, setQ] = useState('')
  const [f, setF] = useState({ status: '', kondisi: '', trimester: '', tanggal: '' })
  const [applied, setApplied] = useState({ q: '', ...f })
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState(null)
  const [err, setErr] = useState('')

  const semua = data ?? []
  const label = (r) => kondisiIbu[r.kondisi]?.[0] ?? 'Sehat'
  const rows = semua.filter((r) =>
    (r.nama + (r.suami ?? '')).toLowerCase().includes(applied.q.toLowerCase()) &&
    (!applied.status || (applied.status === 'Aktif') === r.hamil) &&
    (!applied.kondisi || label(r) === applied.kondisi) &&
    (!applied.trimester || `Trimester ${r.usia?.trimester}` === applied.trimester) &&
    (!applied.tanggal || r.kunjungan === applied.tanggal))
  const pg = paginate(rows, page)
  const hitung = (k) => semua.filter((r) => r.hamil && r.kondisi === k).length

  return (
    <div className="kpage">
      <div className="kcard titlebar">
        <h1>Daftar Ibu Hamil</h1>
        <div className="actions">
          <Btn kind="outline" icon="download" onClick={() => unduhIbu(rows, label)} disabled={!rows.length}>Unduh Rekap</Btn>
          <Btn icon="plus" onClick={() => setModal({})}>Tambah Ibu Hamil</Btn>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard label="Total Terdaftar" value={semua.length} icon="people" tone="dark" />
        <StatCard label="Total Ibu Hamil Aktif" value={semua.filter((r) => r.hamil).length} icon="pregnant-green" tone="green" />
        <StatCard label="Perlu Pembinaan" value={hitung('pembinaan')} unit="Ibu" icon="warning-orange" tone="orange" />
        <StatCard label="Perlu Pantauan" value={hitung('pantauan')} unit="Ibu" icon="eye-red" tone="red" />
      </div>

      <form className="kcard kfilters" noValidate onSubmit={(e) => { e.preventDefault(); setApplied({ q, ...f }); setPage(1) }}>
        <SearchBox placeholder="Ketik Nama Ibu Hamil atau Nama Suami...." value={q} onChange={setQ} />
        <div className="filter-row ibu">
          <Select label="Status" options={['Aktif', 'Tidak Aktif']} value={f.status} onChange={(v) => setF({ ...f, status: v })} />
          <Select label="Kondisi" options={['Sehat', 'Perlu Pantauan', 'Perlu Pembinaan']} value={f.kondisi} onChange={(v) => setF({ ...f, kondisi: v })} />
          <Select label="Trimester" options={['Trimester 1', 'Trimester 2', 'Trimester 3']} value={f.trimester} onChange={(v) => setF({ ...f, trimester: v })} />
          <DateFilter label="Tgl Kunjungan Terakhir" value={f.tanggal} onChange={(v) => setF({ ...f, tanggal: v })} />
          <button type="reset" className="kbtn reset" onClick={() => { setQ(''); setF({ status: '', kondisi: '', trimester: '', tanggal: '' }); setApplied({ q: '', status: '', kondisi: '', trimester: '', tanggal: '' }) }}>Reset</button>
          <button type="submit" className="kbtn green"><Img name="filter" />Terapkan</button>
        </div>
      </form>

      {err && <p className="form-msg" role="alert">{err}</p>}
      <div className="kcard ktable-wrap">
        <table className="ktable">
          <thead><tr><th>Nama Peserta</th><th>Kondisi</th><th>NIK</th><th>Tanggal Lahir</th><th>Alamat &amp; RT/RW</th><th>Kunjungan<br />Terakhir</th><th>Aksi</th></tr></thead>
          <tbody>
            {pg.rows.map((r) => (
              <tr key={r.id}>
                <td><Link to={String(r.id)} className="person"><span className="kavatar"><Img name="avatar-ibu" /></span><span><b>{r.nama}</b><small>Suami: {r.suami ?? '—'}</small></span></Link></td>
                <td className="kond">
                  <b>{r.hamil ? `Trimester ${r.usia?.trimester ?? '—'}` : r.kehamilan_id ? 'Sudah Melahirkan' : 'Terdaftar'}</b>
                  {kondisiIbu[r.kondisi] ? <Badge tone={kondisiIbu[r.kondisi][1]}>{kondisiIbu[r.kondisi][0]}</Badge> : <small>HPL: {tglPendek(r.hpl)}</small>}
                </td>
                <td className="mono">{r.nik}</td>
                <td>{tglPanjang(r.tgl_lahir)}</td>
                <td>{r.alamat}<small>{r.rt_rw}</small></td>
                <td>{r.kunjungan ? <span className={'visit' + (r.hamil ? ' ok' : '')}><Img name={r.hamil ? 'check-green' : 'check-circle'} />{tglPendek(r.kunjungan)}</span> : <span className="muted">Belum ada</span>}</td>
                <td><RowMenu onDetail={() => navigate(String(r.id))} onEdit={() => navigate(String(r.id), { state: { ubah: true } })} onDelete={() => hapus(`/ibu/${r.id}`, r.nama, setErr, muat)} /></td>
              </tr>
            ))}
            {data && !pg.rows.length && <tr><td colSpan={7} className="empty">{semua.length ? 'Tidak ada peserta yang cocok dengan filter.' : 'Belum ada data ibu. Klik Tambah Ibu Hamil untuk mendaftarkan.'}</td></tr>}
            {!data && <tr><td colSpan={7} className="empty"><Muat error={error} /></td></tr>}
          </tbody>
        </table>
        <Pagination {...pg} onPage={setPage} />
      </div>

      {/* Ibu baru langsung dibawa ke halaman detail untuk mencatat kehamilannya. */}
      {modal && <IbuModal data={null} onClose={() => setModal(null)} onSaved={(id) => navigate(String(id), { state: { catatHamil: true } })} />}
    </div>
  )
}

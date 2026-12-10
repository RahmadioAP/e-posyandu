import { useState } from 'react'
import { Img, Btn, Badge, StatCard, Select, SearchBox, DateFilter, Pagination, paginate, STATUS, Muat } from './ui.jsx'
import { PemeriksaanModal, PemeriksaanDetail } from './forms.jsx'
import { useApi } from '../api.js'
import { tglPendek, angka } from '../format.js'
import { unduhPemeriksaan } from './ekspor.js'

const statusTone = { Sehat: 'green-soft', 'Perlu Pantauan': 'red-wide', 'Perlu Pembinaan': 'orange-wide' }

// Bentuk baris tabel dari data pemeriksaan API.
const baris = (p) => p.jenis === 'balita'
  ? { ...p, jenis: 'Balita', status: STATUS[p.status], tgl: tglPendek(p.tanggal), hasil: `${angka(p.bb)} kg • ${angka(p.tb)} cm`, sub: `LK ${angka(p.lk)} cm • ${p.usia.bulan} bulan` }
  : { ...p, jenis: 'Ibu Hamil', status: STATUS[p.status], tgl: tglPendek(p.tanggal), hasil: `${angka(p.bb)} kg • ${p.sistolik}/${p.diastolik} mmHg`, sub: `LILA ${angka(p.lila)} cm • ${p.usia?.minggu ?? '—'} minggu` }
const tabs = [['', 'Semua'], ['Balita', 'Balita'], ['Ibu Hamil', 'Ibu Hamil']]

export default function Riwayat() {
  const [q, setQ] = useState('')
  const [f, setF] = useState({ jenis: '', status: '', tanggal: '' })
  const [applied, setApplied] = useState({ q: '', jenis: '', status: '', tanggal: '' })
  const [tab, setTab] = useState('')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState(null)
  const { data, error, muat } = useApi('/pemeriksaan')
  const pemeriksaan = (data ?? []).map(baris)

  const base = pemeriksaan.filter((r) =>
    (r.nama + r.nik).toLowerCase().includes(applied.q.toLowerCase()) &&
    (!applied.jenis || r.jenis === applied.jenis) && (!applied.status || r.status === applied.status) &&
    (!applied.tanggal || r.tanggal === applied.tanggal))
  const count = (j) => base.filter((r) => !j || r.jenis === j).length
  const pg = paginate(base.filter((r) => !tab || r.jenis === tab), page)

  return (
    <div className="kpage">
      <div className="pagehead">
        <div><h1>Riwayat Pemeriksaan</h1><p>Kelola hasil pemeriksaan balita dan ibu hamil di Posyandu.</p></div>
        <div className="actions">
          <Btn kind="outline lg" icon="download" onClick={() => unduhPemeriksaan(base.filter((r) => !tab || r.jenis === tab))} disabled={!base.length}>Unduh Rekap</Btn>
          <Btn kind="dark lg" icon="add" onClick={() => setModal({ type: 'tambah' })}>Tambah Pemeriksaan</Btn>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard label="Total Pemeriksaan" value={pemeriksaan.length} icon="record" tone="blue-num" />
        <StatCard label="Pemeriksaan Balita" value={pemeriksaan.filter((r) => r.jenis === 'Balita').length} icon="baby" tone="green" />
        <StatCard label="Pemeriksaan Ibu Hamil" value={pemeriksaan.filter((r) => r.jenis === 'Ibu Hamil').length} icon="mother" tone="blue-num" />
        <StatCard label="Perlu Tindak Lanjut" value={pemeriksaan.filter((r) => r.status !== 'Sehat').length} icon="warning" tone="orange" />
      </div>

      <form className="kcard kfilters" noValidate onSubmit={(e) => { e.preventDefault(); setApplied({ q, ...f }); setPage(1) }}>
        <SearchBox placeholder="Cari nama peserta atau NIK..." value={q} onChange={setQ} />
        <div className="filter-row riwayat">
          <Select label="Jenis peserta: Semua" options={['Balita', 'Ibu Hamil']} value={f.jenis} onChange={(v) => setF({ ...f, jenis: v })} />
          <Select label="Status: Semua" options={['Sehat', 'Perlu Pantauan', 'Perlu Pembinaan']} value={f.status} onChange={(v) => setF({ ...f, status: v })} />
          <DateFilter label="Semua tanggal" value={f.tanggal} onChange={(v) => setF({ ...f, tanggal: v })} />
          <button type="reset" className="kbtn plain" onClick={() => { setQ(''); setF({ jenis: '', status: '', tanggal: '' }); setApplied({ q: '', jenis: '', status: '', tanggal: '' }) }}>Reset</button>
          <button type="submit" className="kbtn green"><Img name="filter" />Terapkan</button>
        </div>
      </form>

      <div className="kcard ktable-wrap pad">
        <div className="tabs-row">
          <div role="tablist" className="ktabs">
            {tabs.map(([v, l]) => <button key={l} type="button" role="tab" aria-selected={tab === v} onClick={() => { setTab(v); setPage(1) }}>{l} ({count(v)})</button>)}
          </div>
          <span className="muted">Semua periode</span>
        </div>
        <table className="ktable zebra">
          <thead><tr><th>Tgl. Pemeriksaan</th><th>Nama Peserta</th><th>Jenis Peserta</th><th>Hasil Pengukuran</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            {pg.rows.map((r) => (
              <tr key={r.id}>
                <td>{r.tgl}<small>{r.pemeriksa ?? '—'}</small></td>
                <td><b className="nm">{r.nama}</b><small>NIK: {r.nik}</small></td>
                <td><Badge tone={r.jenis === 'Balita' ? 'green-soft' : 'blue-wide'}>{r.jenis}</Badge></td>
                <td><b className="res">{r.hasil}</b><small>{r.sub}</small></td>
                <td><Badge tone={statusTone[r.status]}>{r.status}</Badge></td>
                <td className="row-actions">
                  <button type="button" className="mini-btn blue" onClick={() => setModal({ type: 'detail', id: r.id })}>Detail</button>
                  <button type="button" className="mini-btn" onClick={() => setModal({ type: 'edit', data: (data ?? []).find((p) => p.id === r.id) })}>Edit</button>
                </td>
              </tr>
            ))}
            {data && !pg.rows.length && <tr><td colSpan={6} className="empty">{pemeriksaan.length ? 'Tidak ada pemeriksaan yang cocok.' : 'Belum ada pemeriksaan tercatat.'}</td></tr>}
            {!data && <tr><td colSpan={6} className="empty"><Muat error={error} /></td></tr>}
          </tbody>
        </table>
        <Pagination {...pg} unit="pemeriksaan" onPage={setPage} />
      </div>

      {modal?.type === 'tambah' && <PemeriksaanModal onClose={() => setModal(null)} onSaved={muat} />}
      {modal?.type === 'edit' && <PemeriksaanModal edit={modal.data} onClose={() => setModal(null)} onSaved={muat} />}
      {modal?.type === 'detail' && <PemeriksaanDetail id={modal.id} onClose={() => setModal(null)} onSaved={muat} />}
    </div>
  )
}

import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Img, Btn, Badge, STATUS, Muat } from './ui.jsx'
import { BalitaModal, PemeriksaanModal, PemeriksaanDetail, AturUlangSandiModal } from './forms.jsx'
import { BannerPenilaian, Metric, RiwayatTable, selisih, useModalAwal } from './DetailIbu.jsx'
import { useApi } from '../api.js'
import { tglPanjang, angka } from '../format.js'

// Grafik BB/U: garis standar WHO (−3, −2, median, +2, +3 SD) dan berat anak. Titik hijau = naik (N), merah = tidak naik (T).
const GARIS = [[3, '#ba1a1a', '+3 SD'], [2, '#dd7a14', '+2 SD'], [0, '#15803d', 'Median'], [-2, '#dd7a14', '−2 SD'], [-3, '#ba1a1a', '−3 SD']]
export function Kms({ riwayat, nama, kurva }) {
  const pts = riwayat.filter((p) => p.bb != null)
  if (!pts.length) return <p className="muted">Grafik tampil setelah ada penimbangan.</p>
  const usia = pts.map((p) => p.usia)
  const u0 = Math.max(0, Math.min(...usia) - 2), u1 = Math.min(60, Math.max(u0 + 6, Math.max(...usia) + 2))
  const bln = kurva.bulan.filter((m) => m >= u0 && m <= u1)
  const sd = (z) => bln.map((m) => kurva.sd[z][m])
  const b0 = Math.floor(Math.min(...sd(-3), ...pts.map((p) => p.bb)) - 0.5), b1 = Math.ceil(Math.max(...sd(3), ...pts.map((p) => p.bb)) + 0.5)
  const X = (u) => 50 + ((u - u0) / (u1 - u0)) * 420
  const Y = (kg) => 220 - ((kg - b0) / (b1 - b0)) * 205
  const garis = (z) => bln.map((m, i) => `${X(m)},${Y(sd(z)[i])}`).join(' ')
  const langkah = Math.max(1, Math.round((b1 - b0) / 5))
  const yTicks = Array.from({ length: Math.floor((b1 - b0) / langkah) + 1 }, (_, i) => b0 + i * langkah)
  const xTicks = bln.filter((m) => (u1 - u0 > 24 ? m % 6 === 0 : m % 2 === 0))
  const akhir = pts.at(-1)
  return (
    <svg viewBox="0 0 520 248" className="kms" role="img" aria-label={`Grafik berat badan ${nama} menurut usia dibandingkan standar WHO`}>
      {yTicks.map((k) => <g key={k}><line x1="44" x2="470" y1={Y(k)} y2={Y(k)} stroke="#e2e7ea" /><text x="4" y={Y(k) + 4} className="kms-y">{k} kg</text></g>)}
      {xTicks.map((u) => <text key={u} x={X(u) - 10} y="242" className="kms-x">{u} Bln</text>)}
      <polygon points={`${garis(2)} ${bln.toReversed().map((m) => `${X(m)},${Y(kurva.sd[-2][m])}`).join(' ')}`} fill="#15803d" opacity=".07" />
      {GARIS.map(([z, warna, label]) => (
        <g key={z}>
          <polyline points={garis(z)} fill="none" stroke={warna} strokeWidth={z === 0 ? 1.6 : 1.2} strokeDasharray={Math.abs(z) === 3 ? '4 3' : undefined} opacity=".75" />
          <text x="474" y={Y(sd(z).at(-1)) + 3} className="kms-sd" fill={warna}>{label}</text>
        </g>
      ))}
      {pts.length > 1 && <polyline points={pts.map((p) => `${X(p.usia)},${Y(p.bb)}`).join(' ')} fill="none" stroke="#1565c0" strokeWidth="2.5" />}
      {pts.map((p) => <circle key={p.id} cx={X(p.usia)} cy={Y(p.bb)} r="4.5" fill="#fff" stroke={p.tren === 'T' ? '#ba1a1a' : p.tren === 'N' ? '#15803d' : '#1565c0'} strokeWidth="2.5" />)}
      <text x={Math.min(X(akhir.usia) - 40, 400)} y={Y(akhir.bb) - 10} className={'kms-note ' + (akhir.tren === 'T' ? 'red' : 'orange')}>{angka(akhir.bb)} kg{akhir.tren ? ` (${akhir.tren})` : ''}</text>
    </svg>
  )
}

const toneGiziRow = (g) => ({ pantauan: 'red', pembinaan: 'orange' }[g?.status] ?? 'green')
const zTeks = (g) => (g ? `${g.z > 0 ? '+' : g.z < 0 ? '−' : ''}${angka(Math.abs(g.z), 2)} SD` : '—')

const jkLabel = { L: 'Laki - Laki', P: 'Perempuan' }

export default function DetailBalita() {
  const { id } = useParams()
  const { data: b, error, muat } = useApi(`/balita/${id}`)
  const [modal, setModal] = useModalAwal({ ubah: 'edit' })

  if (!b) return <div className="kpage"><Link to="/kader/balita" className="back"><Img name="arrow-left" />Kembali ke Daftar Balita</Link><Muat error={error} /></div>

  const akhir = b.riwayat.at(-1)
  const sebelum = b.riwayat.at(-2)
  const pn = b.penilaian
  const tren = { N: ['Naik (N)', 'green'], T: [b.penilaian?.status === 'pantauan' ? 'Tidak Naik 2x (2T)' : 'Tidak Naik (T)', b.penilaian?.status === 'pantauan' ? 'red' : 'orange'] }[pn?.tren] ?? ['Belum dapat dinilai', 'green']
  const nilai = [
    ['balance', 'Tren Berat Badan (KMS)', akhir ? `${angka(akhir.bb)} kg` : '—', tren[0], tren[1]],
    ['scale', 'Berat Badan menurut Umur (BB/U)', zTeks(pn?.gizi?.bbU), pn?.gizi?.bbU?.kategori ?? 'Belum dapat dinilai', toneGiziRow(pn?.gizi?.bbU)],
    ['ruler', 'Tinggi Badan menurut Umur (TB/U) – Stunting', zTeks(pn?.gizi?.tbU), pn?.gizi?.tbU?.kategori ?? 'Belum dapat dinilai', toneGiziRow(pn?.gizi?.tbU)],
    ['gizi', `Status Gizi (${pn?.gizi?.bbTb?.dasar ?? 'BB/TB'})`, zTeks(pn?.gizi?.bbTb), pn?.gizi?.bbTb?.kategori ?? 'Belum dapat dinilai', toneGiziRow(pn?.gizi?.bbTb)],
    ['check-circle', 'Status Pemeriksaan', akhir ? tglPanjang(akhir.tanggal) : '—', STATUS[pn?.status] ?? '—', { pantauan: 'red', pembinaan: 'orange' }[pn?.status] ?? 'green'],
  ]

  return (
    <div className="kpage">
      <Link to="/kader/balita" className="back"><Img name="arrow-left" />Kembali ke Daftar Balita</Link>

      <BannerPenilaian penilaian={pn} judul="Kondisi Risiko yang Ditemukan" />

      <section className="kcard profile">
        <div className="profile-top">
          <span className="profile-ava green"><Img name="avatar-balita" /></span>
          <div>
            <h1>{b.nama}</h1>
            <p className="tags"><Badge tone="blue">{jkLabel[b.jk]}</Badge><Badge tone={b.usia < 60 ? 'green-dot' : 'gray'}>{b.usia < 60 ? 'Aktif' : 'Tidak Aktif'}</Badge></p>
          </div>
          <div className="actions">
            <Btn kind="ghost" icon="edit" onClick={() => setModal('edit')}>Ubah Data</Btn>
            <Btn kind="dark" icon="plus" onClick={() => setModal('periksa')}>Catat Pemeriksaan baru</Btn>
          </div>
        </div>
        <div className="info-strips balita">
          <dl className="strip sm"><div><dt>Nomor Induk Kependudukan</dt><dd>{b.nik ?? '—'}</dd></div><div><dt>Tanggal &amp; Tempat Lahir</dt><dd>{tglPanjang(b.tgl_lahir)}{b.tempat_lahir && ` (${b.tempat_lahir})`}</dd></div></dl>
          <dl className="strip sm"><div><dt>BB Saat Lahir</dt><dd>{angka(b.bb_lahir, 2)} kg</dd></div><div><dt>TB Saat Lahir</dt><dd>{angka(b.tb_lahir)} cm</dd></div><div><dt>Lingkar Kepala</dt><dd>{angka(b.lk_lahir)} cm</dd></div></dl>
        </div>
      </section>

      <div className="detail-grid">
        <div className="col">
          <section className="kcard family">
            <h2>Biodata Orang Tua</h2>
            <div className="fam-box row tight"><div><p className="fam-name sm">{/^ibu\s/i.test(b.ibu) ? b.ibu : `Ibu ${b.ibu}`}</p><small>NIK: {b.nik_ibu}</small>{b.akun_warga && <button type="button" className="linkbtn" onClick={() => setModal('sandi')}>Atur ulang sandi akun warga</button>}</div>{b.wa_ibu && <a className="kbtn green" href={`https://wa.me/62${b.wa_ibu.replace(/^0/, '')}`} target="_blank" rel="noreferrer"><Img name="phone" />WhatsApp</a>}</div>
            <div className="fam-box tight"><p className="fam-name sm">{b.ayah ? `Bpk. ${b.ayah}` : 'Nama ayah belum diisi'}</p><small>{b.pekerjaan_ayah ?? '—'}</small></div>
            <div className="fam-box tight"><p className="pin"><Img name="pin" />Alamat Tinggal</p><p className="fam-addr">{[b.alamat, b.rt_rw].filter(Boolean).join(' - ')}</p></div>
          </section>
          <section className="kcard kms-card">
            <h2>Grafik Pertumbuhan KMS Digital (Berat Badan menurut Usia - BB/U {b.jk === 'L' ? 'Laki-Laki' : 'Perempuan'})</h2>
            <p className="muted">Berat badan dari setiap penimbangan dibandingkan standar WHO. Area hijau adalah rentang normal (−2 SD sampai +2 SD); titik merah berarti berat tidak naik dari kunjungan sebelumnya.</p>
            <ul className="kms-legend"><li><i className="green" />Naik (N)</li><li><i className="red" />Tidak Naik (T)</li><li><i className="dot" />Plot {b.nama.split(' ')[0]}</li></ul>
            <div className="kms-box" ref={(el) => el && (el.scrollLeft = el.scrollWidth)}><Kms riwayat={b.riwayat} nama={b.nama} kurva={b.kurva} /></div>
          </section>
        </div>
        <div className="col">
          <div className="metric-grid">
            <Metric icon="scale" label="BERAT BADAN" value={angka(akhir?.bb)} unit="kg" note={akhir ? `${tglPanjang(akhir.tanggal)} (Bulan ke-${akhir.usia})` : 'Belum ada pemeriksaan'} tag={selisih(akhir, sebelum, 'bb')} tone={pn?.tren === 'T' ? 'orange' : 'blue'} alert={pn?.tren === 'T'} />
            <Metric icon="tape" label="TINGGI BADAN" value={angka(akhir?.tb)} unit="cm" note="Pengukuran telentang / berdiri" tag={selisih(akhir, sebelum, 'tb')} tone="green" />
            <Metric icon="head" label="LINGKAR KEPALA" value={angka(akhir?.lk)} unit="cm" note="Diukur setiap kunjungan" tag={selisih(akhir, sebelum, 'lk')} tone="green" />
            <Metric icon="hand" label="LINGKAR LENGAN" value={angka(akhir?.lila)} unit="cm" note="Lingkar lengan atas (LILA)" tone="blue" />
          </div>
          <section className="kcard assess">
            <div className="riwayat-head"><h2>Hasil Penilaian Pertumbuhan Balita</h2><span className="chip sm">Kunjungan Terakhir</span></div>
            {nilai.map(([icon, t, v, s, tone]) => (
              <div key={t} className={'assess-row ' + tone}>
                <span className="assess-ico"><Img name={icon} /></span>
                <div><p>{t}</p><b>{v}</b></div>
                <span className="assess-pill">{s}</span>
              </div>
            ))}
          </section>
        </div>
      </div>

      <RiwayatTable head={['Tanggal Kunjungan', 'Usia', 'Berat (BB)', 'Tinggi (TB)', 'Lingkar Kepala', 'TB/U', 'BB/TB', 'Kader']}
        rows={b.riwayat.toReversed().map((p) => ({ id: p.id, cells: [tglPanjang(p.tanggal), `${p.usia} bln`, `${angka(p.bb)} kg`, `${angka(p.tb)} cm`, `${angka(p.lk)} cm`, p.gizi?.tbU?.kategori ?? '—', p.gizi?.bbTb?.kategori ?? '—', p.pemeriksa ?? '—'] }))}
        onView={(pid) => setModal({ lihat: pid })} />

      {modal === 'sandi' && <AturUlangSandiModal nama={b.ibu} path="/kader/warga-sandi" body={{ nik: b.nik_ibu }} onClose={() => setModal(null)}
        cek={'Cocokkan dulu identitasnya dengan KTP atau Buku KIA. Sistem akan membuat kata sandi sementara untuk akun warga ini, dan pemiliknya wajib menggantinya saat masuk.'} />}
      {modal === 'edit' && <BalitaModal data={b} onClose={() => setModal(null)} onSaved={muat} />}
      {modal === 'periksa' && <PemeriksaanModal jenis="Balita" pesertaId={b.id} onClose={() => setModal(null)} onSaved={muat} />}
      {modal?.lihat && <PemeriksaanDetail id={modal.lihat} onClose={() => setModal(null)} onSaved={muat} />}
    </div>
  )
}

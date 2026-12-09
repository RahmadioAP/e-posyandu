import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Badge } from '../kader/ui.jsx'
import { KADER_WA, anak, kehamilan } from './data.js'

// Grafik garis sederhana; nilai titik terakhir ditandai.
function Tren({ labels, values, unit }) {
  const W = 560, H = 190, L = 36, B = 24, lo = Math.floor(Math.min(...values)), hi = Math.ceil(Math.max(...values))
  const x = (i) => L + 10 + (i * (W - L - 70)) / (values.length - 1)
  const y = (v) => 10 + ((hi - v) * (H - B - 20)) / (hi - lo || 1)
  const ticks = [...new Set([lo, (lo + hi) / 2, hi].map((t) => +t.toFixed(1)))]
  const last = values.length - 1
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="tren" role="img" aria-label={`Tren ${values[0]} sampai ${values[last]} ${unit}`}>
      {ticks.map((t) => <g key={t}><line x1={L} x2={W} y1={y(t)} y2={y(t)} /><text x="0" y={y(t) + 4}>{t}</text></g>)}
      {labels.map((m, i) => <text key={m} x={x(i) - 8} y={H - 4}>{m}</text>)}
      <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
      {values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={i === last ? 4 : 2.5} />)}
      <g className="tag"><rect x={x(last) + 8} y={y(values[last]) - 10} width="54" height="20" rx="10" /><text x={x(last) + 14} y={y(values[last]) + 4}>{String(values[last]).replace('.', ',')} {unit}</text></g>
    </svg>
  )
}

function Pilih({ judul, ket, items, aktif, onPilih, tandai }) {
  return (
    <section>
      <p className="pilih-head"><b>{judul}</b> <span>{ket}</span></p>
      <div className="pilih" role="tablist">
        {items.map(([id, nama, sub, tag]) => (
          <button key={id} type="button" role="tab" aria-selected={aktif === id} onClick={() => onPilih(id)}>
            <b>{nama}</b>{tag}<small>{sub}</small>{tandai && aktif === id && <Badge tone="green">Dipilih</Badge>}
          </button>
        ))}
      </div>
    </section>
  )
}

function Head({ judul, sub, crumb }) {
  return (
    <div className="pagehead">
      <div><p className="crumb"><Link to="/warga">Beranda</Link> / {crumb}</p><h1>{judul}</h1><p>{sub}</p></div>
      <button type="button" className="kbtn ghost" onClick={() => window.print()}>Unduh laporan</button>
    </div>
  )
}

const Nilai = ({ items }) => (
  <div className="nilai-grid">{items.map(([l, v, s, tone]) => <div key={l} className="kcard nilai"><small>{l}</small><b className={tone}>{v}</b><small>{s}</small></div>)}</div>
)

function Tabel({ judul, sub, head, rows, kosong }) {
  return (
    <section className="kcard wtable">
      <h2>{judul}</h2><p className="muted">{sub}</p>
      {rows.length ? (
        <div className="ktable-scroll"><table className="ktable plain">
          <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} className={c === 'Gizi normal' ? 'ok' : undefined}>{c}</td>)}</tr>)}</tbody>
        </table></div>
      ) : <p className="empty">{kosong}</p>}
    </section>
  )
}

const Cta = ({ tone, judul, isi }) => (
  <section className={'cta ' + tone}><div><b>{judul}</b><p>{isi}</p></div><a className="pill" href={KADER_WA} target="_blank" rel="noreferrer">Hubungi kader</a></section>
)

export function PerkembanganAnak() {
  const [q, setQ] = useSearchParams()
  const a = anak.find((x) => x.id === q.get('anak')) ?? anak[0]
  const [ukur, setUkur] = useState('bb')
  const unit = { bb: 'kg', tb: 'cm', lk: 'cm' }
  return (
    <div className="wpage">
      <Head crumb="Perkembangan anak" judul="Perkembangan Anak" sub="Pantau tumbuh kembang setiap anak, dalam satu tempat." />
      <Pilih judul="Profil anak" ket={`${anak.length} anak terdaftar • Pilih anak untuk melihat catatannya`} aktif={a.id} tandai
        onPilih={(id) => setQ({ anak: id }, { replace: true })}
        items={anak.map((x) => [x.id, x.nama, `${x.usia} bulan • ${x.jk}`, <em key="u">{x.urutan}</em>])} />
      <p className="sec-row"><b>Ringkasan {a.nama}</b><small>Pemeriksaan terakhir: {a.riwayat[0][0]}</small></p>
      <Nilai items={[['Berat badan', a.bb[0], a.bb[1]], ['Tinggi badan', a.tb[0], a.tb[1]], ['Lingkar kepala', a.lk, 'Sesuai catatan pengukuran'], ['Status gizi', a.gizi, 'Berdasarkan catatan kader', 'green']]} />
      <div className="detail-grid half wide-left">
        <section className="kcard wchart">
          <h2>Tren pertumbuhan</h2><p className="muted">Pantau perubahan {a.nama} dari waktu ke waktu • 6 bulan terakhir</p>
          <div className="seg-sm" role="tablist">
            {[['bb', 'Berat badan'], ['tb', 'Tinggi badan'], ['lk', 'Lingkar kepala']].map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={ukur === k} onClick={() => setUkur(k)}>{t}</button>)}
          </div>
          <Tren labels={a.bulan} values={a.tren[ukur]} unit={unit[ukur]} />
          <small className="muted">Tren pengukuran, bukan pengganti penilaian tenaga kesehatan.</small>
        </section>
        <section className="kcard kembang">
          <h2>Tumbuh kembang</h2><p className="muted">{a.tahap}</p>
          <ul>{a.kembang.map(([k, v]) => <li key={k}><b>{k}</b>{v}</li>)}</ul>
        </section>
      </div>
      <Tabel judul="Riwayat pemeriksaan" sub="Catatan pengukuran yang dicatat oleh kader posyandu." head={['Tanggal', 'Usia', 'Berat badan', 'Tinggi badan', 'Status gizi', 'Petugas']} rows={a.riwayat} />
      <Cta tone="blue" judul="Ada pertanyaan tentang perkembangan si kecil?" isi="Diskusikan hasil pemeriksaan dan kebutuhan anak bersama kader." />
    </div>
  )
}

export function PerkembanganKehamilan() {
  const [q, setQ] = useSearchParams()
  const k = kehamilan.find((x) => String(x.ke) === q.get('ke')) ?? kehamilan[0]
  const aktif = kehamilan.find((x) => x.aktif)
  return (
    <div className="wpage">
      <Head crumb="Perkembangan kehamilan" judul="Perkembangan Kehamilan" sub="Dampingi perjalanan kehamilan Ibu, minggu demi minggu." />
      <Pilih judul="Kehamilan Ibu" ket="Setiap kehamilan memiliki catatan terpisah" aktif={k.ke}
        onPilih={(ke) => setQ({ ke }, { replace: true })}
        items={kehamilan.map((x) => [x.ke, `Kehamilan ke-${x.ke}`, x.ket, x.aktif ? <Badge key="a" tone="green">Aktif</Badge> : null])} />
      <div className="detail-grid half wide-left">
        <section className="kcard usia-card">
          <Badge tone="blue">Trimester {aktif.trimester}</Badge>
          <p className="big">{aktif.minggu} minggu</p>
          <p><b>Perkiraan persalinan: {aktif.hpl}</b></p>
          <small className="muted">Usia kehamilan pada pemeriksaan {aktif.riwayat[0][0]}</small>
          <div className="bar" role="progressbar" aria-valuemin={1} aria-valuemax={40} aria-valuenow={aktif.minggu} aria-label="Usia kehamilan"><i style={{ width: `${(aktif.minggu / 40) * 100}%` }} /></div>
          <p className="bar-lbl"><small>Minggu 1</small><small>Minggu 40</small></p>
        </section>
        <section className="kcard next-card">
          <Badge tone="green">Kunjungan berikutnya</Badge>
          <h2>Jumat, 4 Desember 2026</h2>
          <small className="muted">08.00 - 11.00 WIB • Balai Desa Sukamaju<br />Pemeriksaan kehamilan (ANC) • Usia 30 minggu</small>
          <Link to="/warga/jadwal" className="pill">Lihat jadwal kunjungan</Link>
        </section>
      </div>
      <p className="sec-row"><b>Kondisi Ibu</b><small>Pemeriksaan terakhir: 6 November 2026</small></p>
      <Nilai items={[['Berat badan Ibu', '62,5 kg', 'Sebelum hamil: 56,0 kg'], ['Tekanan darah', '110/70', 'mmHg • Catatan pemeriksaan'], ['Lingkar lengan atas', '26 cm', 'Diukur pada kunjungan terakhir'], ['Hemoglobin (Hb)', '11,8 g/dL', 'Hasil pemeriksaan terakhir']]} />
      <div className="detail-grid half">
        <section className="kcard minggu">
          <h2>Mengenal minggu ke-{aktif.minggu}</h2>
          <b className="blue">Perjalanan si kecil</b>
          <p>Gerakan janin dapat semakin terasa. Pola gerak setiap bayi berbeda; kenali pola yang biasa Ibu rasakan.</p>
          <hr />
          <b className="green">Catatan untuk Ibu</b>
          <small className="muted">Sampaikan perubahan atau keluhan saat pemeriksaan berikutnya.</small>
        </section>
        <section className="kcard jaga">
          <h2>Jaga kesehatan Ibu</h2>
          <ol>{[['Minum tablet tambah darah', 'Ikuti anjuran tenaga kesehatan.'], ['Penuhi gizi dan cukup istirahat', 'Pilih makanan beragam dan bergizi seimbang.'], ['Bawa buku KIA saat kunjungan', 'Simpan catatan pemeriksaan dengan lengkap.']].map(([t, s]) => <li key={t}><b>{t}</b><small>{s}</small></li>)}</ol>
        </section>
      </div>
      <Tabel judul="Riwayat pemeriksaan ANC" sub={`Menampilkan catatan kehamilan ke-${k.ke}.`} head={['Tanggal', 'Usia kehamilan', 'Berat badan', 'Tekanan darah', 'Hb', 'Petugas']} rows={k.riwayat}
        kosong={`Catatan pemeriksaan kehamilan ke-${k.ke} belum tersedia secara digital. Lihat Buku KIA Ibu.`} />
      <Cta tone="amber" judul="Jangan tunggu jadwal bila ada tanda bahaya" isi="Perdarahan, nyeri hebat, atau gerakan janin berkurang? Segera hubungi bidan atau fasilitas kesehatan terdekat." />
    </div>
  )
}

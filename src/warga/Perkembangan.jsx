import { useState } from 'react'
import { Link, useOutletContext, useSearchParams } from 'react-router-dom'
import { Badge, STATUS } from '../kader/ui.jsx'
import { tglPanjang, angka } from '../format.js'
import { tahapanUsia, wa } from './data.js'
import { agendaUntuk, hariAgenda, jamAgenda, kontakKader } from './Beranda.jsx'

// Grafik garis sederhana; nilai titik terakhir ditandai.
function Tren({ labels, values, unit }) {
  if (values.length < 2) return <p className="empty">Grafik tampil setelah ada minimal dua kali pengukuran.</p>
  const W = 560, H = 190, L = 36, B = 24, lo = Math.floor(Math.min(...values)), hi = Math.ceil(Math.max(...values))
  const x = (i) => L + 10 + (i * (W - L - 70)) / (values.length - 1)
  const y = (v) => 10 + ((hi - v) * (H - B - 20)) / (hi - lo || 1)
  const ticks = [...new Set([lo, (lo + hi) / 2, hi].map((t) => +t.toFixed(1)))]
  const last = values.length - 1
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="tren" role="img" aria-label={`Tren ${values[0]} sampai ${values[last]} ${unit}`}>
      {ticks.map((t) => <g key={t}><line x1={L} x2={W} y1={y(t)} y2={y(t)} /><text x="0" y={y(t) + 4}>{t}</text></g>)}
      {labels.map((m, i) => <text key={i} x={x(i) - 8} y={H - 4}>{m}</text>)}
      <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
      {values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={i === last ? 4 : 2.5} />)}
      <g className="tag"><rect x={x(last) + 8} y={y(values[last]) - 10} width="54" height="20" rx="10" /><text x={x(last) + 14} y={y(values[last]) + 4}>{angka(values[last])} {unit}</text></g>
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
          <tbody>{rows.map((r, j) => <tr key={j}>{r.map((c, i) => <td key={i} className={c === 'Sehat' ? 'ok' : undefined}>{c}</td>)}</tr>)}</tbody>
        </table></div>
      ) : <p className="empty">{kosong}</p>}
    </section>
  )
}

function Cta({ tone, judul, isi }) {
  const { kontak, bidan } = useOutletContext()
  const waKader = kontakKader(kontak)
  return (
    <section className={'cta ' + tone}>
      <div><b>{judul}</b><p>{isi}</p></div>
      <div className="cta-aksi">
        {bidan && <a className="pill" href={wa(bidan.wa)} target="_blank" rel="noreferrer">Tanya {bidan.nama}</a>}
        {waKader && <a className="pill outline" href={waKader} target="_blank" rel="noreferrer">Hubungi kader</a>}
      </div>
    </section>
  )
}

const bulanPendek = (s) => new Date(s + 'T00:00:00').toLocaleDateString('id-ID', { month: 'short' })
const jkLabel = { L: 'Laki-laki', P: 'Perempuan' }
const toneStatus = { sehat: 'green', pembinaan: 'orange', pantauan: 'red' }
// mis. "Naik 0,2 kg dari kunjungan sebelumnya"
function ubahan(akhir, sebelum, k, unit) {
  if (akhir?.[k] == null || sebelum?.[k] == null) return 'Belum ada pembanding'
  const s = akhir[k] - sebelum[k]
  return s === 0 ? 'Tetap dari kunjungan sebelumnya' : `${s > 0 ? 'Naik' : 'Turun'} ${angka(Math.abs(s))} ${unit} dari kunjungan sebelumnya`
}
const Kosong = ({ judul, sub, crumb, isi }) => <div className="wpage"><Head crumb={crumb} judul={judul} sub={sub} /><p className="empty">{isi}</p></div>

export function PerkembanganAnak() {
  const { anak } = useOutletContext()
  const [q, setQ] = useSearchParams()
  const [ukur, setUkur] = useState('bb')
  const judul = ['Perkembangan anak', 'Perkembangan Anak', 'Pantau tumbuh kembang setiap anak, dalam satu tempat.']
  const a = anak.find((x) => String(x.id) === q.get('anak')) ?? anak[0]
  if (!a) return <Kosong crumb={judul[0]} judul={judul[1]} sub={judul[2]} isi="Belum ada data anak yang dicatat kader Posyandu. Bawa anak dan Buku KIA saat penimbangan berikutnya." />
  const unit = { bb: 'kg', tb: 'cm', lk: 'cm' }
  const enam = a.riwayat.slice(-6)
  const akhir = a.riwayat.at(-1), sebelum = a.riwayat.at(-2)
  const [, tahap, kembang] = tahapanUsia(a.usia)
  const status = a.penilaian?.status
  return (
    <div className="wpage">
      <Head crumb={judul[0]} judul={judul[1]} sub={judul[2]} />
      <Pilih judul="Profil anak" ket={`${anak.length} anak terdaftar • Pilih anak untuk melihat catatannya`} aktif={a.id} tandai
        onPilih={(id) => setQ({ anak: id }, { replace: true })}
        items={anak.map((x, i) => [x.id, x.nama, `${x.usia} bulan • ${jkLabel[x.jk]}`, <em key="u">Anak ke-{i + 1}</em>])} />
      <p className="sec-row"><b>Ringkasan {a.nama}</b><small>Pemeriksaan terakhir: {tglPanjang(akhir?.tanggal)}</small></p>
      <Nilai items={[
        ['Berat badan', akhir ? `${angka(akhir.bb)} kg` : '—', ubahan(akhir, sebelum, 'bb', 'kg')],
        ['Tinggi badan', akhir ? `${angka(akhir.tb)} cm` : '—', ubahan(akhir, sebelum, 'tb', 'cm')],
        ['Lingkar kepala', akhir ? `${angka(akhir.lk)} cm` : '—', 'Sesuai catatan pengukuran'],
        ['Status pertumbuhan', STATUS[status] ?? 'Belum dinilai', a.penilaian?.gizi?.tbU ? `Tinggi: ${a.penilaian.gizi.tbU.kategori} • Gizi: ${a.penilaian.gizi.bbTb?.kategori ?? '—'}` : 'Dari KMS dan standar WHO', toneStatus[status] ?? 'green'],
      ]} />
      <div className="detail-grid half wide-left">
        <section className="kcard wchart">
          <h2>Tren pertumbuhan</h2><p className="muted">Pantau perubahan {a.nama} dari waktu ke waktu • {enam.length} pengukuran terakhir</p>
          <div className="seg-sm" role="tablist">
            {[['bb', 'Berat badan'], ['tb', 'Tinggi badan'], ['lk', 'Lingkar kepala']].map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={ukur === k} onClick={() => setUkur(k)}>{t}</button>)}
          </div>
          <Tren labels={enam.map((p) => bulanPendek(p.tanggal))} values={enam.map((p) => p[ukur]).filter((v) => v != null)} unit={unit[ukur]} />
          <small className="muted">Tren pengukuran, bukan pengganti penilaian tenaga kesehatan.</small>
        </section>
        <section className="kcard kembang">
          <h2>Tumbuh kembang</h2><p className="muted">{tahap} • contoh kemampuan yang umum dicapai</p>
          <ul>{kembang.map(([k, v]) => <li key={k}><b>{k}</b>{v}</li>)}</ul>
        </section>
      </div>
      <Tabel judul="Riwayat pemeriksaan" sub="Catatan pengukuran yang dicatat oleh kader posyandu." head={['Tanggal', 'Usia', 'Berat badan', 'Tinggi badan', 'Status', 'Petugas']}
        rows={a.riwayat.toReversed().map((p) => [tglPanjang(p.tanggal), `${p.usia} bulan`, `${angka(p.bb)} kg`, `${angka(p.tb)} cm`, STATUS[p.status] ?? '—', p.pemeriksa ?? '—'])}
        kosong={`Belum ada catatan penimbangan ${a.nama}.`} />
      <Cta tone="blue" judul="Ada pertanyaan tentang perkembangan si kecil?" isi="Diskusikan hasil pemeriksaan dan kebutuhan anak bersama bidan atau kader." />
    </div>
  )
}

export function PerkembanganKehamilan() {
  const { kehamilan, agenda } = useOutletContext()
  const [q, setQ] = useSearchParams()
  const judul = ['Perkembangan kehamilan', 'Perkembangan Kehamilan', 'Dampingi perjalanan kehamilan Ibu, minggu demi minggu.']
  const aktif = kehamilan.find((x) => x.status === 'aktif')
  const k = kehamilan.find((x) => String(x.id) === q.get('ke')) ?? aktif ?? kehamilan[0]
  if (!k) return <Kosong crumb={judul[0]} judul={judul[1]} sub={judul[2]} isi="Belum ada data kehamilan yang dicatat kader Posyandu. Bawa Buku KIA saat pemeriksaan berikutnya." />
  const akhir = aktif?.riwayat.at(-1)
  const pertama = aktif?.riwayat[0]
  const berikut = agendaUntuk(agenda, 'hamil')[0]
  return (
    <div className="wpage">
      <Head crumb={judul[0]} judul={judul[1]} sub={judul[2]} />
      <Pilih judul="Kehamilan Ibu" ket="Setiap kehamilan memiliki catatan terpisah" aktif={k.id}
        onPilih={(id) => setQ({ ke: id }, { replace: true })}
        items={kehamilan.map((x) => [x.id, `Kehamilan ke-${x.ke}`, x.status === 'aktif' ? `${x.usia.minggu} minggu • Sedang hamil` : (x.hpl ? `${x.hpl.slice(0, 4)} • Selesai` : 'Selesai'), x.status === 'aktif' ? <Badge key="a" tone="green">Aktif</Badge> : null])} />
      {aktif && (
        <>
          <div className="detail-grid half wide-left">
            <section className="kcard usia-card">
              <Badge tone="blue">Trimester {aktif.usia.trimester}</Badge>
              <p className="big">{aktif.usia.minggu} minggu</p>
              <p><b>Perkiraan persalinan: {tglPanjang(aktif.hpl)}</b></p>
              <small className="muted">Dihitung dari HPHT {tglPanjang(aktif.hpht)}</small>
              <div className="bar" role="progressbar" aria-valuemin={1} aria-valuemax={40} aria-valuenow={aktif.usia.minggu} aria-label="Usia kehamilan"><i style={{ width: `${Math.min(100, (aktif.usia.minggu / 40) * 100)}%` }} /></div>
              <p className="bar-lbl"><small>Minggu 1</small><small>Minggu 40</small></p>
            </section>
            <section className="kcard next-card">
              <Badge tone="green">Kunjungan berikutnya</Badge>
              {berikut ? (
                <>
                  <h2>{hariAgenda(berikut)}</h2>
                  <small className="muted">{jamAgenda(berikut)} • {berikut.lokasi ?? 'Posyandu'}<br />{berikut.judul}</small>
                </>
              ) : <h2>Belum ada jadwal</h2>}
              <Link to="/warga/jadwal" className="pill">Lihat jadwal kunjungan</Link>
            </section>
          </div>
          <p className="sec-row"><b>Kondisi Ibu</b><small>Pemeriksaan terakhir: {tglPanjang(akhir?.tanggal)}</small></p>
          <Nilai items={[
            ['Berat badan Ibu', akhir ? `${angka(akhir.bb)} kg` : '—', pertama ? `Pemeriksaan pertama: ${angka(pertama.bb)} kg` : 'Belum ada pemeriksaan'],
            ['Tekanan darah', akhir ? `${akhir.sistolik}/${akhir.diastolik}` : '—', 'mmHg • Catatan pemeriksaan'],
            ['Lingkar lengan atas', akhir ? `${angka(akhir.lila)} cm` : '—', 'Diukur pada kunjungan terakhir'],
            ['Hemoglobin (Hb)', akhir?.hb != null ? `${angka(akhir.hb)} g/dL` : '—', 'Hasil pemeriksaan terakhir'],
          ]} />
          <div className="detail-grid half">
            <section className="kcard minggu">
              <h2>Mengenal minggu ke-{aktif.usia.minggu}</h2>
              <b className="blue">Perjalanan si kecil</b>
              <p>Gerakan janin dapat semakin terasa. Pola gerak setiap bayi berbeda; kenali pola yang biasa Ibu rasakan.</p>
              <hr />
              <b className="green">Catatan untuk Ibu</b>
              <small className="muted">{akhir?.catatan || 'Sampaikan perubahan atau keluhan saat pemeriksaan berikutnya.'}</small>
            </section>
            <section className="kcard jaga">
              <h2>Jaga kesehatan Ibu</h2>
              <ol>{[['Minum tablet tambah darah', 'Ikuti anjuran tenaga kesehatan.'], ['Penuhi gizi dan cukup istirahat', 'Pilih makanan beragam dan bergizi seimbang.'], ['Bawa buku KIA saat kunjungan', 'Simpan catatan pemeriksaan dengan lengkap.']].map(([t, s]) => <li key={t}><b>{t}</b><small>{s}</small></li>)}</ol>
            </section>
          </div>
        </>
      )}
      <Tabel judul="Riwayat pemeriksaan ANC" sub={`Menampilkan catatan kehamilan ke-${k.ke}.`} head={['Tanggal', 'Usia kehamilan', 'Berat badan', 'Tekanan darah', 'Hb', 'Petugas']}
        rows={k.riwayat.toReversed().map((p) => [tglPanjang(p.tanggal), p.usia ? `${p.usia.minggu} minggu` : '—', `${angka(p.bb)} kg`, `${p.sistolik}/${p.diastolik} mmHg`, p.hb != null ? `${angka(p.hb)} g/dL` : '—', p.pemeriksa ?? '—'])}
        kosong={`Catatan pemeriksaan kehamilan ke-${k.ke} belum tersedia secara digital. Lihat Buku KIA Ibu.`} />
      <Cta tone="amber" judul="Jangan tunggu jadwal bila ada tanda bahaya" isi="Perdarahan, nyeri hebat, atau gerakan janin berkurang? Segera hubungi bidan atau fasilitas kesehatan terdekat." />
    </div>
  )
}

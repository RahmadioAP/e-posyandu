import { useState } from 'react'
import { Btn, StatCard, Select, Muat } from './ui.jsx'
import { useApi } from '../api.js'
import { namaBulan, hariIni } from '../format.js'
import { unduhXlsx } from '../xlsx.js'
import { lembarPemeriksaan } from './ekspor.js'

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const JENIS = { 'Semua peserta': null, Balita: 'balita', 'Ibu Hamil': 'ibu' }
const ym = (tahun, bulan) => `${tahun}-${String(bulan).padStart(2, '0')}`
// Bulan-bulan berurutan yang berakhir di `akhir` ('YYYY-MM').
const mundur = (akhir, n) => Array.from({ length: n }, (_, i) => {
  const t = new Date(akhir + '-01T00:00:00'); t.setMonth(t.getMonth() - (n - 1 - i))
  return ym(t.getFullYear(), t.getMonth() + 1)
})

// Ringkasan sekumpulan pemeriksaan. Tindak lanjut dihitung per peserta dari pemeriksaan terakhirnya pada periode itu.
export function ringkas(rows) {
  const akhir = new Map()
  for (const p of rows) {
    const k = p.balita_id != null ? 'b' + p.balita_id : 'k' + p.kehamilan_id
    const x = akhir.get(k)
    if (!x || p.tanggal > x.tanggal || (p.tanggal === x.tanggal && p.id > x.id)) akhir.set(k, p)
  }
  const st = [...akhir.values()].map((p) => p.status)
  // z < −2 SD: pendek/sangat pendek (stunting) dan gizi kurang/buruk (wasting).
  const kurang = (k) => [...akhir.values()].filter((p) => p.gizi?.[k]?.z < -2 && !p.gizi[k].tidakWajar).length
  return {
    balita: rows.filter((p) => p.jenis === 'balita').length,
    ibu: rows.filter((p) => p.jenis === 'ibu').length,
    pembinaan: st.filter((s) => s === 'pembinaan').length,
    pantauan: st.filter((s) => s === 'pantauan').length,
    stunting: kurang('tbU'),
    wasting: kurang('bbTb'),
  }
}

export default function Laporan() {
  const { data, error } = useApi('/pemeriksaan')
  const kini = hariIni()
  const awal = { periode: 'Bulanan', bulan: BULAN[+kini.slice(5, 7) - 1], tahun: kini.slice(0, 4), jenis: 'Semua peserta' }
  const [f, setF] = useState(awal)
  const [pakai, setPakai] = useState(awal)
  const set = (k) => (v) => setF({ ...f, [k]: v })
  if (!data) return <div className="kpage"><Muat error={error} /></div>

  const tahunAda = [...new Set([kini.slice(0, 4), ...data.map((p) => p.tanggal.slice(0, 4))])].sort().reverse()
  const jenis = JENIS[pakai.jenis]
  const semua = data.filter((p) => !jenis || p.jenis === jenis)
  const tahunan = pakai.periode === 'Tahunan'
  const bulanPilih = ym(pakai.tahun, BULAN.indexOf(pakai.bulan) + 1)
  const dalam = (p) => (tahunan ? p.tanggal.startsWith(pakai.tahun) : p.tanggal.startsWith(bulanPilih))
  const periode = semua.filter(dalam)
  const r = ringkas(periode)
  const labelPeriode = tahunan ? `Tahun ${pakai.tahun}` : namaBulan(bulanPilih)

  // Rekap per bulan: 12 bulan tahun terpilih (sampai bulan ini), atau 6 bulan terakhir hingga bulan terpilih.
  const bulanRekap = tahunan
    ? Array.from({ length: 12 }, (_, i) => ym(pakai.tahun, i + 1)).filter((m) => m <= kini.slice(0, 7))
    : mundur(bulanPilih, 6)
  const rekap = bulanRekap.map((m) => ({ m, rows: semua.filter((p) => p.tanggal.startsWith(m)) })).map((x) => ({ ...x, ...ringkas(x.rows) }))
  const maks = Math.max(1, ...rekap.flatMap((x) => [x.balita, x.ibu]))
  const sorot = (m) => !tahunan && m === bulanPilih

  const namaFile = (label) => `laporan-posyandu-${label.toLowerCase().replace(/\s+/g, '-')}${jenis ? '-' + jenis : ''}`
  const lembarRekap = {
    nama: 'Rekap',
    kolom: [{ judul: 'Bulan', lebar: 16 }, { judul: 'Balita', lebar: 9 }, { judul: 'Ibu Hamil', lebar: 10 }, { judul: 'Total Kunjungan', lebar: 15 }, { judul: 'Perlu Pembinaan', lebar: 15 }, { judul: 'Perlu Pantauan', lebar: 15 },
      { judul: 'Balita Stunting (TB/U < −2 SD)', lebar: 18 }, { judul: 'Gizi Kurang/Buruk (BB/TB < −2 SD)', lebar: 18 }],
    baris: [...rekap, { m: null, ...r }].map((x) => [x.m ? namaBulan(x.m) : labelPeriode, x.balita, x.ibu, x.balita + x.ibu, x.pembinaan, x.pantauan, x.stunting, x.wasting]),
  }
  const unduhExcel = () => unduhXlsx(namaFile(labelPeriode), [lembarRekap, lembarPemeriksaan(periode.toSorted((a, b) => a.tanggal.localeCompare(b.tanggal)))])
  const unduhBulan = (x) => unduhXlsx(namaFile(namaBulan(x.m)), [lembarPemeriksaan(x.rows.toSorted((a, b) => a.tanggal.localeCompare(b.tanggal)))])

  return (
    <div className="kpage laporan">
      <div className="pagehead">
        <div><h1>Laporan Posyandu</h1><p>Pantau layanan dan unduh rekap kegiatan Posyandu.</p></div>
        <div className="actions">
          <Btn kind="outline lg" icon="download-fill" onClick={unduhExcel}>Unduh Excel</Btn>
          <Btn kind="dark lg invert-ico" icon="download-fill" onClick={() => window.print()} title="Pilih &quot;Simpan sebagai PDF&quot; pada jendela cetak">Unduh PDF</Btn>
        </div>
      </div>

      <form className="kcard kfilters lap" onSubmit={(e) => { e.preventDefault(); setPakai(f) }}>
        <div className="lap-field"><span>Periode</span><Select label="Periode" options={['Bulanan', 'Tahunan']} value={f.periode} onChange={set('periode')} /></div>
        {f.periode === 'Bulanan' && <div className="lap-field"><span>Bulan</span><Select label="Bulan" options={BULAN} value={f.bulan} onChange={set('bulan')} /></div>}
        <div className="lap-field"><span>Tahun</span><Select label="Tahun" options={tahunAda} value={f.tahun} onChange={set('tahun')} /></div>
        <div className="lap-field"><span>Jenis peserta</span><Select label="Jenis peserta" options={Object.keys(JENIS)} value={f.jenis} onChange={set('jenis')} /></div>
        <button type="reset" className="kbtn plain" onClick={() => { setF(awal); setPakai(awal) }}>Reset</button>
        <button type="submit" className="kbtn green">Tampilkan</button>
      </form>

      <h2 className="print-only">Laporan Posyandu • {labelPeriode} • {pakai.jenis}</h2>
      <div className="stat-grid">
        <StatCard label="Total Pemeriksaan" value={r.balita + r.ibu} sub="kunjungan" icon="graph" tone="blue-num" />
        <StatCard label="Pemeriksaan Balita" value={r.balita} sub="kunjungan" icon="people-fill" tone="green" />
        <StatCard label="Pemeriksaan Ibu Hamil" value={r.ibu} sub="kunjungan" icon="pregnant-fill" tone="blue-num" />
        <StatCard label="Perlu Tindak Lanjut" value={r.pembinaan + r.pantauan} sub="peserta" icon="warning-fill" tone="orange" />
      </div>

      <div className="lap-grid">
        <section className="kcard chart-card">
          <div className="chart-head"><div><h2>Tren kunjungan</h2><p className="muted">{namaBulan(bulanRekap[0])} – {namaBulan(bulanRekap.at(-1))}</p></div><div className="legend-row"><span><i className="sq blue" />Balita</span><span><i className="sq green" />Ibu hamil</span></div></div>
          <div className="gbar" role="img" aria-label={`Grafik kunjungan balita dan ibu hamil ${namaBulan(bulanRekap[0])} sampai ${namaBulan(bulanRekap.at(-1))}`}>
            <div className="vbar-y">{[1, 0.75, 0.5, 0.25, 0].map((v) => <span key={v} style={{ bottom: `${v * 100}%` }}>{Math.round(maks * v)}</span>)}</div>
            {rekap.map((x) => (
              <div key={x.m} className="gbar-col" title={`${namaBulan(x.m)}: ${x.balita} balita, ${x.ibu} ibu hamil`}>
                <div className="gbar-pair"><i className="blue" style={{ height: `${(x.balita / maks) * 100}%` }} /><i className="green" style={{ height: `${(x.ibu / maks) * 100}%` }} /></div>
                <span className={sorot(x.m) ? 'on' : ''}>{namaBulan(x.m, false)}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="kcard tindak">
          <h2>Tindak lanjut peserta</h2>
          <p className="muted">Hasil pemeriksaan terakhir tiap peserta • {labelPeriode}</p>
          <p className="tindak-num"><b>{r.pembinaan + r.pantauan}</b> peserta perlu perhatian</p>
          <p className="tindak-row orange"><span>Perlu pembinaan</span><span>{r.pembinaan} peserta</span></p>
          <p className="tindak-row red"><span>Perlu pantauan</span><span>{r.pantauan} peserta</span></p>
          <p className="tindak-row orange"><span>Balita pendek/stunting</span><span>{r.stunting} balita</span></p>
          <p className="tindak-row orange"><span>Gizi kurang/buruk</span><span>{r.wasting} balita</span></p>
          <p className="muted">Koordinasikan pemeriksaan lanjutan dengan bidan.</p>
        </section>
      </div>

      <section className="kcard rekap">
        <div className="riwayat-head"><div><h2>Rekap laporan bulanan</h2><p className="muted">Ringkasan layanan per bulan{jenis ? ` • ${pakai.jenis}` : ''}.</p></div><span className="chip">{namaBulan(bulanRekap[0])} – {namaBulan(bulanRekap.at(-1))}</span></div>
        <table className="ktable zebra rekap-t">
          <thead><tr><th>Bulan</th><th>Balita</th><th>Ibu Hamil</th><th>Total Kunjungan</th><th>Tindak Lanjut</th><th className="no-print">Aksi</th></tr></thead>
          <tbody>
            {rekap.map((x) => (
              <tr key={x.m} className={sorot(x.m) ? 'hl' : ''}>
                <td>{namaBulan(x.m)}</td><td>{x.balita}</td><td>{x.ibu}</td><td className="tot">{x.balita + x.ibu}</td><td className="tl">{x.pembinaan + x.pantauan} peserta</td>
                <td className="no-print"><button type="button" className="mini-btn blue" onClick={() => unduhBulan(x)} disabled={!x.rows.length}>Unduh</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="rekap-foot"><span>Menampilkan {rekap.length} bulan</span><span>Total kunjungan = pemeriksaan balita + ibu hamil</span></div>
      </section>
      <p className="foot-note">Periode terpilih: {labelPeriode} • Dicetak {new Date().toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })}</p>
    </div>
  )
}

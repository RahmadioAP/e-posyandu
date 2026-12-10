import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Img, Btn, Badge, Muat } from './ui.jsx'
import { PemeriksaanModal } from './forms.jsx'
import { useApi } from '../api.js'
import { useAkun } from '../auth.jsx'
import { tglPanjang, namaBulan } from '../format.js'
import { wa } from '../warga/data.js'

const salam = (j) => (j < 11 ? 'Pagi' : j < 15 ? 'Siang' : j < 18 ? 'Sore' : 'Malam')
const jam = (t) => t.slice(0, 5).replace(':', '.')
const langkah = [
  ['Buka Data Peserta', 'Cari nama anak atau ibu Hamil berdasarkan NIK atau nama panggilan untuk verifikasi kehadiran.'],
  ['Klik Catat Pemeriksaan', 'Masukkan angka hasil timbangan (kg), panjang/tinggi (cm),dan data lainnya yang ada pada form'],
  ['Unduh & Simpan Laporan', 'Setelah jam buka selesai pukul 12:00, unduh ringkasan PDF untuk arsip RT dan laporan Puskesmas.'],
]

function Kehadiran({ bulan, judul, hadir, total, unit, icon, tone, note }) {
  return (
    <div className="kcard hadir">
      <div className="hadir-top">
        <div><p className="eyebrow">Pemeriksaan Bulan {bulan}</p><h3>{judul}</h3></div>
        <span className={'stat-ico ' + tone}><Img name={icon} /></span>
      </div>
      <p className={'hadir-num ' + tone}><b>{hadir}</b> dari {total} {unit}</p>
      <div className="bar"><span className={tone} style={{ width: `${total ? (hadir / total) * 100 : 0}%` }} /></div>
      <p className={'hadir-note ' + tone}><Img name={tone === 'green' ? 'check-green' : 'info'} />{note}</p>
    </div>
  )
}

// Membuka WhatsApp bidan pembina; nomornya diisi koordinator di Kelola Kader.
function TanyaBidan({ bidan, akun }) {
  if (bidan?.wa) {
    const pesan = `Halo ${bidan.nama}, saya ${akun.nama}, kader ${akun.posyandu}. Saya ingin bertanya: `
    return <a className="kbtn green" href={`${wa(bidan.wa)}?text=${encodeURIComponent(pesan)}`} target="_blank" rel="noreferrer"><Img name="phone" />Tanya {bidan.nama}</a>
  }
  if (!bidan) return null
  if (akun.peran === 'koordinator') return <Link className="kbtn green" to="/kader/persetujuan#bidan"><Img name="phone" />Isi Kontak Bidan</Link>
  return <p className="ask-kosong">Nomor bidan belum diisi koordinator.</p>
}

export default function Beranda() {
  const [catat, setCatat] = useState(false)
  const akun = useAkun()
  const { data: d, error, muat } = useApi('/ringkasan')
  const { data: bidan } = useApi('/kader/bidan')
  if (!d) return <div className="kpage"><Muat error={error} /></div>

  const bulan = namaBulan(d.bulan).split(' ')[0]
  const totalIbu = d.statusIbu.sehat + d.statusIbu.pembinaan + d.statusIbu.pantauan
  const pct = totalIbu ? Math.round((d.statusIbu.sehat / totalIbu) * 1000) / 10 : 0
  const gizi = [[d.statusIbu.sehat, 'Sehat', 'green'], [d.statusIbu.pembinaan, 'Perlu Pembinaan', 'orange'], [d.statusIbu.pantauan, 'Perlu Pantauan', 'red']]
  const skala = Math.max(4, d.balita.total, ...d.tren.map((t) => t.hadir))
  const terbaik = Math.max(...d.tren.map((t) => t.hadir))
  const belum = d.balita.total - d.balita.hadir
  const ibuBelum = d.ibu.total - d.ibu.hadir
  const ag = d.agenda
  const agHariIni = ag?.tanggal === d.hariIni
  return (
    <div className="kpage">
      <div className="greet">
        <Badge tone="blue">KADER</Badge>
        <h1>Selamat {salam(new Date().getHours())}, {akun.nama}</h1>
      </div>

      <section className="kcard banner">
        <span className="banner-ico"><Img name="megaphone" /></span>
        <div>
          <h2>{agHariIni ? 'Jadwal Pelayanan Posyandu Hari Ini' : ag ? `Jadwal Posyandu Berikutnya: ${tglPanjang(ag.tanggal)}` : 'Belum Ada Jadwal Posyandu Berikutnya'}</h2>
          <p>{ag ? <>{ag.judul} dimulai pukul <b>{jam(ag.jam_mulai)} – {jam(ag.jam_selesai)} WIB</b>{ag.lokasi && ` di ${ag.lokasi}`}. Mohon pastikan alat timbang digital dan stadiometer telah dikalibrasi.</> : <>Tambahkan jadwal kegiatan di menu <Link to="/kader/agenda">Agenda Posyandu</Link>.</>}</p>
        </div>
      </section>

      <section className="beranda-status">
        <div className="hadir-stack">
          <Kehadiran bulan={bulan} judul="Kehadiran Balita" hadir={d.balita.hadir} total={d.balita.total} unit="Anak" icon="baby-face" tone={belum ? 'blue' : 'green'} note={belum ? <><b>{belum} Balita</b> belum ditimbang bulan ini</> : <>Semua balita <b>sudah ditimbang</b> bulan ini</>} />
          <Kehadiran bulan={bulan} judul="Kehadiran Ibu Hamil" hadir={d.ibu.hadir} total={d.ibu.total} unit="Ibu hamil" icon="pregnant-green" tone={ibuBelum ? 'blue' : 'green'} note={ibuBelum ? <><b>{ibuBelum} Ibu hamil</b> belum diperiksa bulan ini</> : <>Semua ibu <b>sudah diperiksa</b> bulan ini</>} />
        </div>
        <div className="catat-card">
          <span className="catat-ico"><Img name="scale-white" /></span>
          <h2>CATAT TIMBANGAN BARU</h2>
          <p>Catat berat badan, tinggi badan, dan vitamin balita maupun ibu hamil secara cepat.</p>
          <Btn icon="plus" onClick={() => setCatat(true)}>Mulai Timbang</Btn>
        </div>
      </section>

      <section className="beranda-charts">
        <div className="kcard chart-card">
          <div className="chart-head">
            <h2>Tren Kehadiran &amp; Penimbangan Balita</h2>
            <div className="legend-box"><span><i className="sw blue" />Realisasi (Anak)</span><span><i className="sw dash" />Target ({d.balita.total})</span></div>
          </div>
          <div className="vbar" role="img" aria-label={`Grafik batang balita yang ditimbang, ${namaBulan(d.tren[0].bulan)} sampai ${namaBulan(d.tren.at(-1).bulan)}`}>
            <div className="vbar-y">{[1, 0.75, 0.5, 0.25].map((x) => <span key={x} style={{ bottom: `${x * 100}%` }}>{Math.round(skala * x)}</span>)}</div>
            <div className="vbar-target" style={{ bottom: `${(d.balita.total / skala) * 100}%` }}><em>Sasaran: {d.balita.total}</em></div>
            {d.tren.map(({ bulan: m, hadir: v }) => (
              <div key={m} className="vbar-col">
                <div className={'vbar-bar' + (v && v === terbaik ? ' best' : '')} style={{ height: `${(v / skala) * 100}%` }}><b>{v}{v > 0 && v === terbaik && ' ★'}</b></div>
                <span>{namaBulan(m, false)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="chart-side">
          <div className="kcard chart-card">
            <h2>Status Gizi Ibu Hamil</h2>
            <div className="donut" style={{ '--p': pct }}><b>{pct}%</b></div>
            <div className="gizi-grid">{gizi.map(([n, l, t]) => <div key={l} className={'gizi ' + t}><b>{n}</b><span>{l}</span></div>)}</div>
          </div>
          <div className="kcard chart-card">
            <h2>Tren Berat Badan Balita</h2>
            <div className="legend-row"><span><i className="dot green" />Naik (N)</span><span><i className="dot orange" />Tetap/Turun (T)</span></div>
            {d.trenBB.map(({ bulan: m, persen }) => (
              <div key={m} className="hbar" title={persen == null ? 'Belum ada penimbangan' : `${persen}% balita naik berat badannya`}><span>{namaBulan(m)}{persen == null && ' — belum ada penimbangan'}</span><div style={persen == null ? { background: 'var(--n200)' } : undefined}><i style={{ width: `${persen ?? 0}%` }} /></div></div>
            ))}
          </div>
        </div>
      </section>

      <section className="help-wrap">
        <div className="help-card">
          <h2><Img name="bulb" /> Petunjuk Cepat Kader</h2>
          <p>Panduan 3 langkah mudah untuk melayani warga di meja posyandu:</p>
          <ol className="steps">
            {langkah.map(([t, d], i) => <li key={t}><span>{i + 1}</span><div><b>{t}</b><small>{d}</small></div></li>)}
          </ol>
        </div>
        <div className="help-card ask">
          <span className="ask-ico"><Img name="smile" /></span>
          <div><p className="eyebrow">Bantuan Kader</p><h2>Ada Kendala Input atau Bingung Masalah KMS?</h2></div>
          <TanyaBidan bidan={bidan} akun={akun} />
        </div>
      </section>

      {catat && <PemeriksaanModal onClose={() => setCatat(false)} onSaved={muat} />}
    </div>
  )
}

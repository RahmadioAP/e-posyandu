import { useAkun } from '../auth.jsx'
import { sapaan } from './WargaLayout.jsx'
import { Link, useOutletContext } from 'react-router-dom'
import { Img } from '../kader/ui.jsx'
import photo from '../assets/photo-kia.jpg'
import { KADER_WA, agenda, anak, kehamilan } from './data.js'

export function AgendaCard({ a = agenda[0] }) {
  return (
    <section className="kcard agenda-card">
      <div className="date-mini"><small>DES</small><b>{a.tgl}</b></div>
      <div className="agenda-txt">
        <p className="tags"><span className="kbadge green-dot">Jadwal Kunjungan Berikutnya</span><span className="kbadge orange">Wajib Bawa Buku KIA &amp; KMS</span></p>
        <h2>{a.ringkas ?? a.judul}</h2>
        <p>Balai Desa Sukamaju • {a.hari} • Pukul {a.jam}</p>
      </div>
      <Link to="/warga/jadwal" className="pill">Lihat Semua Agenda</Link>
    </section>
  )
}

export default function Beranda() {
  const peran = useOutletContext()
  const hamil = kehamilan.find((k) => k.aktif)
  const chips = [
    ...(peran !== 'hamil' ? anak.map((a) => [`${a.nama}:`, `${a.usia} Bulan • ${a.gizi.replace('normal', 'Normal')}`, 'blue']) : []),
    ...(peran !== 'balita' ? [['Ibu Hamil:', `${hamil.minggu} Minggu (Trimester ${hamil.trimester})`, 'green']] : []),
  ]
  return (
    <div className="hero-w">
      <div className="wwrap">
        <div className="hero-w-grid">
          <div>
            <h1>Halo, <span>{sapaan(useAkun().nama)}</span></h1>
            <ul className="status-chips">{chips.map(([k, v, tone]) => <li key={k} className={tone}>{k} <b>{v}</b></li>)}</ul>
            <div className="hero-w-actions">
              <a className="pill green lg" href={KADER_WA} target="_blank" rel="noreferrer"><Img name="whatsapp" />Hubungi Kader via WhatsApp</a>
              {peran === 'hamil'
                ? <Link to="/warga/kehamilan" className="pill outline lg">Lihat Perkembangan Kehamilan</Link>
                : <Link to="/warga/anak" className="pill outline lg">Lihat Perkembangan Anak</Link>}
            </div>
          </div>
          <img className="hero-w-photo" src={photo} alt="Ibu bersama anak-anaknya" />
        </div>
        <AgendaCard />
      </div>
    </div>
  )
}

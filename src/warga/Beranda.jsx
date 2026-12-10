import { Link, useOutletContext } from 'react-router-dom'
import { Img, STATUS } from '../kader/ui.jsx'
import photo from '../assets/photo-kia.jpg'
import { sapaan } from './WargaLayout.jsx'
import { wa } from './data.js'

// ---------- Agenda dari API ----------
const d = (s) => new Date(s + 'T00:00:00')
export const hariAgenda = (a) => d(a.tanggal).toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })
export const jamAgenda = (a) => `${a.jam_mulai.slice(0, 5).replace(':', '.')} - ${a.jam_selesai.slice(0, 5).replace(':', '.')} WIB`
export const toneKategori = (k) => (/imunisasi|pmt|ibu hamil/i.test(k) ? 'green' : 'blue')
export const toneCatatan = (c) => (/gratis/i.test(c) ? 'green' : 'orange')
// Agenda yang relevan untuk peran warga (semua, khusus balita, atau khusus ibu hamil).
export const agendaUntuk = (agenda, peran) => agenda.filter((a) => a.sasaran === 'semua' || peran === 'both' || (a.sasaran === 'ibu') === (peran === 'hamil'))
export const kontakKader = (kontak) => kontak[0] && wa(kontak[0].wa)

export function AgendaCard({ a }) {
  if (!a) return <section className="kcard agenda-card"><div className="agenda-txt"><h2>Belum ada jadwal kegiatan berikutnya</h2><p>Jadwal akan tampil setelah ditetapkan oleh kader Posyandu.</p></div></section>
  return (
    <section className="kcard agenda-card">
      <div className="date-mini"><small>{d(a.tanggal).toLocaleDateString('id-ID', { month: 'short' }).toUpperCase()}</small><b>{a.tanggal.slice(8)}</b></div>
      <div className="agenda-txt">
        <p className="tags"><span className="kbadge green-dot">Jadwal Kunjungan Berikutnya</span>{a.catatan && <span className={'kbadge ' + toneCatatan(a.catatan)}>{a.catatan}</span>}</p>
        <h2>{a.judul}</h2>
        <p>{a.lokasi ?? 'Posyandu'} • {hariAgenda(a)} • Pukul {jamAgenda(a)}</p>
      </div>
      <Link to="/warga/jadwal" className="pill">Lihat Semua Agenda</Link>
    </section>
  )
}

export default function Beranda() {
  const { peran, akun, ibu, anak, kehamilan, kontak, agenda } = useOutletContext()
  const hamil = kehamilan.find((k) => k.status === 'aktif')
  const chips = [
    ...(peran !== 'hamil' ? anak.map((a) => [`${a.nama}:`, `${a.usia} Bulan • ${STATUS[a.penilaian?.status] ?? 'Belum ditimbang'}`, 'blue']) : []),
    ...(peran !== 'balita' && hamil ? [['Ibu Hamil:', `${hamil.usia.minggu} Minggu (Trimester ${hamil.usia.trimester})`, 'green']] : []),
  ]
  const waKader = kontakKader(kontak)
  return (
    <div className="hero-w">
      <div className="wwrap">
        <div className="hero-w-grid">
          <div>
            <h1>Halo, <span>{sapaan(akun.nama)}</span></h1>
            {chips.length > 0 && <ul className="status-chips">{chips.map(([k, v, tone]) => <li key={k} className={tone}>{k} <b>{v}</b></li>)}</ul>}
            {!ibu && <p className="empty">Data kesehatan Anda belum tercatat di Posyandu. Tunjukkan NIK <b>{akun.nik}</b> kepada kader saat kunjungan berikutnya agar catatan pemeriksaan tampil di sini.</p>}
            <div className="hero-w-actions">
              {waKader && <a className="pill green lg" href={waKader} target="_blank" rel="noreferrer"><Img name="whatsapp" />Hubungi Kader via WhatsApp</a>}
              {peran === 'hamil'
                ? <Link to="/warga/kehamilan" className="pill outline lg">Lihat Perkembangan Kehamilan</Link>
                : <Link to="/warga/anak" className="pill outline lg">Lihat Perkembangan Anak</Link>}
            </div>
          </div>
          <img className="hero-w-photo" src={photo} alt="Ibu bersama anak-anaknya" />
        </div>
        <AgendaCard a={agendaUntuk(agenda, peran)[0]} />
      </div>
    </div>
  )
}

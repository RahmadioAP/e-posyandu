import { useOutletContext } from 'react-router-dom'
import { sapaan } from './WargaLayout.jsx'
import { agendaUntuk, hariAgenda, jamAgenda, toneKategori, toneCatatan } from './Beranda.jsx'

export default function Jadwal() {
  const { peran, akun, agenda } = useOutletContext()
  const daftar = agendaUntuk(agenda, peran)
  return (
    <div className="hero-w">
      <div className="wwrap narrow">
        <h1 className="wtitle center">Jadwal Posyandu <span>{sapaan(akun.nama)}</span></h1>
        <div className="jadwal-grid">
          {daftar.map((a) => (
            <article key={a.id} className="kcard jadwal-card">
              <span className={'kbadge ' + toneKategori(a.kategori)}>{a.kategori}</span>
              <p className="jadwal-when">{hariAgenda(a)} • {jamAgenda(a)}</p>
              <h2>{a.judul}</h2>
              <p className="muted">{a.deskripsi}</p>
              <footer>{a.catatan ? <span className={'kbadge ' + toneCatatan(a.catatan)}>{a.catatan}</span> : <span />}<small>{a.penanggung_jawab ?? a.lokasi}</small></footer>
            </article>
          ))}
        </div>
        {!daftar.length && <p className="empty">Belum ada jadwal kegiatan Posyandu yang akan datang.</p>}
      </div>
    </div>
  )
}

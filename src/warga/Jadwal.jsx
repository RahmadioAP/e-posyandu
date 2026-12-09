import { useAkun } from '../auth.jsx'
import { sapaan } from './WargaLayout.jsx'
import { agenda } from './data.js'

export default function Jadwal() {
  return (
    <div className="hero-w">
      <div className="wwrap narrow">
        <h1 className="wtitle center">Jadwal Posyandu <span>{sapaan(useAkun().nama)}</span></h1>
        <div className="jadwal-grid">
          {agenda.map((a) => (
            <article key={a.tgl} className="kcard jadwal-card">
              <span className={'kbadge ' + a.tone}>{a.tag}</span>
              <p className="jadwal-when">{a.hari} • {a.jam}</p>
              <h2>{a.judul}</h2>
              <p className="muted">{a.isi}</p>
              <footer><span className={'kbadge ' + a.catatan[1]}>{a.catatan[0]}</span><small>{a.pj}</small></footer>
            </article>
          ))}
        </div>
      </div>
    </div>
  )
}

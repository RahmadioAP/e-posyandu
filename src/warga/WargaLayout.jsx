import { NavLink, Link, Outlet, useSearchParams } from 'react-router-dom'
import logo from '../assets/logo.svg'
import SiteFooter from '../pages/SiteFooter.jsx'
import { IBU } from './data.js'
import '../kader/kader.css'
import './warga.css'

export const PERAN = ['hamil', 'balita', 'both']
const MENU = { hamil: [['Perkembangan Kehamilan', 'kehamilan']], balita: [['Perkembangan Anak', 'anak']] }
MENU.both = [...MENU.hamil, ...MENU.balita]

// Peran dipilih saat Registrasi; ?peran=hamil|balita|both untuk mencoba tiap varian tanpa daftar ulang.
function usePeran() {
  const [q] = useSearchParams()
  const dariUrl = q.get('peran')
  if (PERAN.includes(dariUrl)) localStorage.setItem('peran', dariUrl)
  const p = localStorage.getItem('peran')
  return PERAN.includes(p) ? p : 'both'
}

export default function WargaLayout() {
  const peran = usePeran()
  const menu = [...MENU[peran], ['Jadwal', 'jadwal']]
  return (
    <div className="landing warga">
      <header className="site-header">
        <div className="container">
          <Link to="/warga" className="brand"><img src={logo} alt="" />E-Posyandu</Link>
          <nav className="nav-links" aria-label="Menu warga">
            {menu.map(([t, to]) => <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'on' : undefined)}>{t}</NavLink>)}
          </nav>
          <Link to="profil" className="user-chip" aria-label={`Profil ${IBU.nama}`}><span>{IBU.inisial}</span>{IBU.nama}</Link>
        </div>
      </header>
      <main className="wmain"><Outlet context={peran} /></main>
      <SiteFooter links={[['Jadwal Kegiatan Posyandu', '/warga/jadwal'], ...menu.slice(0, -1).reverse().map(([t, to]) => [t, '/warga/' + to]), ['Profil', '/warga/profil']]} sasaran={false} />
    </div>
  )
}

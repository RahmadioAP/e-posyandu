import { NavLink, Link, Outlet } from 'react-router-dom'
import logo from '../assets/logo.svg'
import SiteFooter from '../pages/SiteFooter.jsx'
import { useAkun } from '../auth.jsx'
import { useApi } from '../api.js'
import { Muat } from '../kader/ui.jsx'
import '../kader/kader.css'
import './warga.css'

const MENU = { hamil: [['Perkembangan Kehamilan', 'kehamilan']], balita: [['Perkembangan Anak', 'anak']] }
MENU.both = [...MENU.hamil, ...MENU.balita]

// Nama sapaan sesuai Figma: "Ibu" + nama depan, mis. "Ibu Rahmawati".
export const sapaan = (nama) => 'Ibu ' + nama.trim().replace(/^(ibu|bu|ny\.?|nyonya)\s+/i, '').split(/\s+/)[0]

export default function WargaLayout() {
  const akun = useAkun()
  const { data, error, muat } = useApi('/warga/saya')
  // Peran dipilih saat Registrasi, dan ikut melebar bila kader sudah mencatat kehamilan aktif atau anak.
  const hamil = akun.peran !== 'balita' || Boolean(data?.kehamilan.some((k) => k.status === 'aktif'))
  const balita = akun.peran !== 'hamil' || Boolean(data?.anak.length)
  const peran = hamil && balita ? 'both' : hamil ? 'hamil' : 'balita'
  const nama = sapaan(data?.akun.nama ?? akun.nama)
  const inisial = nama.split(' ').map((k) => k[0]).join('').toUpperCase()
  const menu = [...MENU[peran], ['Jadwal', 'jadwal']]
  return (
    <div className="landing warga">
      <header className="site-header">
        <div className="container">
          <Link to="/warga" className="brand"><img src={logo} alt="" />E-Posyandu</Link>
          <nav className="nav-links" aria-label="Menu warga">
            {menu.map(([t, to]) => <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'on' : undefined)}>{t}</NavLink>)}
          </nav>
          <div className="wuser">
            <Link to="profil" className="user-chip" aria-label={`Profil ${nama}`}><span>{inisial}</span>{nama}</Link>
            <button type="button" className="wkeluar" onClick={akun.keluar}>Keluar</button>
          </div>
        </div>
      </header>
      <main className="wmain">{data ? <Outlet context={{ peran, ...data, muat }} /> : <div className="wpage"><Muat error={error} /></div>}</main>
      <SiteFooter links={[['Jadwal Kegiatan Posyandu', '/warga/jadwal'], ...menu.slice(0, -1).reverse().map(([t, to]) => [t, '/warga/' + to]), ['Profil', '/warga/profil']]} sasaran={false} />
    </div>
  )
}

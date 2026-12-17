import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import logo from '../assets/logo.svg'
import { Img, MaskIcon } from './ui.jsx'
import { GantiSandiModal } from './forms.jsx'
import { useAkun } from '../auth.jsx'
import './kader.css'

const master = [['ibu-hamil', 'nav-ibu', 'Data Ibu Hamil'], ['balita', 'nav-balita', 'Data Balita'], ['riwayat', 'nav-riwayat', 'Riwayat Pemeriksaan']]

function Item({ to, icon, label, end }) {
  return <NavLink to={to} end={end} className="knav" title={label}><MaskIcon name={icon} /><span className="knav-txt">{label}</span></NavLink>
}

// mis. "Kamis, 10 Desember 2026 13:05 WIB"
const sekarang = () => {
  const d = new Date()
  return `${d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} ${d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':')} WIB`
}

export default function KaderLayout() {
  const { pathname } = useLocation()
  const akun = useAkun()
  const koordinator = akun.peran === 'koordinator'
  const isDetail = pathname.split('/').length > 3
  const [mini, setMini] = useState(isDetail)
  const [menu, setMenu] = useState(false)
  const [ganti, setGanti] = useState(false)
  useEffect(() => setMini(isDetail), [isDetail])
  const [waktu, setWaktu] = useState(sekarang)
  useEffect(() => { const t = setInterval(() => setWaktu(sekarang()), 30000); return () => clearInterval(t) }, [])

  return (
    <div className={'kdash' + (mini ? ' mini' : '')}>
      <aside className="kside">
        <div className="kside-head">
          <img src={logo} alt="" /><span>E-Posyandu</span>
          <button type="button" className="kside-toggle" onClick={() => setMini(!mini)} aria-label={mini ? 'Lebarkan menu' : 'Ciutkan menu'}><Img name="chevron-left" /></button>
        </div>
        <nav aria-label="Menu kader">
          <p className="kside-lbl">Menu Utama</p>
          <Item to="/kader" end icon="nav-beranda" label="Beranda" />
          <p className="kside-lbl">Master Data</p>
          {master.map(([to, icon, label]) => <Item key={to} to={'/kader/' + to} icon={icon} label={label} />)}
          <hr />
          <Item to="/kader/agenda" icon="nav-agenda" label="Agenda Posyandu" />
          <Item to="/kader/laporan" icon="nav-laporan" label="Laporan" />
          {koordinator && <Item to="/kader/persetujuan" icon="nav-kader" label="Kelola Kader" />}
        </nav>
      </aside>
      <div className="kmain">
        <header className="khead">
          <p>{waktu}</p>
          <div className="kuser">
            <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-haspopup="menu">
              <span className="kavatar"><Img name="avatar-kader" /></span>
              <span><b>{akun.nama}</b><small>{akun.jabatan || (koordinator ? 'Koordinator Kader' : 'Kader Posyandu')}</small></span>
              <Img name="caret" />
            </button>
            {menu && <div className="kuser-menu" role="menu"><button type="button" role="menuitem" onClick={() => { setMenu(false); setGanti(true) }}>Ganti Kata Sandi</button><button type="button" role="menuitem" onClick={akun.keluar}>Keluar</button></div>}
          </div>
        </header>
        <main className="kcontent"><Outlet /></main>
      </div>
      {ganti && <GantiSandiModal jenis="kader" onClose={() => setGanti(false)} />}
    </div>
  )
}

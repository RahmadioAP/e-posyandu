import { Link, useLocation } from 'react-router-dom'
import logo from '../assets/logo.svg'

// Halaman 404. Di dalam layout kader/warga tampil di area konten agar menu tetap bisa dipakai.
export default function TidakDitemukan({ kembali = '/', label = 'Kembali ke Beranda', penuh = false }) {
  const { pathname } = useLocation()
  const Wadah = penuh ? 'main' : 'section' // di dalam layout sudah ada <main>
  return (
    <Wadah className={'notfound' + (penuh ? ' penuh' : '')}>
      {penuh && <img src={logo} alt="E-Posyandu" className="notfound-logo" />}
      <p className="notfound-kode" aria-hidden="true">404</p>
      <h1>Halaman tidak ditemukan</h1>
      <p>Alamat <code>{pathname}</code> tidak ada. Mungkin tautannya salah ketik atau halamannya sudah dipindahkan.</p>
      <Link to={kembali} className="notfound-btn">{label}</Link>
    </Wadah>
  )
}

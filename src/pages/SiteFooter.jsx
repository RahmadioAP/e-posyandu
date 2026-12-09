import { Link } from 'react-router-dom'
import logoFooter from '../assets/logo-footer.svg'

// links: [label, tujuan]; tujuan '#id' untuk bagian di halaman yang sama, '/...' untuk rute.
export default function SiteFooter({ links, sasaran = true }) {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="footer-brand"><img src={logoFooter} alt="" /><b>E-Posyandu</b></div>
          </div>
          <div>
            <h3>Pintasan Bagian</h3>
            <ul>{links.map(([t, to]) => <li key={to}>{to.startsWith('#') ? <a href={to}>{t}</a> : <Link to={to}>{t}</Link>}</li>)}</ul>
          </div>
          <div>
            <h3>Sekretariat Desa Sukamaju</h3>
            <ul><li>Balai Desa Sukamaju</li><li>Kontak Kader: Ibu Hj. Siti Aminah (0812-8008-0808)</li>{sasaran && <li>Sasaran: Ibu Hamil &amp; Balita (0–59 Bulan)</li>}</ul>
          </div>
        </div>
        <p className="footer-bottom">© 2026 Posyandu Desa Sukamaju.</p>
      </div>
    </footer>
  )
}

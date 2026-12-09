import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { BluePanel, Tabs, PasswordInput } from './AuthShell.jsx'
import icAlarm from '../assets/ic-alarm.svg'
import icShieldLock from '../assets/ic-shield-lock.svg'
import icIdcard from '../assets/ic-idcard.svg'
import icLock from '../assets/ic-lock.svg'
import icLogin from '../assets/ic-login.svg'

// Dipakai juga oleh Register, sesuai frame Login & Registrasi di Figma.
export const feats = [
  [icAlarm, 'green', 'Pengingat WhatsApp H-1 Otomatis', 'Kader mengirim jadwal penimbangan & vitamin langsung ke ponsel Anda.'],
  [icShieldLock, 'sky', 'Privasi Data Medis Terenkripsi', 'Keamanan NIK dan histori kesehatan diproteksi sesuai UU PDP.'],
]

export default function Login() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const [err, setErr] = useState('')
  const [kirim, setKirim] = useState(false)
  async function masuk(e) {
    e.preventDefault()
    const f = e.currentTarget.elements
    setKirim(true)
    try {
      await api('/auth/warga/masuk', { nik: f.nik.value, sandi: f.pw.value, ingat: f.ingat.checked })
      navigate(state?.dari?.startsWith('/warga') ? state.dari : '/warga', { replace: true })
    } catch (x) { setErr(x.message); setKirim(false) }
  }
  return (
    <main className="auth">
      <div className="auth-card">
        <BluePanel tag="Pendaftaran Warga Desa" title="Keuntungan Mendaftar Akun Keluarga"
          text="Dapatkan kemudahan akses rekam kesehatan digital, pantau grafik pertumbuhan balita, dan jangan lewatkan imunisasi rutin di posyandu desa."
          feats={feats} />
        <section className="form-side">
          <h1>Selamat Datang di E-Posyandu</h1>
          <p className="lead">Silakan masuk dengan akun terdaftar atau daftarkan anggota keluarga Anda.</p>
          <Tabs active="login" />
          <form className="stack" onSubmit={masuk}>
            {err && <p className="form-msg" role="alert">{err}</p>}
            <div className="field">
              <label htmlFor="nik">NIK Ibu <b className="req">*</b></label>
              <div className="input"><img src={icIdcard} alt="" /><input id="nik" required inputMode="numeric" pattern="\d{16}" maxLength={16} title="NIK harus 16 digit angka" placeholder="Masukkan NIK 16 digit sesuai KTP" autoComplete="username" /></div>
            </div>
            <div className="field">
              <label htmlFor="pw">Kata Sandi <b className="req">*</b></label>
              <PasswordInput id="pw" icon={icLock} placeholder="Masukkan kata sandi" autoComplete="current-password" required />
            </div>
            <label className="check"><input type="checkbox" name="ingat" defaultChecked /> Ingat sesi saya di perangkat ini</label>
            <button className="submit" disabled={kirim}><img src={icLogin} alt="" /> Masuk</button>
          </form>
        </section>
      </div>
    </main>
  )
}

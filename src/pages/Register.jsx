import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { BluePanel, Tabs, PasswordInput } from './AuthShell.jsx'
import { feats } from './Login.jsx'
import icWoman from '../assets/kader/woman.svg'
import icPhone from '../assets/kader/phone-gray.svg'
import icPin from '../assets/ic-pin.svg'
import icIdcard from '../assets/ic-idcard.svg'
import icLock from '../assets/ic-lock.svg'
import icLockReset from '../assets/ic-lock-reset.svg'
import icLogin from '../assets/ic-login.svg'

const peran = [['balita', 'Ibu Balita (0-5 Thn)'], ['hamil', 'Ibu Hamil'], ['both', 'Keduanya (Hamil & Balita)']]
const Req = () => <b className="req">*</b>
const cekSandi = (f) => f.pw2.setCustomValidity(f.pw2.value === f.pw1.value ? '' : 'Kata sandi tidak sama')

export default function Register() {
  const navigate = useNavigate()
  const [nik, setNik] = useState('')
  const [role, setRole] = useState('')
  const [err, setErr] = useState('')
  const [kirim, setKirim] = useState(false)
  async function daftar(e) {
    e.preventDefault()
    const f = e.currentTarget.elements
    setKirim(true)
    try {
      await api('/auth/warga/daftar', { nama: f.nama.value, suami: f.suami.value, nik, wa: f.wa.value, peran: role, alamat: f.alamat.value, sandi: f.pw1.value, setuju: f.setuju.checked })
      navigate('/warga', { replace: true })
    } catch (x) { setErr(x.message); setKirim(false); window.scrollTo(0, 0) }
  }
  return (
    <main className="auth">
      <div className="auth-card flip">
        <section className="form-side">
          <h1>Daftar Akun Keluarga E-Posyandu</h1>
          <p className="lead">Daftarkan NIK dan nomor WhatsApp Anda untuk memantau tumbuh kembang balita dan kesehatan kehamilan.</p>
          <Tabs active="register" />
          <form className="stack" onSubmit={daftar} onInput={(e) => cekSandi(e.currentTarget)}>
            {err && <p className="form-msg" role="alert">{err}</p>}
            <div className="field">
              <label htmlFor="nama">Nama Ibu / Kepala Keluarga <Req /></label>
              <div className="input"><img src={icWoman} alt="" /><input id="nama" required placeholder="cth. Siti Rahmawati" autoComplete="name" /></div>
            </div>
            <div className="field">
              <label htmlFor="suami">Nama Suami / Kepala Keluarga</label>
              <div className="input"><img src={icWoman} alt="" /><input id="suami" placeholder="cth. Ahmad Dahlan" /></div>
            </div>
            <div className="field">
              <label htmlFor="nik">Nomor Induk Kependudukan (NIK) <Req /></label>
              <div className="input"><img src={icIdcard} alt="" /><input id="nik" required inputMode="numeric" pattern="\d{16}" title="NIK harus 16 digit angka" value={nik} maxLength={16} onChange={(e) => setNik(e.target.value.replace(/\D/g, ''))} placeholder="16 Digit Sesuai KTP" /></div>
            </div>
            <div className="field">
              <label htmlFor="wa">Nomor WhatsApp Aktif <Req /></label>
              <div className="input"><img src={icPhone} alt="" width="18" height="18" /><input id="wa" type="tel" required pattern="08\d{8,11}" title="Nomor diawali 08, 10–13 digit" placeholder="08xxxxxxxxxx" autoComplete="tel-national" /></div>
            </div>
            <fieldset className="field">
              <legend className="lbl">Pilih Peran Pendaftaran <Req /></legend>
              <div className="radios">
                {peran.map(([v, t]) => (
                  <label key={v} className="radio"><input type="radio" name="peran" required checked={role === v} onChange={() => setRole(v)} /> {t}</label>
                ))}
              </div>
            </fieldset>
            <div className="field">
              <label htmlFor="alamat">Alamat Domisili <Req /></label>
              <div className="input"><img src={icPin} alt="" /><input id="alamat" required placeholder="cth. Jl. Melati Gang 00 No. 00" autoComplete="street-address" /></div>
            </div>
            <div className="two">
              <div className="field"><label htmlFor="pw1">Kata Sandi <Req /></label><PasswordInput id="pw1" icon={icLock} placeholder="Minimal 6 Karakter" required /></div>
              <div className="field"><label htmlFor="pw2">Konfirmasi Kata Sandi <Req /></label><PasswordInput id="pw2" icon={icLockReset} placeholder="Ulangi kata sandi" required /></div>
            </div>
            <label className="check"><input type="checkbox" name="setuju" required /> Saya menyetujui data kesehatan keluarga saya dicatat dan disinkronkan dengan Posyandu &amp; Bidan Desa secara aman.</label>
            <button className="submit" disabled={kirim}><img src={icLogin} alt="" /> Daftar Akun</button>
          </form>
        </section>
        <BluePanel tag="Rekam Medis Digital Desa" title="Akses Rekam Medis Keluarga Anda"
          text="Pantau grafik KMS balita, jadwal imunisasi dasar lengkap, serta catatan kehamilan ibu kapan saja dalam genggaman."
          feats={feats} />
      </div>
    </main>
  )
}

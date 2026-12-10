import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { Img, Btn, Badge } from '../kader/ui.jsx'
import { IbuModal, GantiSandiModal } from '../kader/forms.jsx'
import { api } from '../api.js'
import { tglPanjang } from '../format.js'
import { wa } from './data.js'

const inisial = (nama) => nama.replace(/^(ibu|bpk\.?|hj\.?)\s+/gi, '').split(/\s+/).slice(0, 2).map((k) => k[0]).join('').toUpperCase()
const jkLabel = { L: 'Laki-laki', P: 'Perempuan' }

export default function Profil() {
  const { peran, akun, ibu, anak, kehamilan, kontak, muat } = useOutletContext()
  const [ubah, setUbah] = useState(false)
  const [ganti, setGanti] = useState(false)
  const hamil = peran !== 'balita' && kehamilan.find((k) => k.status === 'aktif')
  // Data yang dicatat kader diutamakan; sebelum tercatat, pakai data pendaftaran akun.
  const p = { ...akun, ...ibu, alamat: ibu?.alamat ?? akun.alamat, tgl_lahir: ibu?.tgl_lahir ?? akun.tgl_lahir }
  return (
    <div className="wpage">
      <Link to="/warga" className="back"><Img name="arrow-left" />Kembali ke Beranda</Link>

      <section className="kcard profile">
        <div className="profile-top">
          <span className="profile-ava"><Img name="avatar-ibu" /></span>
          <div><h1>{/^ibu\s/i.test(p.nama) ? p.nama : `Ibu ${p.nama}`}</h1><p className="nik"><b>NIK:</b> {akun.nik}</p></div>
          <div className="actions"><Btn kind="ghost" icon="lock" onClick={() => setGanti(true)}>Ganti Kata Sandi</Btn><Btn kind="ghost" icon="edit" onClick={() => setUbah(true)}>Ubah Data</Btn></div>
        </div>
        <div className={'info-strips' + (hamil ? '' : ' one')}>
          <dl className="strip"><div><dt>Tanggal Lahir</dt><dd>{tglPanjang(p.tgl_lahir)}</dd></div><div><dt>Riwayat Kehamilan</dt><dd>{kehamilan[0]?.gpa ?? '—'}</dd></div></dl>
          {hamil && <dl className="strip"><div><dt>HPHT (Haid Terakhir)</dt><dd>{tglPanjang(hamil.hpht)}</dd></div><div><dt>HPL (Taksiran Lahir)</dt><dd className="blue">{tglPanjang(hamil.hpl)}</dd></div><div><dt>Usia Kehamilan</dt><dd>{hamil.usia.minggu} Minggu</dd><small>Trimester {hamil.usia.trimester}</small></div></dl>}
        </div>
      </section>

      <div className="detail-grid half">
        <section className="kcard family">
          <h2>Keluarga Siaga</h2>
          <div className="fam-box"><p className="eyebrow">Suami Siaga</p><p className="fam-name">{p.suami ? `Bpk. ${p.suami}` : '—'}</p><small>Pekerjaan: {p.pekerjaan_suami ?? '—'}</small></div>
          <div className="fam-box row"><div><p className="eyebrow">Kontak Darurat</p><p className="fam-name">{p.wa}</p></div><a className="kbtn green" href={wa(p.wa)} target="_blank" rel="noreferrer"><Img name="phone" />WhatsApp</a></div>
          <div className="fam-box"><p className="eyebrow">Alamat Rumah</p><p className="fam-addr">{p.alamat}</p></div>
        </section>
        <ul className="hamil-list">
          {peran !== 'hamil' && anak.map((a) => (
            <li key={a.id} className={a.usia < 60 ? 'on' : undefined}>
              <div className="hamil-top"><Badge tone={a.usia < 60 ? 'green' : 'gray'}>{a.usia < 60 ? 'Balita Aktif' : 'Sudah Lulus Balita'}</Badge></div>
              <p className="hamil-name"><span className="ava-sm"><Img name="avatar-balita" /></span><span className="txt">{a.nama}<small>{a.usia} bulan • {jkLabel[a.jk]}</small></span></p>
              <Link to={'/warga/anak?anak=' + a.id}>Buka Perkembangan Anak →</Link>
            </li>
          ))}
          {peran !== 'balita' && kehamilan.map((k) => (
            <li key={k.id} className={k.status === 'aktif' ? 'on' : undefined}>
              <div className="hamil-top"><Badge tone={k.status === 'aktif' ? 'green' : 'gray'}>Kehamilan {k.status === 'aktif' ? 'Aktif' : 'Selesai'}</Badge></div>
              <p className="hamil-name"><span><Img name="pregnant-fill" /></span>{k.status === 'aktif' ? 'Janin Calon Bayi' : 'Kehamilan'} ke {k.ke}</p>
              <Link to={'/warga/kehamilan?ke=' + k.id}>Buka Perkembangan Kehamilan →</Link>
            </li>
          ))}
          {!anak.length && !kehamilan.length && <li className="muted">Belum ada data anak atau kehamilan yang dicatat kader Posyandu.</li>}
        </ul>
      </div>

      <section className="kcard pendamping">
        <h2><Img name="info" />Pusat Pendampingan Kader <Badge tone="green">Aktif</Badge></h2>
        <p className="muted">Jika ada keluhan balita mogok makan, demam pasca imunisasi, atau tanda bahaya kehamilan, hubungi petugas resmi wilayah Anda:</p>
        <ul>
          {kontak.map((k, i) => (
            <li key={k.nama}>
              <span className={'kavatar ' + (i % 2 ? 'blue' : 'green')}>{inisial(k.nama)}</span>
              <div><b>{k.nama}</b><small>{k.jabatan ?? 'Kader Posyandu'}</small></div>
              <a className="kbtn green sm" href={wa(k.wa)} target="_blank" rel="noreferrer"><Img name="phone" />Chat WA</a>
            </li>
          ))}
          {!kontak.length && <li className="muted">Kontak kader tampil setelah data Anda tercatat di Posyandu.</li>}
        </ul>
      </section>

      {ganti && <GantiSandiModal jenis="warga" onClose={() => setGanti(false)} />}
      {ubah && <IbuModal nikTetap note="Wajib diisi" onClose={() => setUbah(false)} onSaved={muat}
        data={{ nik: akun.nik, nama: p.nama, suami: p.suami, tgl_lahir: p.tgl_lahir, wa: p.wa, alamat: p.alamat }}
        kirimData={(body) => api('/warga/saya', body, 'PUT')} />}
    </div>
  )
}

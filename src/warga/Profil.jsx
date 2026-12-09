import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { Img, Btn, Badge } from '../kader/ui.jsx'
import { IbuModal } from '../kader/forms.jsx'
import { IBU, anak, kehamilan, kontak, wa } from './data.js'

export default function Profil() {
  const peran = useOutletContext()
  const [ubah, setUbah] = useState(false)
  const hamil = peran !== 'balita' && kehamilan.find((k) => k.aktif)
  return (
    <div className="wpage">
      <Link to="/warga" className="back"><Img name="arrow-left" />Kembali ke Beranda</Link>

      <section className="kcard profile">
        <div className="profile-top">
          <span className="profile-ava"><Img name="avatar-ibu" /></span>
          <div><h1>{IBU.lengkap}</h1><p className="nik"><b>NIK:</b> {IBU.nik}</p></div>
          <div className="actions"><Btn kind="ghost" icon="edit" onClick={() => setUbah(true)}>Ubah Data</Btn></div>
        </div>
        <div className={'info-strips' + (hamil ? '' : ' one')}>
          <dl className="strip"><div><dt>Tanggal Lahir</dt><dd>{IBU.lahir}</dd></div><div><dt>Riwayat Kehamilan</dt><dd>{IBU.gpa}</dd></div></dl>
          {hamil && <dl className="strip"><div><dt>HPHT (Haid Terakhir)</dt><dd>{hamil.hpht}</dd></div><div><dt>HPL (Taksiran Lahir)</dt><dd className="blue">{hamil.hpl}</dd></div><div><dt>Usia Kehamilan</dt><dd>{hamil.minggu} Minggu</dd><small>Trimester {hamil.trimester}</small></div></dl>}
        </div>
      </section>

      <div className="detail-grid half">
        <section className="kcard family">
          <h2>Keluarga Siaga</h2>
          <div className="fam-box"><p className="eyebrow">Suami Siaga</p><p className="fam-name">{IBU.suami}</p><small>Pekerjaan: {IBU.kerja}</small></div>
          <div className="fam-box row"><div><p className="eyebrow">Kontak Darurat</p><p className="fam-name">{IBU.wa}</p></div><a className="kbtn green" href={wa(IBU.wa)} target="_blank" rel="noreferrer"><Img name="phone" />WhatsApp</a></div>
          <div className="fam-box"><p className="eyebrow">Alamat Rumah</p><p className="fam-addr">{IBU.alamat}</p></div>
        </section>
        <ul className="hamil-list">
          {peran !== 'hamil' && anak.map((a) => (
            <li key={a.id} className="on">
              <div className="hamil-top"><Badge tone="green">Balita Aktif</Badge></div>
              <p className="hamil-name"><span className="ava-sm"><Img name="avatar-balita" /></span><span className="txt">{a.nama}<small>{a.usia} bulan • {a.jk}</small></span></p>
              <Link to={'/warga/anak?anak=' + a.id}>Buka Perkembangan Anak →</Link>
            </li>
          ))}
          {peran !== 'balita' && kehamilan.map((k) => (
            <li key={k.ke} className={k.aktif ? 'on' : undefined}>
              <div className="hamil-top"><Badge tone={k.aktif ? 'green' : 'gray'}>Kehamilan {k.aktif ? 'Aktif' : 'Selesai'}</Badge></div>
              <p className="hamil-name"><span><Img name="pregnant-fill" /></span>{k.aktif ? 'Janin Calon Bayi' : 'Kehamilan'} ke {k.ke}</p>
              <Link to={'/warga/kehamilan?ke=' + k.ke}>Buka Perkembangan Kehamilan →</Link>
            </li>
          ))}
        </ul>
      </div>

      <section className="kcard pendamping">
        <h2><Img name="info" />Pusat Pendampingan Kader <Badge tone="green">Aktif</Badge></h2>
        <p className="muted">Jika ada keluhan balita mogok makan, demam pasca imunisasi, atau tanda bahaya kehamilan, hubungi petugas resmi wilayah Anda:</p>
        <ul>
          {kontak.map((k) => (
            <li key={k.nama}>
              <span className={'kavatar ' + k.tone}>{k.inisial}</span>
              <div><b>{k.nama}</b><small>{k.peran}</small></div>
              {k.wa
                ? <a className="kbtn green sm" href={wa(k.wa)} target="_blank" rel="noreferrer"><Img name="phone" />Chat WA</a>
                : <a className="kbtn ghost sm" href={'tel:' + k.tel}><Img name="phone-gray" />Panggil</a>}
            </li>
          ))}
        </ul>
      </section>

      {/* shortcut: belum tersimpan ke server; disambungkan ke data akun warga di Tahap 3d */}
      {ubah && <IbuModal data={{ nama: IBU.lengkap.replace('Ibu ', ''), nik: IBU.nik, tgl_lahir: '1998-04-12', suami: IBU.suami.replace('Bpk. ', ''), wa: IBU.wa, alamat: IBU.alamat }} note="Wajib diisi" kirimData={async () => ({})} onClose={() => setUbah(false)} />}
    </div>
  )
}

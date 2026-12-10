import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Img, Btn, Badge, STATUS, Muat } from './ui.jsx'
import { IbuModal, KehamilanModal, PemeriksaanDetail, AturUlangSandiModal } from './forms.jsx'
import { useApi } from '../api.js'
import { tglPanjang, angka, hariIni } from '../format.js'

export function RiskBanner({ icon, judul, label, tone, items }) {
  return (
    <section className={'kcard risk ' + tone}>
      <h2><span className="risk-ico"><Img name={icon} /></span>{judul}<Badge tone={tone === 'orange' ? 'orange' : 'red'}>{label}</Badge></h2>
      <div className="risk-grid">
        {items.map(([v, tag, t, d, c]) => (
          <div key={t} className={'risk-item ' + (c || tone)}>
            <div className="risk-top"><b>{v}</b><span className="rpill">{tag}</span></div>
            <p className="risk-t">{t}</p>{d && <small>{d}</small>}
          </div>
        ))}
      </div>
    </section>
  )
}

// Banner faktor risiko dari penilaian server; tidak tampil bila hasil terakhir sehat.
export function BannerPenilaian({ penilaian, judul }) {
  if (!penilaian || penilaian.status === 'sehat') return null
  const pantau = penilaian.status === 'pantauan'
  return <RiskBanner icon={pantau ? 'warning' : 'bulb'} tone={pantau ? 'red' : 'orange'} label={STATUS[penilaian.status]}
    judul={judul ?? (pantau ? 'Faktor yang Perlu Dipantau' : 'Faktor yang Perlu Dibina')}
    items={penilaian.faktor.map((f) => [f.nilai, f.tag, f.judul, f.ket, f.status === 'pantauan' ? 'red' : 'orange'])} />
}

export function Metric({ icon, label, value, unit, note, tag, tone = 'blue', alert }) {
  return (
    <div className={'kcard metric ' + tone + (alert ? ' alert' : '')}>
      <div className="metric-top">
        <span className="metric-ico"><Img name={icon} /></span>
        <p>{label}<br />TERAKHIR</p>
        {tag && <span className="metric-tag">{tag}</span>}
      </div>
      <p className="metric-val"><b>{value}</b> {unit}</p>
      <small>{note}</small>
    </div>
  )
}

// rows: [{ id, cells }] dari yang terbaru; onView(id) membuka detail pemeriksaan.
export function RiwayatTable({ head, rows, onView, title = 'Riwayat Kunjungan & Pemeriksaan', id }) {
  return (
    <section className="kcard riwayat-card" id={id}>
      <div className="riwayat-head"><h2>{title}</h2><span className="chip">Total {rows.length} Kunjungan Terdata</span></div>
      <div className="ktable-scroll">
        <table className="ktable plain">
          <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}<th>Aksi</th></tr></thead>
          <tbody>
            {rows.map((r) => <tr key={r.id}>{r.cells.map((c, j) => <td key={j}>{c}</td>)}<td><button type="button" className="icon-btn" aria-label="Lihat detail pemeriksaan" onClick={() => onView(r.id)}><Img name="eye" /></button></td></tr>)}
            {!rows.length && <tr><td colSpan={head.length + 1} className="muted">Belum ada pemeriksaan tercatat.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  )
}

// Selisih berat dengan kunjungan sebelumnya, mis. "+1,3 kg".
export const selisih = (a, b, unit) => (a?.[unit] != null && b?.[unit] != null ? `${a[unit] >= b[unit] ? '+' : '−'}${angka(Math.abs(a[unit] - b[unit]))} ${unit === 'bb' ? 'kg' : 'cm'}` : undefined)

// Membuka modal dari state navigasi (mis. dari tombol Edit di daftar), lalu membersihkan state agar tidak terbuka lagi saat dimuat ulang.
export function useModalAwal(peta) {
  const { state } = useLocation()
  const navigate = useNavigate()
  const awal = Object.entries(peta).find(([k]) => state?.[k])?.[1] ?? null
  useEffect(() => { if (state) navigate('.', { replace: true, state: null }) }, [])
  return useState(awal)
}

export default function DetailIbu() {
  const { id } = useParams()
  const { data: ibu, error, muat } = useApi(`/ibu/${id}`)
  const [modal, setModal] = useModalAwal({ ubah: 'edit', catatHamil: 'hamil' })
  const [pilih, setPilih] = useState(null)

  if (!ibu) return <div className="kpage"><Link to="/kader/ibu-hamil" className="back"><Img name="arrow-left" />Kembali ke Daftar Ibu Hamil</Link><Muat error={error} /></div>

  const aktif = ibu.kehamilan.find((k) => k.status === 'aktif')
  const k = ibu.kehamilan.find((x) => x.id === pilih) ?? aktif ?? ibu.kehamilan[0]
  const akhir = k?.riwayat.at(-1)
  const sebelum = k?.riwayat.at(-2)
  const faktor = (judul) => k?.penilaian?.faktor.find((f) => f.judul === judul)
  const usia = k?.usia
  const sisaMinggu = aktif?.hpl ? Math.max(0, Math.round((Date.parse(aktif.hpl) - Date.parse(hariIni())) / 864e5 / 7)) : null
  const tensiTinggi = faktor('Darah Tinggi (Tensi)')
  const lila = faktor('Lengan Kecil (LILA)')
  const bbKurang = faktor('Kenaikan Berat Badan')

  return (
    <div className="kpage">
      <Link to="/kader/ibu-hamil" className="back"><Img name="arrow-left" />Kembali ke Daftar Ibu Hamil</Link>

      {k === aktif && <BannerPenilaian penilaian={k?.penilaian} />}

      <section className="kcard profile">
        <div className="profile-top">
          <span className="profile-ava"><Img name="avatar-ibu" /></span>
          <div>
            <h1>{/^ibu\s/i.test(ibu.nama) ? ibu.nama : `Ibu ${ibu.nama}`} {aktif && <Badge tone="green-dot">Trimester {aktif.usia?.trimester}</Badge>}</h1>
            <p className="nik"><b>NIK:</b> {ibu.nik}</p>
          </div>
          <div className="actions">
            {ibu.akun_warga && <Btn kind="ghost" icon="lock" onClick={() => setModal('sandi')} title="Untuk warga yang lupa kata sandi akunnya">Atur Ulang Sandi Warga</Btn>}
            <Btn kind="ghost" icon="edit" onClick={() => setModal('edit')}>Ubah Data</Btn>
            <Btn kind="dark" icon="plus" onClick={() => setModal('hamil')}>Catat Kehamilan Baru</Btn>
          </div>
        </div>
        <div className="info-strips">
          <dl className="strip"><div><dt>Tanggal Lahir</dt><dd>{tglPanjang(ibu.tgl_lahir)}</dd></div><div><dt>Riwayat Kehamilan</dt><dd>{ibu.kehamilan[0]?.gpa ?? '—'}</dd></div></dl>
          <dl className="strip">
            <div><dt>HPHT (Haid Terakhir)</dt><dd>{tglPanjang(aktif?.hpht)}</dd></div>
            <div><dt>HPL (Taksiran Lahir)</dt><dd className="blue">{tglPanjang(aktif?.hpl)}</dd>{sisaMinggu != null && <small className="green">Tersisa {sisaMinggu} Minggu Lagi</small>}</div>
            <div><dt>Usia Kehamilan</dt><dd>{aktif?.usia ? `${aktif.usia.minggu} Minggu` : '—'}</dd>{aktif?.usia && <small>Masuk Bulan ke-{Math.floor(aktif.usia.minggu / 4.345) + 1}</small>}</div>
          </dl>
        </div>
      </section>

      <div className="detail-grid">
        <section className="kcard family">
          <h2>Keluarga Siaga</h2>
          <div className="fam-box"><p className="eyebrow">Suami Siaga</p><p className="fam-name">{ibu.suami ?? '—'}</p><small>Pekerjaan: {ibu.pekerjaan_suami ?? '—'}</small></div>
          <div className="fam-box row"><div><p className="eyebrow">Kontak Darurat</p><p className="fam-name">{ibu.wa ?? '—'}</p></div>{ibu.wa && <a className="kbtn green" href={`https://wa.me/62${ibu.wa.replace(/^0/, '')}`} target="_blank" rel="noreferrer"><Img name="phone" />WhatsApp</a>}</div>
          <div className="fam-box"><p className="eyebrow">Alamat Rumah</p><p className="fam-addr">{[ibu.alamat, ibu.rt_rw].filter(Boolean).join(' - ')}</p></div>
        </section>
        <div className="metric-grid">
          <Metric icon="scale" label="BERAT BADAN" value={angka(akhir?.bb)} unit="kg" note={akhir ? `${tglPanjang(akhir.tanggal)} (Minggu ke-${akhir.usia?.minggu ?? '—'})` : 'Belum ada pemeriksaan'} tag={selisih(akhir, sebelum, 'bb')} tone={bbKurang ? 'orange' : 'blue'} alert={!!bbKurang} />
          <Metric icon="tape" label="TINGGI BADAN" value={angka(akhir?.tb)} unit="cm" note="Pengukuran berdiri mikrotoa" tone="green" />
          {tensiTinggi
            ? <Metric icon="syringe" label="TEKANAN DARAH" value={`${akhir.sistolik}/${akhir.diastolik}`} unit="mmHg" note="Di atas batas 140/90" tag="Darah Tinggi" tone="red" alert />
            : <Metric icon="syringe" label="TEKANAN DARAH" value={akhir ? `${akhir.sistolik}/${akhir.diastolik}` : '—'} unit="mmHg" note="Dalam batas acuan (di bawah 140/90)" tag={akhir && 'Stabil'} tone="green" />}
          {lila
            ? <Metric icon="hand" label="LINGKAR LENGAN" value={angka(akhir.lila)} unit="cm" note={lila.status === 'pantauan' ? 'Kurang dari 23.0 cm' : 'Mendekati batas 23.0 cm'} tag={lila.status === 'pantauan' ? 'KEK' : 'Risiko KEK'} tone={lila.status === 'pantauan' ? 'red' : 'orange'} alert />
            : <Metric icon="hand" label="LINGKAR LENGAN" value={angka(akhir?.lila)} unit="cm" note="Rentang lingkar normal (23.5 cm ke atas)" tag={akhir && 'Stabil'} tone="blue" />}
        </div>
      </div>

      <div className="detail-grid half">
        <RiwayatTable id="riwayat-kunjungan" title={k ? `Riwayat Kunjungan Kehamilan ke-${k.ke}` : undefined}
          head={['Tanggal Kunjungan', 'Usia Kehamilan', 'Berat (BB)', 'Tekanan Darah', 'LILA']}
          rows={(k?.riwayat ?? []).toReversed().map((p) => ({ id: p.id, cells: [tglPanjang(p.tanggal), p.usia ? `${p.usia.minggu} mgg` : '—', `${angka(p.bb)} kg`, `${p.sistolik}/${p.diastolik}`, `${angka(p.lila)} cm`] }))}
          onView={(pid) => setModal({ lihat: pid })} />
        <section className="kcard hamil-card">
          <h2>Riwayat Kehamilan</h2>
          <ul className="hamil-list">
            {ibu.kehamilan.map((h) => (
              <li key={h.id} className={h.status === 'aktif' ? 'on' : undefined}>
                <div className="hamil-top">
                  <span className={'kbadge ' + (h.status === 'aktif' ? 'green' : 'gray')}>Kehamilan {h.status === 'aktif' ? 'Aktif' : 'Tidak Aktif'}</span>
                  <button type="button" className="icon-btn" aria-label={`Edit kehamilan ke-${h.ke}`} onClick={() => setModal({ kehamilan: h })}><Img name="edit" /></button>
                </div>
                <p className="hamil-name"><span><Img name="pregnant-fill" /></span>Janin Calon Bayi ke {h.ke}</p>
                <a href="#riwayat-kunjungan" onClick={() => setPilih(h.id)}>Buka Perkembangan Kehamilan →</a>
              </li>
            ))}
            {!ibu.kehamilan.length && <li className="muted">Belum ada catatan kehamilan. Klik Catat Kehamilan Baru.</li>}
          </ul>
        </section>
      </div>

      {modal === 'sandi' && <AturUlangSandiModal nama={ibu.nama} path="/kader/warga-sandi" body={{ nik: ibu.nik }} onClose={() => setModal(null)}
        cek={'Cocokkan dulu identitasnya dengan KTP atau Buku KIA. Sistem akan membuat kata sandi sementara untuk akun warga ini, dan pemiliknya wajib menggantinya saat masuk.'} />}
      {modal === 'edit' && <IbuModal data={ibu} onClose={() => setModal(null)} onSaved={muat} />}
      {modal === 'hamil' && <KehamilanModal ibuId={ibu.id} onClose={() => setModal(null)} onSaved={() => { setPilih(null); muat() }} />}
      {modal?.kehamilan && <KehamilanModal data={modal.kehamilan} onClose={() => setModal(null)} onSaved={muat} />}
      {modal?.lihat && <PemeriksaanDetail id={modal.lihat} onClose={() => setModal(null)} onSaved={muat} />}
    </div>
  )
}

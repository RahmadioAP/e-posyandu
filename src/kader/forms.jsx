import { useState } from 'react'
import { Img, Modal, Field, Input, STATUS, Muat } from './ui.jsx'
import { api, useApi } from '../api.js'
import { useAkun } from '../auth.jsx'
import { tglPanjang, angka, hariIni } from '../format.js'

// `simpan(elements)` mengirim data; bila gagal, pesannya tampil di atas formulir dan modal tetap terbuka.
export function FormModal({ icon, title, sub, onClose, simpan, submitLabel = 'Simpan Data', note = 'Wajib diisi kader', dark, children }) {
  const [err, setErr] = useState('')
  const [kirim, setKirim] = useState(false)
  async function submit(e) {
    e.preventDefault()
    setKirim(true); setErr('')
    try { await simpan(e.currentTarget.elements) } catch (x) { setErr(x.message); setKirim(false); e.target.closest('.kmodal-body')?.scrollTo(0, 0) }
  }
  return (
    <Modal icon={icon} title={title} sub={sub} onClose={onClose} footer={
      <>
        <span className="req-note"><b>*</b> {note}</span>
        {onClose && <button type="button" className="kbtn ghost" onClick={onClose}>Batal</button>}
        <button type="submit" form="kform" className={'kbtn ' + (dark ? 'dark' : 'primary')} disabled={kirim}><Img name="save" />{submitLabel}</button>
      </>
    }>
      <form id="kform" className="kform" onSubmit={submit}>
        {err && <p className="form-msg wide" role="alert">{err}</p>}
        {children}
      </form>
    </Modal>
  )
}

const nikProps = { inputMode: 'numeric', pattern: '\\d{16}', maxLength: 16, title: 'NIK harus 16 digit angka', required: true }
const nilai = (f, ...nama) => Object.fromEntries(nama.map((n) => [n, f[n].value]))

// data: ibu dari API (null = tambah). `kirimData` dipakai halaman lain yang menyimpan ke endpoint berbeda.
export function IbuModal({ data, onClose, onSaved, note, kirimData, nikTetap }) {
  const edit = !!data
  const [nik, setNik] = useState(edit ? data.nik : '')
  const alamat = edit ? [data.alamat, data.rt_rw].filter(Boolean).join(' - ') : ''
  async function simpan(f) {
    const body = { ...nilai(f, 'nama', 'suami', 'tgl_lahir', 'wa', 'alamat'), nik }
    const hasil = kirimData ? await kirimData(body) : edit ? await api(`/ibu/${data.id}`, body, 'PUT') : await api('/ibu', body)
    onSaved?.(hasil.id ?? data.id)
    onClose()
  }
  return (
    <FormModal icon="mother-24" onClose={onClose} note={note} simpan={simpan}
      title={edit ? 'Ubah Data Ibu' : 'Tambah Data Ibu'}
      sub={edit ? 'Ubah data ibu hingga sesuai dengan kondisi yang ada' : 'Daftarkan ibu baru ke register pemantauan KIA Posyandu'}>
      <Field label="Nomor Induk Kependudukan (NIK) Ibu Hamil" req wide>
        <Input icon="idcard" iconEnd={nik.length === 16 ? 'check-circle' : undefined} {...nikProps} readOnly={nikTetap} title={nikTetap ? 'NIK tidak dapat diubah' : nikProps.title} placeholder="0000000000000000" value={nik} onChange={(e) => setNik(e.target.value.replace(/\D/g, ''))} />
      </Field>
      <Field label="Nama Ibu Hamil" req><Input name="nama" icon="woman" required maxLength={100} placeholder="Nama Lengkap Sesuai KTP" defaultValue={data?.nama} /></Field>
      <Field label="Nama Suami" req><Input name="suami" icon="man" required maxLength={100} placeholder="Nama lengkap sesuai KTP" defaultValue={data?.suami ?? ''} /></Field>
      <Field label="Tanggal Lahir Ibu" req><Input name="tgl_lahir" type="date" required max={hariIni()} defaultValue={data?.tgl_lahir} /></Field>
      <Field label="Nomor WhatsApp" req><Input name="wa" icon="phone-gray" type="tel" inputMode="tel" pattern="08\d{8,11}" title="Nomor diawali 08, 10–13 digit" required placeholder="08xxxxxxxxxx" defaultValue={data?.wa ?? ''} /></Field>
      <Field label="Alamat Rumah" req wide><Input name="alamat" icon="pin" required maxLength={255} placeholder="Nama jalan, nomor rumah, RT/RW" defaultValue={alamat} /></Field>
    </FormModal>
  )
}

const fmt = (d) => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })

// HPL dengan rumus Naegele (HPHT + 280 hari); usia gestasi dihitung sampai hari ini.
function hitungKehamilan(hpht, today = new Date()) {
  const awal = new Date(hpht + 'T00:00:00')
  const hari = Math.max(0, Math.floor((today - awal) / 864e5))
  const minggu = Math.floor(hari / 7)
  return { hpl: fmt(new Date(awal.getTime() + 280 * 864e5)), minggu, hari: hari % 7, trimester: minggu < 14 ? 1 : minggu < 28 ? 2 : 3 }
}
console.assert(hitungKehamilan('2024-04-12', new Date('2024-10-14T00:00:00')).minggu === 26 && hitungKehamilan('2024-04-12').hpl === '17 Januari 2025', 'hitungKehamilan')

// data: kehamilan dari API (null = catat kehamilan baru untuk ibu `ibuId`).
export function KehamilanModal({ ibuId, data, onClose, onSaved }) {
  const edit = !!data
  const [hpht, setHpht] = useState(edit ? data.hpht ?? '' : '')
  const k = hpht && hitungKehamilan(hpht)
  async function simpan(f) {
    const body = { gpa: f.gpa.value, hpht, risiko: [...f.risiko].filter((x) => x.checked).map((x) => x.value) }
    if (edit) await api(`/kehamilan/${data.id}`, body, 'PUT')
    else await api(`/ibu/${ibuId}/kehamilan`, body)
    onSaved?.()
    onClose()
  }
  return (
    <FormModal icon="mother-24" onClose={onClose} simpan={simpan}
      title={edit ? 'Edit Data Ibu Hamil' : 'Tambah Data Ibu Hamil Baru'}
      sub={edit ? 'Perbarui data kehamilan sesuai kondisi terbaru' : 'Catat kehamilan baru. Kehamilan aktif sebelumnya akan ditandai selesai.'}>
      <Field label="Gravida / Paritas (Kehamilan Ke-)" req wide><Input name="gpa" icon="pregnant-gray" required placeholder="G1P0A0" pattern="[Gg]\d+[Pp]\d+[Aa]\d+" title="Format GxPxAx, contoh G1P0A0" defaultValue={data?.gpa} /></Field>
      <Field label="Hari Pertama Haid Terakhir (HPHT)" req wide>
        <Input type="date" required max={hariIni()} value={hpht} onChange={(e) => setHpht(e.target.value)} />
        <span className="hpl">
          <em className="g">Perkiraan Lahir (HPL): {k ? k.hpl : '-'}</em>
          <em className="b">Usia Gestasi: {k ? `${k.minggu} Minggu ${k.hari} Hari (Trimester ${k.trimester})` : '-'}</em>
        </span>
      </Field>
      <fieldset className="kfield wide">
        <legend className="kfield-lbl">Skrining Faktor Risiko Awal <i>(Dapat memilih lebih dari satu)</i></legend>
        <div className="radio2 check3">
          {['Non-Risiko', 'Hipertensi', 'Anemia'].map((r) => <label key={r}><input type="checkbox" name="risiko" value={r} defaultChecked={data?.risiko_awal?.includes(r)} />{r}</label>)}
        </div>
      </fieldset>
    </FormModal>
  )
}

// data: balita dari API (null = tambah).
export function BalitaModal({ data, onClose, onSaved }) {
  const edit = !!data
  const [nik, setNik] = useState(edit ? data.nik ?? '' : '')
  async function simpan(f) {
    const body = { ...nilai(f, 'nama', 'tgl_lahir', 'jk', 'bb_lahir', 'tb_lahir', 'nik_ibu', 'ayah'), nik }
    const hasil = edit ? await api(`/balita/${data.id}`, body, 'PUT') : await api('/balita', body)
    onSaved?.(hasil.id ?? data.id)
    onClose()
  }
  return (
    <FormModal icon="mother-24" onClose={onClose} simpan={simpan}
      title={edit ? 'Ubah Data Balita' : 'Tambah Data Balita Baru'}
      sub={edit ? 'Ubah data balita hingga sesuai dengan kondisi yang ada' : 'Daftarkan Balita  baru ke register pemantauan KIA Posyandu'}>
      <Field label="Nomor Induk Kependudukan (NIK) Balita" req wide>
        <Input icon="idcard" iconEnd={nik.length === 16 ? 'check-circle' : undefined} {...nikProps} placeholder="0000000000000000" value={nik} onChange={(e) => setNik(e.target.value.replace(/\D/g, ''))} />
      </Field>
      <Field label="Nama Balita" req wide><Input name="nama" icon="head" required maxLength={100} placeholder="Nama Lengkap Sesuai Akta Kelahiran" defaultValue={data?.nama} /></Field>
      <Field label="Tanggal Lahir Balita" req><Input name="tgl_lahir" type="date" required max={hariIni()} defaultValue={data?.tgl_lahir} /></Field>
      <fieldset className="kfield">
        <legend className="kfield-lbl">Jenis Kelamin<b> *</b></legend>
        <div className="radio2">
          <label><input type="radio" name="jk" value="P" required defaultChecked={data?.jk === 'P'} />Perempuan</label>
          <label><input type="radio" name="jk" value="L" defaultChecked={data?.jk === 'L'} />Laki - Laki</label>
        </div>
      </fieldset>
      <Field label="Berat Badan Lahir (BBL)" req><Input name="bb_lahir" icon="scale-gray" type="number" step="0.01" min="0.5" max="6" required placeholder="00.0" defaultValue={data?.bb_lahir ?? ''} /></Field>
      <Field label="Panjang Badan Lahir (PBL)" req><Input name="tb_lahir" icon="tape-gray" type="number" step="0.1" min="25" max="65" required placeholder="000" defaultValue={data?.tb_lahir ?? ''} /></Field>
      <Field label="NIK Ibu" req><Input name="nik_ibu" icon="woman" {...nikProps} placeholder="NIK sesuai KTP" defaultValue={data?.nik_ibu} /></Field>
      <Field label="Nama Ayah" opt><Input name="ayah" icon="man" maxLength={100} placeholder="Nama lengkap sesuai KTP" defaultValue={data?.ayah ?? ''} /></Field>
    </FormModal>
  )
}

function Sel({ name, options, value, onChange, defaultValue, required, kosong = 'Pilih' }) {
  return (
    <span className="kinput sel">
      <select name={name} required={required} {...(onChange ? { value, onChange: (e) => onChange(e.target.value) } : { defaultValue: defaultValue ?? '' })}>
        <option value="" disabled={required}>{kosong}</option>
        {options.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>))}
      </select>
      <Img name="chevron-down" />
    </span>
  )
}

const jkLabel = { L: 'Laki-laki', P: 'Perempuan' }

// jenis: 'Balita' | 'Ibu Hamil'. pesertaId: peserta yang sudah dipilih (dari halaman detail). edit: pemeriksaan dari API.
export function PemeriksaanModal({ jenis, pesertaId, edit, onClose, onSaved }) {
  const akun = useAkun()
  const [tab, setTab] = useState(edit ? (edit.jenis === 'ibu' ? 'Ibu Hamil' : 'Balita') : jenis || 'Balita')
  const balita = tab === 'Balita'
  const daftarBalita = useApi('/balita').data?.filter((b) => b.aktif) ?? []
  const daftarIbu = useApi('/ibu').data?.filter((i) => i.hamil) ?? []
  const kader = useApi('/kader/aktif').data ?? []
  const [pilih, setPilih] = useState(pesertaId ? String(pesertaId) : '')
  const peserta = (balita ? daftarBalita : daftarIbu).find((x) => String(x.id) === pilih)
  const v = (k) => edit?.[k] ?? ''

  async function simpan(f) {
    const body = {
      ...nilai(f, 'tanggal', 'kader_id', 'bb', 'tb', 'lila', 'catatan'),
      ...(balita ? nilai(f, 'lk', 'vitamin_a', 'imunisasi') : nilai(f, 'sistolik', 'diastolik', 'hb')),
    }
    if (edit) await api(`/pemeriksaan/${edit.id}`, body, 'PUT')
    else await api('/pemeriksaan', { ...body, jenis: balita ? 'balita' : 'ibu', peserta_id: pilih })
    onSaved?.()
    onClose()
  }

  return (
    <FormModal icon={balita ? 'baby-24' : 'mother-24'} onClose={onClose} dark note="Wajib diisi kader" simpan={simpan}
      title={edit ? 'Edit Data Pemeriksaan' : 'Tambah Data Pemeriksaan'}
      sub={edit ? 'Perbarui hasil pemeriksaan pada kunjungan ini.' : 'Catat hasil kunjungan peserta Posyandu.'}
      submitLabel={edit ? 'Simpan Perubahan' : 'Simpan Pemeriksaan'}>
      {!edit && !pesertaId && (
        <div className="seg wide" role="tablist">
          {['Balita', 'Ibu Hamil'].map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => { setTab(t); setPilih('') }}>{t}</button>)}
        </div>
      )}
      <Field label={balita ? 'Peserta balita' : 'Peserta ibu hamil'} req wide>
        {edit
          ? <span className="kinput"><input value={edit.nama} readOnly /></span>
          : <Sel required kosong="Pilih peserta" value={pilih} onChange={setPilih} options={(balita ? daftarBalita : daftarIbu).map((x) => [String(x.id), x.nama])} />}
        {(edit || peserta) && (
          <span className="pinfo">
            <b>NIK: {(edit ?? peserta).nik}</b>
            <small>
              {balita
                ? edit ? `${jkLabel[edit.jk]} • ${tglPanjang(edit.tgl_lahir)}` : `${jkLabel[peserta.jk]} • ${tglPanjang(peserta.tgl_lahir)} • Usia ${peserta.usia} bulan`
                : edit ? `${edit.gpa ?? ''}` : `Usia kehamilan: ${peserta.usia?.minggu} minggu • Trimester ${peserta.usia?.trimester}`}
            </small>
          </span>
        )}
      </Field>
      <Field label="Tanggal pemeriksaan" req><Input name="tanggal" type="date" required max={hariIni()} defaultValue={edit?.tanggal ?? hariIni()} /></Field>
      <Field label="Kader pemeriksa" req>
        {/* key: pilihan awal baru terpasang setelah daftar kader termuat */}
        <Sel key={kader.length} name="kader_id" required kosong="Pilih kader" options={kader.map((k) => [String(k.id), k.nama])} defaultValue={String(edit?.kader_id ?? akun.id)} />
      </Field>
      <div className="sub-head wide"><h3>{balita ? 'Hasil pengukuran & layanan' : 'Hasil pengukuran ibu hamil'}</h3><span>Isi sesuai hasil pemeriksaan peserta.</span></div>
      <div className="three wide">
        <Field label="Berat badan" req><Input name="bb" type="number" step="0.01" required placeholder="0,0" suffix="kg" defaultValue={v('bb')} /></Field>
        <Field label={balita ? 'Tinggi / panjang badan' : 'Tinggi badan'} req><Input name="tb" type="number" step="0.1" required placeholder="0,0" suffix="cm" defaultValue={v('tb')} /></Field>
        {balita
          ? <Field label="Lingkar kepala" req><Input name="lk" type="number" step="0.1" required placeholder="0,0" suffix="cm" defaultValue={v('lk')} /></Field>
          : <Field label="Lingkar lengan (LILA)" req><Input name="lila" type="number" step="0.1" required placeholder="0,0" suffix="cm" defaultValue={v('lila')} /></Field>}
        {balita ? (
          <>
            <Field label="Lingkar lengan (LILA)" req><Input name="lila" type="number" step="0.1" required placeholder="0,0" suffix="cm" defaultValue={v('lila')} /></Field>
            <Field label="Vitamin A"><Sel name="vitamin_a" kosong="Pilih status" options={['Sudah diberikan', 'Belum diberikan']} defaultValue={v('vitamin_a')} /></Field>
            <Field label="Imunisasi"><Sel name="imunisasi" kosong="Pilih status" options={['Sesuai usia', 'Belum lengkap']} defaultValue={v('imunisasi')} /></Field>
          </>
        ) : (
          <>
            <Field label="Tekanan darah sistolik" req><Input name="sistolik" type="number" required placeholder="000" suffix="mmHg" defaultValue={v('sistolik')} /></Field>
            <Field label="Tekanan darah diastolik" req><Input name="diastolik" type="number" required placeholder="00" suffix="mmHg" defaultValue={v('diastolik')} /></Field>
            <Field label="Hemoglobin (Hb)"><Input name="hb" type="number" step="0.1" placeholder="0,0" suffix="g/dL" defaultValue={v('hb')} /></Field>
          </>
        )}
      </div>
      <Field label="Catatan & tindak lanjut" wide>
        <Input name="catatan" maxLength={1000} placeholder="Tambahkan keluhan, layanan, atau tindak lanjut pemeriksaan..." defaultValue={v('catatan')} />
        <small className="khint">Status pemeriksaan (Sehat / Perlu Pembinaan / Perlu Pantauan) dinilai otomatis dari hasil pengukuran.</small>
      </Field>
    </FormModal>
  )
}

export function PemeriksaanDetail({ id, onClose, onSaved, readOnly }) {
  const [editing, setEditing] = useState(false)
  const { data: p, error } = useApi(`/pemeriksaan/${id}`)
  if (editing) return <PemeriksaanModal edit={p} onClose={onClose} onSaved={onSaved} />
  const balita = p?.jenis === 'balita'
  const jenis = balita ? 'Balita' : 'Ibu Hamil'
  const m = !p ? [] : balita
    ? [['Berat badan', angka(p.bb), 'kg'], ['Tinggi / panjang badan', angka(p.tb), 'cm'], ['Lingkar kepala', angka(p.lk), 'cm'], ['Lingkar lengan (LILA)', angka(p.lila), 'cm'], ['Vitamin A', p.vitamin_a ?? '—'], ['Imunisasi', p.imunisasi ?? '—']]
    : [['Berat badan', angka(p.bb), 'kg'], ['Tinggi badan', angka(p.tb), 'cm'], ['Lingkar lengan (LILA)', angka(p.lila), 'cm'], ['Tekanan darah', `${p.sistolik}/${p.diastolik}`, 'mmHg'], ['Hemoglobin (Hb)', angka(p.hb), p.hb == null ? '' : 'g/dL'], ['Usia kehamilan', p.usia?.minggu ?? '—', 'minggu']]
  return (
    <Modal icon={balita ? 'baby-24' : 'mother-24'} title={p ? `Detail Pemeriksaan ${jenis}` : 'Detail Pemeriksaan'} sub="Hasil pemeriksaan pada satu kunjungan peserta." onClose={onClose} footer={
      <>
        <span className="req-note">Data kunjungan tersimpan</span>
        <button type="button" className="kbtn ghost" onClick={onClose}>Tutup</button>
        {!readOnly && p && <button type="button" className="kbtn dark" onClick={() => setEditing(true)}>Edit Pemeriksaan</button>}
      </>
    }>
      {!p ? <Muat error={error} /> : (
        <div className="det">
          <div className="det-who">
            <div>
              <h3>{p.nama}</h3><p>NIK: {p.nik}</p>
              <b>{balita ? `${jkLabel[p.jk]} • ${p.usia.bulan} bulan • Ibu: ${p.ibu}` : `Usia kehamilan ${p.usia?.minggu ?? '—'} minggu • Trimester ${p.usia?.trimester ?? '—'} • ${p.gpa}`}</b>
            </div>
            <span>{jenis}</span>
          </div>
          <dl className="det-meta"><div><dt>Tanggal Pemeriksaan</dt><dd>{tglPanjang(p.tanggal)}</dd></div><div><dt>Kader Pemeriksa</dt><dd>{p.pemeriksa ?? '—'}</dd></div></dl>
          <h3 className="det-h">Hasil pengukuran &amp; layanan</h3>
          <div className="det-grid">{m.map(([l, val, u]) => <div key={l}><p>{l}</p><b className={u ? '' : 'txt'}>{val}{u && <sup>{u}</sup>}</b></div>)}</div>
          <p className={'det-status ' + p.status}><Img name={p.status === 'sehat' ? 'check-circle' : 'warning'} /><b>Status pemeriksaan: {STATUS[p.status] ?? '—'}</b><span>Tercatat</span></p>
          <h3 className="det-h">Catatan &amp; tindak lanjut</h3>
          <p className="det-note">{p.catatan || 'Tidak ada catatan.'}</p>
          <small className="det-id">ID: PEM-{balita ? 'BLT' : 'IH'}-{p.tanggal.replaceAll('-', '')}-{String(p.id).padStart(3, '0')} • Dicatat {tglPanjang(p.created_at.slice(0, 10))}, {p.created_at.slice(11, 16)} WIB</small>
        </div>
      )}
    </Modal>
  )
}

// data: agenda dari API (null = tambah).
export const KATEGORI_AGENDA = ['Pemeriksaan Rutin', 'Ibu Hamil', 'Imunisasi & PMT', 'Penyuluhan', 'Lainnya']
export function AgendaModal({ data, onClose, onSaved }) {
  const edit = !!data
  async function simpan(f) {
    const body = nilai(f, 'tanggal', 'jam_mulai', 'jam_selesai', 'kategori', 'sasaran', 'judul', 'deskripsi', 'lokasi', 'penanggung_jawab', 'catatan')
    if (edit) await api(`/agenda/${data.id}`, body, 'PUT')
    else await api('/agenda', body)
    onSaved?.()
    onClose()
  }
  return (
    <FormModal icon="calendar" onClose={onClose} simpan={simpan}
      title={edit ? 'Ubah Agenda Posyandu' : 'Tambah Agenda Posyandu'}
      sub="Agenda tampil di beranda kader dan di halaman Jadwal warga sesuai sasarannya.">
      <Field label="Judul Kegiatan" req wide><Input name="judul" required maxLength={150} placeholder="mis. Penimbangan Balita & Pemeriksaan Kehamilan Rutin" defaultValue={data?.judul} /></Field>
      <Field label="Tanggal" req><Input name="tanggal" type="date" required min={edit ? undefined : hariIni()} defaultValue={data?.tanggal} /></Field>
      <Field label="Kategori" req><Sel name="kategori" required options={[...new Set([...KATEGORI_AGENDA, ...(data ? [data.kategori] : [])])]} defaultValue={data?.kategori} /></Field>
      <Field label="Jam Mulai" req><Input name="jam_mulai" type="time" required defaultValue={data?.jam_mulai?.slice(0, 5) ?? '08:00'} /></Field>
      <Field label="Jam Selesai" req><Input name="jam_selesai" type="time" required defaultValue={data?.jam_selesai?.slice(0, 5) ?? '11:00'} /></Field>
      <Field label="Sasaran" req><Sel name="sasaran" required options={[['semua', 'Semua warga'], ['balita', 'Ibu balita'], ['ibu', 'Ibu hamil']]} defaultValue={data?.sasaran ?? 'semua'} /></Field>
      <Field label="Lokasi" opt><Input name="lokasi" maxLength={100} placeholder="mis. Balai Desa Sukamaju" defaultValue={data?.lokasi ?? ''} /></Field>
      <Field label="Penanggung Jawab" opt><Input name="penanggung_jawab" maxLength={100} placeholder="mis. Bidan Rina Marlina" defaultValue={data?.penanggung_jawab ?? ''} /></Field>
      <Field label="Catatan untuk Warga" opt><Input name="catatan" maxLength={100} placeholder="mis. Wajib Bawa Buku KIA" defaultValue={data?.catatan ?? ''} /></Field>
      <Field label="Deskripsi Kegiatan" opt wide><Input name="deskripsi" maxLength={2000} placeholder="Layanan yang diberikan pada kegiatan ini" defaultValue={data?.deskripsi ?? ''} /></Field>
    </FormModal>
  )
}

// Ganti sandi oleh pemilik akun. `wajib`: setelah sandi diatur ulang petugas; modal tidak bisa ditutup.
export function GantiSandiModal({ jenis, wajib, onClose, onDone }) {
  const min = jenis === 'kader' ? 8 : 6
  async function simpan(f) {
    if (f.baru.value !== f.ulang.value) throw new Error('Konfirmasi kata sandi baru tidak sama')
    await api('/auth/sandi', { lama: f.lama.value, baru: f.baru.value })
    onDone?.()
    onClose?.()
  }
  return (
    <FormModal icon="lock" onClose={wajib ? undefined : onClose} simpan={simpan} note="Wajib diisi" submitLabel="Simpan Kata Sandi"
      title={wajib ? 'Buat Kata Sandi Baru' : 'Ganti Kata Sandi'}
      sub={wajib ? 'Anda masuk dengan kata sandi sementara dari petugas. Buat kata sandi baru yang hanya Anda ketahui sebelum melanjutkan.' : 'Perangkat lain yang sedang masuk dengan akun ini akan dikeluarkan.'}>
      <Field label={wajib ? 'Kata Sandi Sementara' : 'Kata Sandi Saat Ini'} req wide><Input name="lama" type="password" required autoComplete="current-password" /></Field>
      <Field label="Kata Sandi Baru" req><Input name="baru" type="password" required minLength={min} maxLength={128} autoComplete="new-password" placeholder={`Minimal ${min} karakter`} /></Field>
      <Field label="Ulangi Kata Sandi Baru" req><Input name="ulang" type="password" required minLength={min} maxLength={128} autoComplete="new-password" /></Field>
    </FormModal>
  )
}

// Atur ulang sandi akun orang lain: konfirmasi dulu, lalu tampilkan sandi sementara sekali saja.
export function AturUlangSandiModal({ nama, path, body = {}, cek, onClose, onDone }) {
  const [hasil, setHasil] = useState(null)
  if (hasil) {
    return (
      <Modal icon="lock" title="Kata Sandi Sementara" sub={`Untuk ${hasil.nama}`} onClose={onClose}
        footer={<button type="button" className="kbtn primary" onClick={onClose}>Selesai</button>}>
        <p className="sandi-temp" aria-label="Kata sandi sementara">{hasil.sandi}</p>
        <p className="muted">Sampaikan langsung kepada pemilik akun, jangan lewat grup. Kata sandi ini hanya ditampilkan sekali. Pemilik akun wajib menggantinya saat masuk.</p>
      </Modal>
    )
  }
  return (
    <FormModal icon="lock" onClose={onClose} note="Sesi lama akun ini akan dikeluarkan" submitLabel="Atur Ulang" dark
      title="Atur Ulang Kata Sandi" sub={`Akun ${nama}`}
      simpan={async () => { const h = await api(path, body); setHasil(h); onDone?.() }}>
      <p className="wide">{cek}</p>
    </FormModal>
  )
}

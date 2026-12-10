import { Routes, Route } from 'react-router-dom'
import TidakDitemukan from './pages/TidakDitemukan.jsx'
import Landing from './pages/Landing.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import KaderLayout from './kader/KaderLayout.jsx'
import { KaderLogin, KaderDaftar } from './kader/KaderAuth.jsx'
import Beranda from './kader/Beranda.jsx'
import DaftarIbu from './kader/DaftarIbu.jsx'
import DetailIbu from './kader/DetailIbu.jsx'
import DaftarBalita from './kader/DaftarBalita.jsx'
import DetailBalita from './kader/DetailBalita.jsx'
import Riwayat from './kader/Riwayat.jsx'
import Laporan from './kader/Laporan.jsx'
import Persetujuan from './kader/Persetujuan.jsx'
import Agenda from './kader/Agenda.jsx'
import { Wajib } from './auth.jsx'
import WargaLayout from './warga/WargaLayout.jsx'
import BerandaWarga from './warga/Beranda.jsx'
import Jadwal from './warga/Jadwal.jsx'
import Profil from './warga/Profil.jsx'
import { PerkembanganAnak, PerkembanganKehamilan } from './warga/Perkembangan.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/warga" element={<Wajib jenis="warga"><WargaLayout /></Wajib>}>
        <Route index element={<BerandaWarga />} />
        <Route path="jadwal" element={<Jadwal />} />
        <Route path="profil" element={<Profil />} />
        <Route path="kehamilan" element={<PerkembanganKehamilan />} />
        <Route path="anak" element={<PerkembanganAnak />} />
        <Route path="*" element={<TidakDitemukan kembali="/warga" />} />
      </Route>
      <Route path="/kader/login" element={<KaderLogin />} />
      <Route path="/kader/daftar" element={<KaderDaftar />} />
      <Route path="/kader" element={<Wajib jenis="kader"><KaderLayout /></Wajib>}>
        <Route index element={<Beranda />} />
        <Route path="ibu-hamil" element={<DaftarIbu />} />
        <Route path="ibu-hamil/:id" element={<DetailIbu />} />
        <Route path="balita" element={<DaftarBalita />} />
        <Route path="balita/:id" element={<DetailBalita />} />
        <Route path="riwayat" element={<Riwayat />} />
        <Route path="laporan" element={<Laporan />} />
        <Route path="agenda" element={<Agenda />} />
        <Route path="persetujuan" element={<Persetujuan />} />
        <Route path="*" element={<TidakDitemukan kembali="/kader" />} />
      </Route>
      <Route path="*" element={<TidakDitemukan penuh />} />
    </Routes>
  )
}

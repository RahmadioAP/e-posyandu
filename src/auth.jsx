import { createContext, useContext, useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { api } from './api.js'
import { GantiSandiModal } from './kader/forms.jsx'

const AkunContext = createContext(null)
export const useAkun = () => useContext(AkunContext)

const LOGIN = { warga: '/login', kader: '/kader/login' }

// Membungkus halaman yang wajib login sebagai `jenis` (warga/kader); selain itu diarahkan ke halaman masuk.
export function Wajib({ jenis, children }) {
  const [akun, setAkun] = useState()
  const { pathname } = useLocation()
  useEffect(() => { api('/auth/saya').then(setAkun, () => setAkun(null)) }, [])

  if (akun === undefined) return null
  if (!akun || akun.jenis !== jenis) return <Navigate to={LOGIN[jenis]} replace state={{ dari: pathname }} />
  const keluar = () => api('/auth/keluar', {}).finally(() => setAkun(null))
  return (
    <AkunContext.Provider value={{ ...akun, keluar }}>
      {children}
      {Boolean(akun.wajib_ganti_sandi) && <GantiSandiModal jenis={jenis} wajib onDone={() => setAkun({ ...akun, wajib_ganti_sandi: 0 })} />}
    </AkunContext.Provider>
  )
}

import { useCallback, useEffect, useState } from 'react'

// Pemanggil API backend. Melempar Error berisi pesan dari server bila gagal.
export async function api(path, body, method = body === undefined ? 'GET' : 'POST') {
  const res = await fetch('/api' + path, {
    method,
    ...(body !== undefined && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  }).catch(() => { throw new Error('Tidak dapat terhubung ke server') })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.error || 'Tidak dapat terhubung ke server'), { status: res.status })
  return data
}

// Memuat data GET; `muat` dipanggil ulang setelah data diubah.
export function useApi(path) {
  const [state, setState] = useState({})
  const muat = useCallback(() => api(path).then((data) => setState({ data }), (e) => setState({ error: e.message })), [path])
  useEffect(() => { muat() }, [muat])
  return { data: state.data, error: state.error, muat }
}

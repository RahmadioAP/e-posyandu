// Pemanggil API backend. Melempar Error berisi pesan dari server bila gagal.
export async function api(path, body) {
  const res = await fetch('/api' + path, body === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => { throw new Error('Tidak dapat terhubung ke server') })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.error || 'Tidak dapat terhubung ke server'), { status: res.status })
  return data
}

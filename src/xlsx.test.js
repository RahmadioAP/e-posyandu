// Uji: berkas dari xlsxBytes harus ZIP yang valid dan berisi sel yang benar (dicek ulang dengan openpyxl bila ada).
import test from 'node:test'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { xlsxBytes } from './xlsx.js'

test('xlsx berisi header, teks, angka, dan karakter khusus', () => {
  const b = xlsxBytes([{ nama: 'Uji/1', kolom: [{ judul: 'Nama' }, { judul: 'BB (kg)' }], baris: [['Ibu <Ani> & "Siti"', 8.5], ['Nara', null], ['Ñandú ✓', 12]] }])
  assert.equal(b[0], 0x50); assert.equal(b[1], 0x4b) // "PK"
  const teks = new TextDecoder().decode(b)
  assert.match(teks, /Ibu &lt;Ani&gt; &amp; &quot;Siti&quot;/)
  assert.match(teks, /<v>8.5<\/v>/)
  if (process.env.XLSX_OUT) writeFileSync(process.env.XLSX_OUT, b)
})

export const wa = (no) => 'https://wa.me/62' + no.replace(/^0/, '')

// Contoh tahapan perkembangan umum per kelompok usia (bulan), sebagai panduan orang tua; bukan hasil penilaian.
export const tahapan = [
  [3, 'Tahapan usia 0–3 bulan', [['Motorik kasar', 'Mengangkat kepala saat tengkurap'], ['Bahasa', 'Bereaksi terhadap suara'], ['Sosial & kemandirian', 'Tersenyum saat diajak bicara']]],
  [6, 'Tahapan usia 3–6 bulan', [['Motorik kasar', 'Berguling dari telentang ke tengkurap'], ['Bahasa', 'Tertawa dan mengoceh'], ['Sosial & kemandirian', 'Meraih mainan di dekatnya']]],
  [9, 'Tahapan usia 6–9 bulan', [['Motorik kasar', 'Duduk tanpa bantuan'], ['Bahasa', 'Mengoceh "mama", "papa"'], ['Sosial & kemandirian', 'Mengenali orang terdekat']]],
  [12, 'Tahapan usia 9–12 bulan', [['Motorik kasar', 'Berdiri berpegangan'], ['Bahasa', 'Menyebut satu kata bermakna'], ['Sosial & kemandirian', 'Melambaikan tangan']]],
  [18, 'Tahapan usia 12–18 bulan', [['Motorik kasar', 'Berjalan sendiri'], ['Bahasa', 'Menyebut beberapa kata'], ['Sosial & kemandirian', 'Minum dari gelas sendiri']]],
  [24, 'Tahapan usia 18–24 bulan', [['Motorik kasar', 'Berlari dan menendang bola'], ['Bahasa', 'Menyebut 2–3 kata bermakna'], ['Sosial & kemandirian', 'Makan sendiri dengan sendok']]],
  [36, 'Tahapan usia 24–36 bulan', [['Motorik kasar', 'Melompat dengan dua kaki'], ['Bahasa', 'Berbicara dengan kalimat pendek'], ['Sosial & kemandirian', 'Mencuci tangan sendiri']]],
  [48, 'Tahapan usia 36–48 bulan', [['Motorik kasar', 'Mengayuh sepeda roda tiga'], ['Bahasa', 'Menyebut nama dan umurnya'], ['Sosial & kemandirian', 'Bermain bersama teman']]],
  [61, 'Tahapan usia 48–60 bulan', [['Motorik kasar', 'Berdiri dengan satu kaki'], ['Bahasa', 'Bercerita dengan kalimat sederhana'], ['Sosial & kemandirian', 'Memakai pakaian sendiri']]],
]
export const tahapanUsia = (bulan) => tahapan.find(([batas]) => bulan < batas) ?? tahapan.at(-1)

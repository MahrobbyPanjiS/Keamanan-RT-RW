# Desain

## Prinsip
Antarmuka harus modern, cepat, mudah dipahami dalam kondisi darurat, dan tidak menyerupai template generik. Setiap role memiliki hierarki visual berbeda namun tetap satu sistem desain. Aksi berbahaya memerlukan konfirmasi jelas; informasi sensitif tidak ditampilkan mencolok. Konten dan kontrol prioritas didasarkan pada konteks lapangan, bukan dekorasi.

## Tipografi
- Gunakan sans-serif antarmuka yang terbaca pada layar kecil.
- Gunakan monospace/tabular untuk koordinat GPS, nomor blok/HP, stempel waktu, dan kode laporan.
- Pertahankan alignment numerik dan hindari pemisahan angka pada baris.
- Ukuran teks memadai untuk patroli, kontras tinggi, dan kontrol sentuh.

## Palet permukaan
### Terang
- Surface: netral hangat terang.
- Surface elevated: putih/netral.
- Border: abu-abu rendah kontras.
- Primary: hijau keamanan.
- Text: abu-abu sangat gelap.

### Gelap
- Surface: biru/abu gelap.
- Surface elevated: lapisan lebih terang.
- Border: abu-abu gelap.
- Primary: hijau cerah tetapi kontras.
- Text: netral sangat terang.

### Warna semantik
- Portal TERBUKA: hijau.
- Portal TERTUTUP: merah/merah tua.
- Urgensi RENDAH: biru.
- Urgensi SEDANG: kuning/amber.
- Urgensi TINGGI: oranye.
- Urgensi SOS: merah.
- Petugas ONLINE: hijau.
- Petugas PATROLI: biru/amber.
- Petugas OFFLINE: abu-abu.

Semantik tidak boleh bergantung hanya pada warna; gunakan ikon, label, dan pola.

## Animasi
Animasi bermakna untuk memperjelas perubahan status atau perhatian: Dynamic Island/toast singkat, live pulse dengan intensitas rendah, transisi 2D/3D peta yang halus, serta konfirmasi aksi. Hindari gerak dekoratif tanpa tujuan. Hormati `prefers-reduced-motion`: hilangkan pulse berkelanjutan dan transisi besar atau batasi pada perubahan warna/opacity.

## Responsivitas
- Mobile-first untuk warga dan petugas.
- Dashboard petugas mendukung operasi satu tangan: kontrol utama dekat jangkauan ibu jari, GPS dan portal mudah dijangkau, serta minimalkan ketikan.
- Form warga cepat, field penting jelas, validasi inline, dan pelaporan SOS tidak menutup pilihan keselamatan.
- Desktop untuk RT/RW dengan kepadatan informasi terkontrol, tabel, peta, dan panel analitik.
- Jangan menampilkan seluruh data sekali pada mobile; gunakan panel dan langkah/progresif disclosure.

## Pembeda dashboard role
- Warga: ringan, orientasi laporan/status/pengumuman/peta aman.
- Petugas: operasional, kontrol cepat portal/GPS/laporan/patroli.
- RT: pemantauan lingkup RT, verifikasi, pengumuman dan tindak lanjut.
- RW: administratif lintas wilayah, storage, pengaturan, analitik dan audit.

## Peta
Peta mendukung 2D dan 3D, tema Terang/Gelap/Satelit, rotasi/bearing/pitch, kontrol layer mandiri, preferensi browser, dan indikator koneksi `LIVE/POLLING/TERPUTUS`. Marking petugas, portal, laporan, pos, geofence, dan garis jarak harus dapat dibedakan warna/bentuk/label.

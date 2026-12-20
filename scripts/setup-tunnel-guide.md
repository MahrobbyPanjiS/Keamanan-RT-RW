# Kerangka Panduan Reverse Tunnel HTTPS ke Server Rust Lokal (Windows 11)

Panduan ini adalah kerangka Tahap 1; angka, nama provider, dan perintah dapat berubah pada implementasi. Gunakan domain/tunnel yang sah dan jangan mengekspos storage atau database.

## Tujuan
Menyajikan server Rust lokal melalui HTTPS publik atau terbatas agar:
- Browser dapat memakai Geolocation API pada perangkat HP.
- Warga/petugas dapat mengakses aplikasi melalui reverse tunnel.
- Port aplikasi lokal tidak perlu dibuka langsung ke internet.

## Prasyarat
- PC Windows 11 dengan server Rust dan SQLite lokal.
- Rust toolchain dan aplikasi teruji pada jaringan lokal.
- Akun penyedia tunnel yang mendukung HTTPS.
- Nama/domain atau tunnel token yang dikelola aman.
- Firewall Windows yang membatasi port aplikasi.

## Langkah instalasi umum
1. Pastikan server dapat diakses pada `http://127.0.0.1:8080` atau host/port yang dikonfigurasi.
2. Instal tunnel client menggunakan metode resmi penyedia dan arsipkan checksum/versi.
3. Autentikasi tunnel client dengan credential yang disimpan aman, bukan dibakukan ke repository.
4. Buat route dari hostname HTTPS ke alamat loopback server lokal.
5. Konfigurasikan batas akses, rate limit, dan policy penyedia bila tersedia.
6. Jalankan tunnel sebagai service Windows sesuai kebijakan lingkungan.
7. Uji endpoint health melalui URL HTTPS.
8. Uji login dan endpoint yang perlu otorisasi tanpa data nyata.
9. Uji Geolocation pada perangkat HP; pastikan browser mengizinkan lokasi pada secure context.

## Contoh kerangka konfigurasi

```text
Public hostname : https://<nama-tunnel-valid>
Origin          : http://127.0.0.1:8080
Network policy  : hanya route aplikasi yang diperlukan
Access policy   : autentikasi/allowlist bila sesuai
```

Gunakan nama dan format penyedia aktual pada Tahap deployment. Jangan commit credential/tunnel token.

## Firewall dan server lokal
- Batasi binding server ke loopback bila tunnel berjalan pada host yang sama.
- Jangan membuka port SQLite atau storage ke publik.
- Jangan mengubah firewall untuk seluruh jaringan kecuali kebutuhan lapangan yang tervalidasi.
- Aktifkan log tunnel/server tetapi redaksi PII dan token.

## Operasi Windows
- Gunakan `scripts/start-windows.ps1` sebagai kerangka start server.
- Pertimbangkan service Windows atau Task Scheduler hanya setelah password/secret dan hak least privilege ditentukan.
- Pastikan service memiliki izin membaca `.env` dan menulis storage, tetapi tidak memiliki hak administrator yang tidak perlu.
- Jika tunnel putus, server lokal perlu tetap berjalan dan polling harus memberi status terputus.

## Verifikasi
- HTTPS valid dan redirect HTTP dilakukan aman.
- Geolocation bekerja pada HP.
- Cookie Secure/SameSite sesuai deployment.
- WebSocket dan tunnel mendukung upgrade yang diperlukan.
- Data rahasia tidak dapat diakses melalui URL statis atau directory listing.
- Backup tidak diekspos.

## Pemulihan dan troubleshooting
- Periksa status tunnel, DNS, certificate, origin, dan firewall.
- Periksa log server dengan redaksi.
- Putuskan tunnel jika ada indikasi credential bocor.
- Rotasi tunnel credential dan secret aplikasi sesuai prosedur.
- Pulihkan server dari backup SQLite yang teruji; jangan menyalin database aktif sembarang.

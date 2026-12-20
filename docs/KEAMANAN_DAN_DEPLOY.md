# Keamanan dan Deploy

## Risiko repository publik
Repository publik dapat dibaca siapa pun dan history Git tidak mudah dianggap hilang setelah push. Jangan commit secret, database, backup, unggahan, log berisi PII, kunci privat, atau sertifikat. Gunakan `.env.example` tanpa nilai rahasia. Scan secret dan file sensitif sebelum setiap push.

## `.env` dan rahasia
Salin `.env.example` ke `.env` lokal, isi secret unik, dan jangan commit `.env`. Untuk produksi, batasi izin berkas, jangan letakkan secret pada frontend atau argumen command line yang mudah terbaca, dan rotasikan secret jika diduga bocor. JWT/cookie secret harus memiliki entropi yang memadai; JWT asli tidak boleh di repository.

## HTTPS dan Geolocation
Geolocation browser umumnya memerlukan secure context (HTTPS) atau localhost. Reverse tunnel HTTPS perlu digunakan untuk perangkat HP agar izin lokasi dapat berfungsi. HTTP LAN dapat gagal atau diblokir browser. Konfigurasi tunnel harus membatasi admin endpoint, memakai autentikasi tunnel bila didukung, dan tidak mengekspos storage/database.

## Self-hosting Windows 11
1. Instal Rust toolchain dan dependensi runtime.
2. Siapkan direktori aplikasi di luar area sinkronisasi publik.
3. Buat `.env` dari `.env.example`.
4. Jalankan migrasi dan server melalui script yang direncanakan.
5. Pastikan firewall hanya membuka port yang diperlukan pada jaringan lokal.
6. Gunakan reverse tunnel HTTPS, bukan port-forwarding publik tanpa proteksi.
7. Jangan jalankan server sebagai administrator kecuali diperlukan.
8. Pantau log tanpa mencatat data sensitif berlebihan.

## SQLite backup
Gunakan backup SQLite yang sadar WAL (bukan menyalin file DB utama sembarang saat proses berjalan). Jadwalkan backup ke storage privat, verifikasi integritas dan pemulihan, enkripsi bila diperlukan, serta rotasi sesuai kebijakan. Backup harus mengikuti kontrol akses dan tidak masuk Git/tunnel publik.

## Privasi warga
Kumpulkan data minimum, batasi akses per role dan scope, tampilkan alasan akses sensitif, dan simpan audit. Normalisasi nomor telepon tetapi jangan log seluruh PII tanpa kebutuhan. Retensi file dan log harus dikonfigurasi RW dan dapat dieksekusi.

## Laporan sensitif/KDRT
Hanya role berwenang menerima detail. Pelapor mode rahasia tidak boleh melihat notifikasi mencolok. Akses dicatat pada audit, termasuk siapa dan kapan. Hindari payload realtime, URL, atau error yang membocorkan detail. Terapkan retensi lebih ketat, penghapusan terotorisasi, dan mekanisme pelaporan insiden.

## Upload
Validasi batas ukuran sebelum penyimpanan, MIME dan magic bytes, nama berkas aman, hash untuk deduplikasi, kompresi, dan retensi. Simpan di luar `web/assets/` dan jangan servis langsung tanpa kontrol. Quarantine bila inspeksi gagal.

## Hardening server
- RBAC pada setiap REST dan WebSocket.
- Validasi input dan proteksi SQLi/path traversal/XSS.
- CSRF sesuai mekanisme sesi/cookie.
- Rate limit pada login, SOS, unggahan, dan endpoint sensitif.
- Security headers, cookie Secure/HttpOnly/SameSite, secret rotation.
- Jangan mengandalkan penyembunyian frontend.

## Incident response dan responsibilitas
Catat insiden, revoke sesi/secret, tangguhkan akun bila perlu, lindungi bukti audit, dan jalankan notifikasi sesuai kewenangan. Jangan menyimpan credential pengguna dalam log.

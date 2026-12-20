# Keamanan RT/RW

Keamanan RT/RW adalah rancangan aplikasi web untuk mengelola pemantauan keamanan lingkungan, laporan/aduan warga, kontrol portal, posisi petugas, operasional pos, serta koordinasi Ketua RT dan RW. Repository ini berada pada Tahap 1: pondasi arsitektur dan dokumentasi; logika bisnis belum diimplementasikan.

## Fitur utama
- Empat peran: `warga`, `keamanan`, `rt`, dan `rw`, dengan otorisasi server-side pada REST dan WebSocket.
- Laporan biasa, SOS darurat, mode senyap/rahasia, unggahan bukti, status penanganan, serta audit tindak lanjut.
- Peta realtime MapLibre GL JS dengan proyeksi 2D/3D, tema Terang/Gelap/Satelit, portal, geofence, petugas, laporan, dan jarak bantu.
- GPS petugas dengan WebSocket dan fallback polling, berserta status heartbeat.
- Pendaftaran dan verifikasi warga, buku tamu, log kendaraan, jadwal patroli, pengumuman, audit log, analitik, backup, dan manajemen storage.

## Teknologi
- Backend: Rust, Axum, SQLx, SQLite dengan mode WAL.
- Frontend: HTML5, CSS3, JavaScript ES Modules, PWA tanpa build Node.js.
- Peta: MapLibre GL JS.
- Realtime: WebSocket berbasis broadcast serta fallback HTTP polling.

## Prasyarat
### Codespaces
- Dev container Rust.
- Akses terminal untuk `cargo`, migrasi, dan pengujian Tahap berikutnya.
- HTTPS/tunnel hanya diperlukan untuk pengujian Geolocation API pada perangkat nyata.

### PC lokal Windows 11
- Rust toolchain dan PowerShell.
- Server lokal dapat dijalankan melalui skrip yang direncanakan dan reverse tunnel HTTPS.
- Geolocation HP memerlukan HTTPS, izin lokasi browser, dan koneksi pengguna yang aman.

## Struktur dan dokumentasi
- [AI_CONTEXT.md](AI_CONTEXT.md) — konteks induk untuk pengembangan AI.
- [AGENTS.md](AGENTS.md) — aturan agent.
- [Instruksi GitHub Copilot](.github/copilot-instructions.md).
- [Struktur proyek](docs/STRUKTUR_PROYEK.md).
- [Arsitektur dan API](docs/ARSITEKTUR_DAN_API.md).
- [Desain](docs/DESIGN.md).
- [Roadmap tahap](docs/ROADMAP_TAHAP.md).
- [Keamanan dan deploy](docs/KEAMANAN_DAN_DEPLOY.md).
- [Panduan reverse tunnel](scripts/setup-tunnel-guide.md).

## Peringatan repository publik
Repository ini bersifat publik. Jangan commit `.env`, database SQLite, unggahan pengguna, log runtime, backup, kunci privat, sertifikat, token, atau data pribadi nyata. Gunakan `.env.example` sebagai template, simpan rahasia pada environment lokal atau secret manager, dan buat placeholder data saat pengembangan. Gitignore repository memblokir artefak sensitif utama, tetapi pemeriksaan sebelum commit tetap wajib.

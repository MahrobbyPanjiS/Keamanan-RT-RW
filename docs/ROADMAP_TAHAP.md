# Roadmap Tahap

## Tahap 1 — Pondasi Arsitektur dan Dokumentasi
Rincian:
- Struktur folder lengkap.
- Konfigurasi dasar repository dan dev container.
- Placeholder/header seluruh file tahap awal.
- Dokumentasi arsitektur, struktur, desain, keamanan, roadmap, dan konteks AI.

Definition of done:
- Struktur sesuai spesifikasi.
- Dokumentasi .md inti tersedia dan tidak diringkas.
- Tidak ada rahasia/database/unggahan nyata.
- Placeholder dapat dikenali dan ditujukan untuk Tahap berikutnya.

## Tahap 2 — Fondasi Backend dan Auth/RBAC
Rincian:
- Migrasi users/sessions dan konfigurasi SQLite WAL.
- Implementasi Axum, health, auth, RBAC, rate limit, security headers.
- Respons API terstandar dan logging.

Definition of done:
- Login dan sesi diuji.
- Role dinilai server-side pada endpoint.
- Migrasi berjalan berulang aman.
- Tes autentikasi/otorisasi dan baseline error.

## Tahap 3 — Warga, Laporan, Media, dan Portal
Rincian:
- Registrasi/profil, laporan, status, SOS/rahasia, unggahan, portal.
- Validasi upload/magic bytes, kompresi/deduplikasi, audit.

Definition of done:
- Siklus laporan diuji.
- Ownership dan akses rahasia diuji.
- Media tersimpan privat dan terdeduplikasi.
- Perubahan portal memiliki audit lengkap.

## Tahap 4 — Realtime, Peta, dan Operasional
Rincian:
- WebSocket/broadcast, tracking petugas, polling fallback.
- MapLibre 2D/3D/tema, marker/geofence/jarak.
- Buku tamu, kendaraan, shift, check-in, pengumuman.

Definition of done:
- Heartbeat/offline dan fallback diuji.
- Peta dan layer berfungsi pada mobile/desktop.
- Scope role pada event realtime terverifikasi.
- Modul operasional mencatat audit bila diperlukan.

## Tahap 5 — Role Dashboard, PWA, dan Administrasi
Rincian:
- Dashboard warga/petugas/RT/RW dan modul role.
- PWA manifest/service worker.
- Storage admin, analytics, CSV, backup.

Definition of done:
- Semua role dapat berpindah sesuai hak.
- PWA dapat dipasang dan offline fallback aman.
- Storage/backup/admin diuji.
- Responsivitas dan prefers-reduced-motion diuji.

## Tahap 6 — Hardening, Deploy Tunnel, dan Ujicoba Lapangan
Rincian:
- Threat modeling, penetration smoke test, dependency audit.
- HTTPS reverse tunnel Windows 11, backup berkala, observability.
- Uji geolocation dan perangkat HP, outage/fallback, latihan lapangan.

Definition of done:
- Checklist keamanan dan privacy selesai.
- Server dapat di-start dan dipulihkan dari backup.
- GPS aman pada HTTPS.
- Runbook insiden, retensi, dan penghapusan data tersedia.
- Uji penerimaan lapangan disetujui.

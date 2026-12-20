# AI Context — Keamanan RT/RW

## Identitas dan status
Proyek ini adalah aplikasi web Sistem Keamanan Lingkungan RT/RW. Repository berada pada **Tahap 1 — Pondasi Arsitektur & Dokumentasi**. Tahap 1 telah menghasilkan struktur direktori, placeholder, konfigurasi dasar, dan dokumentasi arsitektur. Belum ada implementasi logika bisnis penuh.

Tahap 2A menambahkan prototipe frontend berbasis data mock. `web/js/core/mock-adapter.js` memuat dataset fiktif dan persistensi `localStorage`; adapter dapat dicopot saat frontend dialihkan ke backend Rust. Mode ini hanya demonstrasi UI dan bukan autentikasi server.

Tahap 2B menambahkan perbaikan peta dan Map Studio frontend. Konfigurasi demo batas wilayah, portal, serta rumah/blok disimpan pada `map_config` mock adapter. `web/js/map/map-editor.js` dan `web/js/modules/map-settings.js` adalah modul prototype yang dapat diganti dengan API Rust; otorisasi nyata tetap wajib server-side.

Tahap 2C melengkapi modul mock laporan/SOS/KDRT, portal, GPS, profil, dan pendaftaran warga. Kunci/polanya mencakup `map_config`, `system_settings.showOfficersToResidents`, laporan beserta `owner_id`, `sensitive`, `updates`, dan audit log portal/status laporan. Semua operasi mock menerima konteks role pelaku sebagai simulasi RBAC dan wajib diverifikasi ulang oleh server Rust.

Perbaikan tahap 2B-FIX menetapkan konfigurasi raster Esri dengan `maxzoom`, `renderWorldCopies: false`, `maxZoom: 22`, dan counter permintaan style untuk mencegah race. Error tile diagregasi menjadi satu pill status, bukan toast per tile. Map Studio RT/RW tersedia sebagai toolbar/drawer inline di atas peta; sinkronisasi lintas tab prototype menggunakan `BroadcastChannel('keamanan_rtrw_realtime')` dengan fallback event `storage`.

Revisi desain operasional menggunakan palet utilitas lapangan dengan satu aksen slate-teal. Peta memakai Esri World Street/Dark Gray/Imagery, overzoom source, label satelit, grid blueprint, ResizeObserver, lerp marker, status koordinat kursor, dan deteksi geofence ray-casting. Sinkronisasi lintas tab tetap memakai channel realtime mock.

Tahap 3A membangun pondasi backend Rust Axum + SQLx SQLite WAL, migrasi users/sessions, portal/lokasi, laporan/media, operasional/audit, konfigurasi fail-fast, sesi cookie aman, RBAC helper, serta static server terbatas pada `web/`. Integrasi frontend mock ke API dijadwalkan pada Tahap 3C setelah API Tahap 3B tersedia.

Tahap 2C mock kini mencakup laporan dengan owner/sensitive/assigned_roles/updates, aksi laporan dan audit status, portal dengan perubahan status/audit, pendaftaran warga dan event `RESIDENT_UPDATED`, serta lokasi petugas dengan mode/status GPS. Event BroadcastChannel yang digunakan mencakup `MAP_GEOFENCE_UPDATED`, `MAP_PORTALS_UPDATED`, `MAP_HOUSES_UPDATED`, `PORTAL_STATUS_CHANGED`, `OFFICER_LOCATION_UPDATED`, `REPORT_CREATED`, dan `RESIDENT_UPDATED`.

Tahap 2D menambahkan state operasional mock buku tamu, jadwal/check-in patroli, dan pengumuman, beserta event `GUESTBOOK_UPDATED`, `PATROL_UPDATED`, dan `ANNOUNCEMENT_POSTED`. PWA menggunakan cache `keamanan-rtrw-shell-v1`, manifest SVG, dan service worker yang tidak menangani request API, WS, tile eksternal, maupun media privat.

Lingkungan pengembangan utama adalah GitHub Codespaces dengan dev container Rust. Lingkungan produksi rencana adalah PC Windows 11 lokal, server Rust self-hosted, dan reverse tunnel HTTPS. Aplikasi ditujukan untuk penggunaan warga dan petugas pada perangkat mobile serta petugas/administrasi pada desktop.

## Pilihan crate dan kemasan Rust
Pilihan paling sederhana adalah **single crate Rust** dengan root `Cargo.toml` dan binary di `backend/src/main.rs`. Struktur `backend/` dipertahankan sebagai sumber kode modular. Pendekatan ini menghindari overhead workspace dan cukup untuk tahap awal. `docs/STRUKTUR_PROYEK.md` menjelaskan pilihan tersebut. Perpindahan ke workspace dapat dipertimbangkan hanya bila crate terpisah benar-benar dibutuhkan.

Crate rencana: `axum`, `tokio`, `sqlx`, `serde`, `tower-http`, `argon2`, `jsonwebtoken`, `uuid`, `chrono`, `image`, `sha2`, `dotenvy`, dan `tracing`. Versi crate tidak dikunci pada Tahap 1 agar tidak berisiko usang.

## Fitur dan hak peran
| Fitur | warga | keamanan | rt | rw |
|---|---:|---:|---:|---:|
| Laporan biasa milik sendiri | Buat, lihat sendiri | Antrean & tangani sesuai kewenangan | Monitor lingkup RT & tindak lanjuti | Monitor lintas RT |
| Laporan sensitif/KDRT | Buat mode rahasia sesuai kebijakan | Sesuai penugasan terbatas | Sesuai kewenangan RT dengan audit | Akses khusus tingkat lanjut dengan audit |
| SOS darurat | Ya | Terima/tangani sesuai penugasan | Monitor/tindak lanjuti | Monitor lintas RT |
| Buka/tutup portal | Tidak | Ya, tercatat audit | Override darurat | Ya sesuai konfigurasi dan audit |
| GPS HP petugas | Tidak mengirim | Mulai/hentikan | Tidak mengirim | Tidak mengirim |
| Lihat posisi live petugas | Default tidak; hanya jika RW mengaktifkan | Penuh | Penuh lingkup yang diizinkan | Penuh lintas RT |
| Lihat status portal | Ya | Ya | Ya | Ya |
| Daftar mandiri | Ya | Tidak sebagai warga mandiri | Tidak | Tidak |
| Daftarkan warga lain | Tidak | Membantu pendaftaran | Ya | Ya lintas RT |
| Verifikasi warga | Tidak | Tidak | Ya dalam RT | Ya lintas RT |
| Buku tamu/log kendaraan | Tidak | Ya | Pantau sesuai kewenangan | Pantau lintas RT |
| Jadwal patroli/check-in | Lihat yang relevan | Kelola check-in sendiri dan jadwal yang ditugaskan | Kelola RT | Kelola lintas RT |
| Broadcast pengumuman | Terima | Terima | Kelola lingkup RT | Kelola lintas RT |
| Manajemen storage | Tidak | Tidak | Tidak | Ya |
| Audit log | Tidak | Sesuai akses operasional terbatas | Lihat lingkup RT | Lihat lintas RT |
| Pengaturan sistem | Tidak | Tidak | Terbatas pengumuman/operasional sesuai kebijakan | Ya |

## Arsitektur teknis
Backend rencana menggunakan Axum, SQLx SQLite dalam mode WAL, dan broadcast channel untuk WebSocket. Server juga menyediakan REST `/api/v1`. Frontend adalah Vanilla HTML5/CSS3/JavaScript ES Modules dan PWA. Peta menggunakan MapLibre GL JS dengan mode 2D/3D dan tema Terang/Gelap/Satelit.

## Skema konseptual
Tabel rencana:
- `users`: identitas, kredensial ter-hash, peran, RT/RW, profil, status verifikasi, status akun.
- `sessions/refresh_tokens`: sesi login dan rotasi refresh token.
- `portals`: titik portal, koordinat, status, dan geofence/konfigurasi.
- `portal_logs`: status lama/baru, petugas/pengguna, timestamp, catatan.
- `officer_locations`: lokasi petugas dengan timestamp dan status heartbeat.
- `reports`: laporan, kategori, lokasi, tingkat urgensi, rahasia/sos, pelapor, status.
- `report_updates`: penugasan, catatan, foto, status dan riwayat tindak lanjut.
- `media_files`: metadata unggahan, hash, deduplikasi, ukuran, MIME, retensi.
- `guestbook_logs`: tamu, kendaraan, waktu masuk/keluar, portal dan petugas.
- `patrol_shifts`: jadwal dan penugasan ronda/shift.
- `patrol_checkins`: check-in titik patroli, waktu, koordinat opsional.
- `announcements`: pengumuman, urgensi, cakupan, masa berlaku.
- `system_settings`: visibilitas petugas, retensi, batas unggahan, konfigurasi lain.
- `audit_logs`: catatan append-only aksi sensitif dan perubahan konfigurasi.

## Kontrak REST
Endpoint berada di bawah `/api/v1/...`. Respons sukses dan gagal perlu konsisten:

```json
{"success":true,"data":{},"error":null,"meta":{}}
```

```json
{"success":false,"data":null,"error":{"code":"...","message":"..." ,"details":null},"meta":{}}
```

Setiap request harus memiliki otorisasi server-side sesuai role. Modul rencana mencakup auth, users, reports, portals, map/tracking, guestbook, patrol, announcements, storage admin, dan audit logs.

## Event WebSocket
Endpoint rencana `/ws`, dengan autentikasi dan otorisasi koneksi. Event konseptual:
- `tracking.location`: pembaruan lokasi petugas.
- `tracking.status`: online/offline/patrol/heartbeat.
- `portal.status`: perubahan status portal.
- `report.created`, `report.assigned`, `report.updated`, `report.closed`: siklus laporan.
- `announcement.broadcast`: pengumuman baru atau darurat.
- `system.notification`: notifikasi UI terpersonalisasi.
- `ws.pong`: respon heartbeat.

Event sensitif hanya dikirim ke role dan scope yang berwenang; laporan rahasia tidak boleh bocor melalui payload atau notifikasi mencolok.

## Standar keamanan
- Password menggunakan Argon2.
- Sesi/cookie atau JWT: cookie HttpOnly, Secure dan SameSite bila ditentukan, atau JWT dengan pengelolaan aman. Tidak boleh menyimpan rahasia di frontend.
- Validasi server untuk setiap field, izin, MIME/magic bytes, ukuran, dan ownership.
- Unggahan disimpan di luar aset statis publik, dikompresi dan didedup berdasarkan SHA-256.
- Proteksi dari XSS, SQL injection, path traversal, CSRF sesuai konteks, dan request berlebihan.
- HTTPS wajib untuk Geolocation API; HTTP LAN dapat dibatasi atau dianggap tidak aman.
- Laporan KDRT/sensitif dibatasi per role, audit akses, dan penyimpanan data minimal.
- Audit log append-only; data tidak boleh dapat diubah oleh endpoint biasa.

## Konvensi kerja AI berikutnya
- Selalu baca `AI_CONTEXT.md`, `docs/STRUKTUR_PROYEK.md`, dan `docs/DESIGN.md` sebelum mengubah repository.
- Jangan memotong file kode atau dokumentasi; pertahankan isi relevan secara utuh.
- Implementasi Tahap berikutnya harus mematuhi otorisasi server-side dan tidak bergantung pada penyembunyian UI.
- Setiap perubahan struktur, endpoint, event, tabel, atau konfigurasi wajib diperbarui pada dokumentasi terkait.
- Jangan menaruh rahasia atau data pribadi nyata. Verifikasi git diff, gitignore, dan kandidat file rahasia sebelum commit.

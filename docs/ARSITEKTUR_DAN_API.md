# Arsitektur dan API

## Diagram alur teks

```text
Browser HP/PC
  | HTTPS
  v
Reverse Tunnel HTTPS ----> Server Rust (Axum)
                               |             |
                               v             v
                             SQLite        Storage privat
                          (WAL mode)    uploads/backups/logs
                               |
                               v
                         Migrasi & backup
```

Frontend statis disajikan dari `web/`; unggahan dan data runtime tidak disajikan sebagai aset publik. Keamanan endpoint dijalankan server-side.

## Alur GPS petugas
1. Petugas membuka dashboard dan memberi izin lokasi.
2. Klien meminta HTTPS dan memulai WebSocket `/ws` bila tersedia.
3. Klien mengirim lokasi berkala beserta timestamp dan status tracking.
4. Server memvalidasi role petugas, membubuhkan timestamp server bila perlu, menyimpan lokasi terkini, dan broadcast kepada role berwenang.
5. Heartbeat memperbarui online/offline; lokasi lama ditandai stale/offline.
6. Jika WebSocket gagal atau terputus, polling HTTP digunakan dengan backoff. Indikator UI menampilkan `LIVE`, `POLLING`, atau `TERPUTUS`.
7. Klien tidak boleh mengirim lokasi saat tracking dihentikan; browser harus menghentikan watcher.
8. Koneksi wajib diberi peringatan HTTPS; Geolocation API tidak dapat diandalkan pada HTTP publik/tunnel non-HTTPS.

## Alur laporan

### Laporan biasa
Warga membuat laporan, memilih kategori dan lokasi, mengunggah bukti bila perlu, lalu menerima identitas/status. Laporan milik warga dapat dilihat sendiri. Pelayanan:
`MENUNGGU -> DITANGANI -> SELESAI` atau `TIDAK_VALID/DIBATALKAN`.

### SOS darurat
SOS memaksakan prioritas tinggi dan notifikasi darurat sesuai cakupan. Server memvalidasi, mencatat audit, mengirim event kepada petugas/RT/RW yang ditetapkan, dan tidak bergantung pada pengabaian notifikasi frontend.

### Mode senyap/KDRT
Mode rahasia membatasi payload dan notifikasi. Pelapor tidak menerima tampilan mencolok. Server hanya mengirim ke role/cakupan berwenang, mencatat akses, dan menerapkan retensi serta privacy controls. KDRT harus diperlakukan sebagai data khusus.

## Login dan perpindahan role
Pengguna masuk melalui satu halaman login. Server memvalidasi kredensial dan mengembalikan identitas/peran; cookie atau token aman digunakan sesuai implementasi. Frontend diarahkan ke halaman role yang sesuai, tetapi route dan API tetap memverifikasi role. Akses lintas role tidak diterima meskipun halaman frontend dapat dimuat. Registrasi mandiri dapat menuju status menunggu verifikasi; akun didaftarkan petugas/RT/RW mengikuti kebijakan verifikasi.

## Kontrak respons REST
Semua endpoint menggunakan envelope:

```json
{"success":true,"data":{},"error":null,"meta":{}}
{"success":false,"data":null,"error":{"code":"...","message":"...","details":null},"meta":{}}
```

Gunakan pagination pada daftar dengan `meta`, hindari detail sensitif pada error publik, dan jangan percaya identitas/peran dari klien.

## Rencana endpoint API
Peran ditulis sebagai role yang diizinkan; pemeriksaan scope RT/RW tetap diterapkan server-side.

| Modul | Endpoint rencana | Metode | Peran |
|---|---|---|---|
| Health | `/api/v1/health` | GET | Publik terbatas |
| Auth | `/api/v1/auth/login` | POST | Publik |
| Auth | `/api/v1/auth/logout` | POST | Terautentikasi |
| Auth | `/api/v1/auth/session` | GET | Terautentikasi |
| Auth | `/api/v1/auth/refresh` | POST | Sesi valid |
| Users | `/api/v1/users/me` | GET/PATCH | Semua role |
| Users | `/api/v1/users/register` | POST | Publik mandiri, atau petugas/RT/RW sesuai jalur |
| Users | `/api/v1/users` | GET/POST | keamanan, rt, rw sesuai scope |
| Users | `/api/v1/users/{id}/verify` | POST | rt/rw |
| Users | `/api/v1/users/{id}` | PATCH/DELETE | rt/rw; scope RT berlaku |
| Reports | `/api/v1/reports` | POST/GET | warga: milik sendiri; role lain sesuai kewenangan |
| Reports | `/api/v1/reports/{id}` | GET/PATCH | Ownership/cakupan/sensitive authorization |
| Reports | `/api/v1/reports/{id}/assign` | POST | keamanan/rt/rw |
| Reports | `/api/v1/reports/{id}/status` | PATCH | keamanan/rt/rw |
| Reports | `/api/v1/reports/{id}/media` | POST | Pelapor berwenang dan role penanganan |
| Portals | `/api/v1/portals` | GET | Terautentikasi |
| Portals | `/api/v1/portals/{id}/status` | PATCH | keamanan/rt/rw; RT khusus darurat |
| Map | `/api/v1/map/layers` | GET | Terautentikasi |
| Tracking | `/api/v1/tracking/officers` | GET | keamanan/rt/rw; warga hanya bila RW mengaktifkan |
| Tracking | `/api/v1/tracking/me` | POST/DELETE | keamanan |
| Tracking | `/api/v1/tracking/poll` | GET | Klien role berwenang |
| Guestbook | `/api/v1/guestbook` | POST/GET | keamanan/rt/rw |
| Patrol | `/api/v1/patrol/shifts` | GET/POST/PATCH | rt/rw/penugasan keamanan |
| Patrol | `/api/v1/patrol/checkins` | POST/GET | keamanan/rt/rw |
| Announcements | `/api/v1/announcements` | GET/POST/PATCH | Semua baca; RT/RW buat sesuai scope |
| Storage | `/api/v1/admin/storage` | GET | rw |
| Storage | `/api/v1/admin/storage/cleanup` | POST | rw |
| Audit | `/api/v1/audit-logs` | GET | rt/rw sesuai scope |
| Backup | `/api/v1/admin/backups` | POST/GET | rw |

## Event WebSocket `/ws`
- `tracking.location`
- `tracking.status`
- `portal.status`
- `report.created`
- `report.assigned`
- `report.updated`
- `report.closed`
- `announcement.broadcast`
- `system.notification`
- `ws.pong`

Setiap event harus mencantumkan tipe dan payload minimal. Event sensitif memakai allowlist role/cakupan. Klien tidak boleh memercayai event untuk otorisasi lokal.

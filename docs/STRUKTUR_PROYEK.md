# Struktur Proyek

## Pilihan kemasan Rust
Repository menggunakan **single crate** dengan root `Cargo.toml` dan `[[bin]]` menunjuk ke `backend/src/main.rs`. Sumber Rust tetap terpisah dalam `backend/` agar struktur domain jelas. Pendekatan ini paling sederhana untuk dikelola pada Tahap awal. Workspace dengan beberapa crate hanya dipertimbangkan bila ada kebutuhan runtime yang benar-benar terpisah.

## Pohon lengkap

```text
Keamanan-RT-RW/
├── .devcontainer/devcontainer.json
├── .github/copilot-instructions.md
├── .env.example
├── .gitattributes
├── .gitignore
├── AGENTS.md
├── AI_CONTEXT.md
├── Cargo.toml
├── README.md
├── backend/
│   ├── migrations/
│   ├── src/
│   │   ├── db/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
├── web/
│   ├── assets/icons/
│   ├── assets/audio/
│   ├── css/
│   ├── js/core/
│   ├── js/map/
│   ├── js/modules/
│   └── js/roles/
├── storage/
│   ├── data/
│   ├── uploads/reports/
│   ├── uploads/avatars/
│   ├── backups/
│   └── logs/
├── scripts/
└── docs/
```

## Berkas dan direktori root
| Path | Fungsi | Aturan/data | Keterkaitan |
|---|---|---|---|
| `.devcontainer/devcontainer.json` | Konfigurasi pengembangan Codespaces Rust. | Image, port, ekstensi, perintah awal. Tidak boleh berisi secret. | Semua pengembang. |
| `.github/copilot-instructions.md` | Instruksi repository untuk GitHub Copilot. | Wajib membaca konteks induk dan mematuhi keamanan. | Semua agent AI. |
| `.env.example` | Template konfigurasi. | Nama variabel dan nilai aman/non-rahasia saja. | Runtime/config. |
| `.gitattributes` | Normalisasi line ending. | LF umum, CRLF untuk PowerShell. | Git. |
| `.gitignore` | Pencegahan artefak sensitif. | `.env`, DB, SQLite, unggahan, backup, log, target, kunci/sertifikat. | Git. |
| `AGENTS.md` | Instruksi agent lain. | Membaca konteks, larangan pemotongan dan rahasia. | Semua agent AI. |
| `AI_CONTEXT.md` | Konteks induk proyek. | Identitas, RBAC, arsitektur, schema, API, event, keamanan. | Semua pengembangan. |
| `Cargo.toml` | Manifest single crate. | Binary dan dependency rencana. | Backend Rust. |
| `README.md` | Gambaran proyek dan navigasi. | Fitur, prasyarat, keamanan. | Pengguna dan kontributor. |

## Backend
| Path | Fungsi | Data/aturan | Keterkaitan |
|---|---|---|---|
| `backend/migrations/*.sql` | Migrasi database berurutan. | DDL users/portal/laporan/operasional. | SQLx dan SQLite. |
| `backend/src/main.rs` | Titik masuk binary. | Perakitan server dan lifecycle. | Semua route/state. |
| `backend/src/config.rs` | Konfigurasi aplikasi. | Environment dan validasi. | State/main. |
| `backend/src/error.rs` | Kesalahan terstandar. | Mapping status dan payload. | Routes/middleware. |
| `backend/src/state.rs` | State bersama. | Pool, channel, storage, konfigurasi. | Services/routes. |
| `backend/src/db/*` | Database. | Pool SQLite WAL, seed, migrasi. | Semua repository/service. |
| `backend/src/middleware/*` | Middleware lintas request. | Auth, RBAC, rate limit, security headers. | Semua endpoint. |
| `backend/src/models/*` | Struktur domain/persistensi. | Entitas dan DTO sesuai modul. | Routes/services/db. |
| `backend/src/routes/*` | Endpoint REST/health/WS. | Validasi, otorisasi, payload. | Middleware/services. |
| `backend/src/services/*` | Logika domain. | Siklus laporan, portal, tracking, media, backup, notifikasi. | Routes/db/storage. |
| `backend/src/utils/*` | Utilitas lintas domain. | Telepon, validasi, waktu. | Services/routes/models. |

## Frontend
| Path | Fungsi | Data/aturan | Keterkaitan |
|---|---|---|---|
| `web/*.html` | Entry/halaman per role. | Struktur UI statis. | CSS dan JS role. |
| `web/manifest.json`, `sw.js` | Metadata dan service worker PWA. | Cache/offline rencana. Tidak menyimpan rahasia. | Semua halaman. |
| `web/js/modules/guestbook.js`, `patrol-schedule.js`, `announcements.js` | Modul operasional pos dan informasi. | Buku tamu, jadwal/check-in patroli, pengumuman. | Dashboard role dan mock adapter. |
| `web/assets/icons/*`, `web/assets/audio/*` | Aset statis publik. | Ikon PWA dan audio notifikasi. Tidak digunakan untuk unggahan pengguna. | Manifest/UI. |
| `web/css/*` | Gaya global dan per role. | Token, layout, komponen, tema, responsivitas. | HTML dan JS. |
| `web/js/core/*` | Infrastruktur frontend. | API, auth, WS, notif, tema, helper. | Semua module/role. |
| `web/js/core/mock-adapter.js` | Sumber data dan persistensi demo frontend. | Dataset fiktif Tahap 2A dan `localStorage`; menyediakan `resetDemoData()`. | API core dan halaman prototype. |
| `web/js/map/*` | Peta dan GPS. | MapLibre, marker, geofence, routing, tracker. | Role dan API. |
| `web/js/map/map-editor.js` | Editor konfigurasi peta demo. | Mengelola batas wilayah, portal, dan rumah/footprint serta ekspor/impor JSON di `localStorage`. | Map Studio, MapLibre, mock adapter. |
| `web/js/modules/map-settings.js` | Panel Map Studio. | Tiga tab pengaturan peta dan kontrol interaktif untuk RW/RT. | `map-editor.js` dan dashboard role. |
| `web/js/modules/report-form.js`, `report-list.js` | Modul laporan/SOS/KDRT dan antrean tindak lanjut. | Data laporan mock, lampiran browser, timeline, status, audit. | Mock adapter/API core dan dashboard role. |
| `web/js/modules/portal-control.js`, `profile-form.js`, `register-resident.js` | Kontrol portal serta profil/pendaftaran warga. | Status portal, audit, profil, normalisasi HP, verifikasi. | Mock adapter dan dashboard role. |
| `web/js/map/map-engine.js` | Engine peta MapLibre. | `maxzoom`, `maxZoom`, counter style, ResizeObserver, pill status tile. | Styles dan callback custom. |
| `web/js/map/map-markers.js` | Marker dan animasi petugas. | Lerping marker, badge kapsul, trail patroli. | Map engine dan dashboard. |
| `web/js/map/map-geofence.js` | Geofence peta. | Polygon, ray-casting `isPointInPolygon`, indikator keluar wilayah. | Map editor dan tracking petugas. |
| `web/js/modules/*` | Modul fitur reusable. | Form dan operasional. | Dashboard role. |
| `web/js/roles/*` | Komposisi halaman per role. | Navigasi dan modul role. | HTML role. |

## Runtime dan dokumentasi
| Path | Fungsi | Data/aturan | Keterkaitan |
|---|---|---|---|
| `storage/data/` | Database/runtime lokal. | DB dan artefak SQLite, diabaikan Git. | Backend. |
| `storage/uploads/` | Unggahan dinamis privat. | Bukti/avatar, tidak dipublikasikan sebagai aset statis. | Media service/static route terkontrol. |
| `storage/backups/` | Cadangan database. | Privat dan diabaikan Git. | Backup service/script. |
| `storage/logs/` | Log runtime. | Privat dan diabaikan Git. | Tracing/server. |
| `scripts/*` | Otomasi pengembangan/deploy/backup. | Tidak boleh berisi secret. | Rust, Windows, tunnel. |
| `docs/*` | Dokumentasi arsitektur dan operasional. | Isi utuh dan sinkron. | Kontributor. |

## Pemisahan aset statis dan unggahan privat
`web/assets/` adalah aset statis publik yang dibundel/disajikan dari aplikasi. `storage/uploads/` adalah konten dinamis privat milik pengguna dan tidak boleh disajikan langsung sebagai folder statis. Layanan backend harus memvalidasi autentikasi, RBAC, ownership, serta kontrol akses saat mengirim file. Ikon dan audio PWA dapat publik; bukti, avatar privat, dan file sensitif tidak.

## Aturan penamaan dan penempatan
- Gunakan `snake_case` untuk crate/module/file Rust dan `kebab-case` pada nama route/path publik bila sesuai HTTP.
- Gunakan nama file frontend sesuai tanggung jawab; module ES dipisahkan per role atau domain.
- Tambahkan migration baru secara berurutan dan jangan mengubah migration lama yang sudah diterapkan tanpa strategi.
- File baru backend diletakkan pada `models`, `routes`, `services`, `middleware`, `db`, atau `utils` sesuai tanggung jawab tunggal.
- Update `AI_CONTEXT.md` dan dokumen terkait bila struktur, tabel, endpoint, event, atau konfigurasi berubah.
- Placeholder memakai header formal pada `.rs`, `.sql`, `.js`, `.css`, `.html`, `.ps1`, dan `.sh` sampai diimplementasikan.

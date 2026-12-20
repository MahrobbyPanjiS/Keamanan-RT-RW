# Instruksi GitHub Copilot

Sebelum menulis atau mengubah kode, baca:
1. `AI_CONTEXT.md`
2. `docs/STRUKTUR_PROYEK.md`
3. `docs/DESIGN.md`

Ikuti arsitektur dan status tahap repository ini. Jangan mengimplementasikan logika lintas tahap tanpa permintaan. Jangan memotong file yang dibuat, jangan membocorkan atau menaruh rahasia, dan jangan menganggap kontrol frontend sebagai otorisasi. Setiap endpoint REST dan koneksi WebSocket wajib mempertimbangkan autentikasi serta RBAC sisi server. Setiap perubahan struktur harus diselaraskan pada dokumentasi.

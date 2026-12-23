# Specly

Aplikasi untuk menyusun **PRD (Product Requirements Document)** dengan bantuan AI, dirancang untuk pengguna non-IT. Kamu menceritakan idemu, menjawab beberapa pertanyaan singkat, lalu Specly menyusun dokumennya. Hasilnya file Markdown siap diberikan ke AI coding agent mana pun (Claude Code, Cursor, Copilot, dan lainnya).

- **Pribadi:** tanpa akun dan tanpa login. Semua data tersimpan di komputermu sendiri (SQLite).
- **BYOK:** pakai API key AI milikmu sendiri. Endpoint apa pun yang kompatibel dengan API OpenAI bisa dipakai (OpenAI, OpenRouter, Groq, Ollama, vLLM, dan lainnya).
- **Open source:** lisensi [MIT](LICENSE).

## Install

### Dengan npx (paling mudah)

1. Pasang [Node.js](https://nodejs.org/en/download) versi LTS (22 atau lebih baru).
2. Buka terminal. Di Windows, pakai **Command Prompt**.
3. Salin perintah ini, tempel di terminal, lalu tekan Enter:

   ```sh
   npx https://github.com/a22riz/Specly/releases/download/0.1.0/specly-app.tgz
   ```

4. Kalau muncul `Ok to proceed? (y)`, ketik `y` lalu Enter. Browser terbuka otomatis.

Biarkan terminal tetap terbuka selama memakai Specly. Untuk berhenti, tekan `Ctrl` + `C`. Untuk membukanya lagi, jalankan perintah yang sama. Proyekmu tetap tersimpan.

**Belum pernah memakai terminal?** Ikuti [panduan langkah demi langkah](docs/panduan-npx.md), dari memasang Node.js sampai menghubungkan AI, backup, dan mengatasi masalah.

### Dari source code

Butuh Node.js 22 atau lebih baru.

```sh
npm install
npm run dev            # buka http://localhost:3000
```

Atau jalankan sebagai aplikasi desktop dari source, atau buat installer sendiri:

```sh
npm run desktop        # build lalu buka aplikasi desktop
npm run desktop:dist   # buat installer untuk OS ini di desktop/dist/
```

### Self-host dengan Docker

Untuk menjalankan Specly di server:

```sh
cp .env.example .env   # isi SPECLY_PASSWORD kalau server bisa dibuka orang lain
docker compose up -d --build
```

App terikat ke `127.0.0.1:3000`. Untuk akses dari internet, pasang HTTPS di depannya (misalnya Cloudflare Tunnel) dan **wajib isi `SPECLY_PASSWORD`**. Langkah lengkap ada di [docs/deployment.md](docs/deployment.md).

## Cara pakai

1. **Atur AI:** tombol *AI Settings*, isi Base URL, API key, dan nama model. API key tersimpan terenkripsi (AES-256-GCM), hanya dipakai di server untuk memanggil AI, dan tidak pernah dikirim balik ke browser.
2. **Buat proyek:** beri nama produk atau aplikasimu.
3. **Ceritakan idemu:** tulis deskripsi singkat, lalu jawab beberapa pertanyaan singkat (tiap pertanyaan punya saran bawaan). AI lalu menyusun rencananya: kategori, beberapa keputusan penting, dan asumsi. Diskusi tersimpan, satu percakapan per proyek.
4. **Review dan edit:** panel *Keputusan yang dipakai* menampilkan pilihan yang membentuk produk; kamu bisa mengubahnya langsung atau minta AI menulis ulang. Setiap bagian PRD bisa di-edit langsung atau disempurnakan dengan instruksi singkat. Setelah PRD jadi, tekan **AI Review** di atas halaman: panel samping menampilkan bagian yang dirapikan otomatis, catatan saran, dan usulan keputusan baru (ditandai *Usulan AI* di panel Keputusan) yang masih perlu kamu konfirmasi. Setiap perbaikan bisa dibatalkan.
5. **Download:** `PRD.md` saja, `AGENTS.md` saja, atau semuanya sebagai ZIP.
6. **Beri ke AI coding agent:** ZIP berisi `PRD.md` (dokumennya), `AGENTS.md` (aturan kerja yang dibaca otomatis oleh agent), dan `CARA_PAKAI.md` (panduan bahasa Indonesia untukmu). Dokumen berbahasa Inggris karena paling baik dipahami semua coding agent.

## Isi PRD (12 bagian)

| Section | Untuk apa |
|---|---|
| Ringkasan Masalah | Masalah, siapa penggunanya, kenapa penting sekarang |
| Tujuan & Non-Tujuan | Sasaran produk, dan apa yang sengaja tidak dikerjakan |
| Cerita Pengguna | Skenario "sebagai [peran], saya ingin [tujuan]", diberi prioritas P1/P2/P3 |
| Skenario Penerimaan | Skenario uji per fitur: kondisi awal, aksi, hasil yang diharapkan |
| Kebutuhan Fungsional | Kemampuan wajib, bernomor (FR-1, FR-2, …) |
| Entitas Utama | Hal penting yang harus diingat aplikasi dan atributnya |
| Kasus Khusus | Situasi tak biasa: data kosong, gagal, batas maksimal |
| Kebutuhan Non-Fungsional | Performa, keamanan, aksesibilitas, platform |
| Batasan & Asumsi | Batas keras (stack, deploy, perangkat) dan asumsi |
| Glosarium | Istilah khusus yang dipakai di dokumen ini beserta artinya |
| Kriteria Keberhasilan | Ukuran keberhasilan yang terukur |
| Definisi Selesai & Urutan Build | Checklist verifiable + urutan pengerjaan yang disarankan |

Semua bagian tersusun otomatis dari deskripsimu; hal yang belum pasti diisi default kategori atau ditandai `[ASSUMPTION: …]` untuk kamu cek.

## Konfigurasi

Semua opsional. Lihat [.env.example](.env.example).

| Variabel | Fungsi |
|---|---|
| `SPECLY_PASSWORD` | Password untuk membuka Specly. Kosongkan untuk pemakaian pribadi; isi kalau di-hosting. |
| `SPECLY_SECRET` | Kunci enkripsi. Kalau kosong, `secret.key` dibuat otomatis di sebelah database. |
| `PRD_DB_PATH` | Lokasi database. Default: [folder data](docs/panduan-npx.md#data-kamu) untuk npx, `data/prd.sqlite` dari source code. |
| `PORT` | Port server dari source code (default `3000`). Untuk npx, pakai `--port`. |

## Troubleshooting

| Masalah | Solusi |
|---|---|
| "AI belum diatur" | Isi Base URL, API key, dan model di *AI Settings* |
| Lupa `SPECLY_PASSWORD` | Lihat atau ganti nilainya di `.env` server, lalu restart |
| API key tiba-tiba kosong | `SPECLY_SECRET` atau file `secret.key` berubah; isi ulang API key |
| Port terpakai | npx: tambahkan `--port 4000` di belakang perintahnya. Source code: `PORT=3001 npm run dev` |
| Isi PRD meleset atau kurang | Edit langsung bagiannya, atau pakai kolom perbaikan untuk minta AI menulis ulang satu bagian. Untuk menulis ulang semuanya, klik *Buat ulang* |
| Backup atau pindah komputer | Copy seluruh [folder data](docs/panduan-npx.md#data-kamu) |

## Kontribusi

Issue dan pull request diterima. Sebelum mengirim perubahan, jalankan:

```sh
npx tsc --noEmit
npm run lint
npm test
```

Panduan teknis ada di [docs/development.md](docs/development.md), dan aturan untuk AI coding agent di [AGENTS.md](AGENTS.md).

## Dokumentasi

| Dokumen | Isi |
|---|---|
| [docs/panduan-npx.md](docs/panduan-npx.md) | Panduan pemakaian untuk pemula: pasang, jalankan, backup, atasi masalah |
| [docs/index.md](docs/index.md) | Daftar isi dokumentasi |
| [docs/architecture.md](docs/architecture.md) | Cara kerja: stack, alur, peta modul, model data, konvensi |
| [docs/development.md](docs/development.md) | Setup, skrip, test, dan cara mengembangkan |
| [docs/deployment.md](docs/deployment.md) | Docker, Cloudflare Tunnel, env, backup, update |
| [design-system/specly/MASTER.md](design-system/specly/MASTER.md) | Acuan desain UI |
| [AGENTS.md](AGENTS.md) | Aturan untuk AI coding agent yang mengembangkan repo ini |

## Lisensi

[MIT](LICENSE)

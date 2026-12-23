<p align="center"><img src="app/icon.svg" width="72" alt="Logo Specly"></p>

<h1 align="center">Specly</h1>

<p align="center"><b>Ceritakan idemu. Dapatkan PRD yang siap diberikan ke AI coding agent.</b></p>

<p align="center">Open source, berjalan di komputermu, pakai API key AI milikmu sendiri.</p>

<p align="center"><a href="#coba-sekarang">Coba sekarang</a> · <a href="docs/panduan-npx.md">Panduan pemula</a> · <a href="#isi-prd-12-bagian">Isi PRD</a> · <a href="#kontribusi">Kontribusi</a></p>

![Specly mengajukan satu pertanyaan dengan beberapa pilihan jawaban, salah satunya ditandai Rekomendasi](docs/images/tanya.png)

AI coding agent seperti Claude Code, Cursor, dan Copilot menebak hal yang tidak kamu jelaskan. Specly menanyakannya lebih dulu dalam bahasa Indonesia, lalu menyusun jawabanmu menjadi PRD (Product Requirements Document) 12 bagian. Kamu tidak perlu latar belakang IT.

## Coba sekarang

1. Pasang [Node.js](https://nodejs.org/en/download) versi LTS (22 atau lebih baru).
2. Buka terminal. Di Windows, pakai **Command Prompt**.
3. Salin perintah ini, tempel di terminal, lalu tekan Enter:

   ```sh
   npx https://github.com/a22riz/Specly/releases/download/0.1.0/specly-app.tgz
   ```

4. Kalau muncul `Ok to proceed? (y)`, ketik `y` lalu Enter. Browser terbuka otomatis.
5. Di Specly, klik **AI Settings**, lalu isi Base URL, API key, dan nama model dari penyedia AI-mu.

Biarkan terminal tetap terbuka selama memakai Specly. Untuk berhenti, tekan `Ctrl` + `C`. Untuk membukanya lagi, jalankan perintah yang sama. Proyekmu tetap tersimpan.

**Belum pernah memakai terminal?** Ikuti [panduan langkah demi langkah](docs/panduan-npx.md), dari memasang Node.js sampai menghubungkan AI, backup, dan mengatasi masalah.

## Cara kerjanya

1. **Ceritakan idemu.** Satu kalimat sudah cukup untuk mulai.
2. **Jawab beberapa pertanyaan.** Paling banyak 8, masing-masing dengan jawaban yang disarankan.
3. **Cek keputusannya.** Panel *Keputusan yang dipakai* menampilkan pilihan yang membentuk produkmu. Ubah yang tidak cocok, lalu buat ulang PRD-nya.
4. **Rapikan isinya.** Edit bagian mana pun, atau minta AI mengubahnya. **AI Review** memeriksa seluruh PRD, merapikan yang perlu, dan mengusulkan keputusan yang masih harus kamu konfirmasi. Setiap perbaikannya bisa dibatalkan.
5. **Download dan serahkan ke agent.** ZIP berisi `PRD.md` (dokumennya), `AGENTS.md` (aturan kerja untuk agent), dan `CARA_PAKAI.md` (panduan bahasa Indonesia untukmu).

![Bagian Kebutuhan Fungsional sedang diedit, dengan kolom untuk meminta perubahan lewat AI](docs/images/edit.png)

<sub>Tangkapan layar memakai proyek dan isi contoh.</sub>

## Kenapa Specly

- **Asumsinya terlihat.** Hal yang belum kamu tentukan ditandai `[ASSUMPTION: …]`, jadi bisa kamu cek sebelum agent mulai bekerja.
- **Istilahnya ditetapkan sekali.** Nama data dan peran diputuskan di rencana, lalu semua bagian diminta memakai nama yang sama.
- **Diskusinya bahasa Indonesia, dokumennya bahasa Inggris.** Kamu berpikir dalam bahasamu, dan agent menerima PRD dalam bahasa Inggris.
- **Datanya di komputermu.** Tanpa akun. Isi proyek hanya dikirim ke penyedia AI yang kamu pilih, saat kamu memakai fitur AI. API key disimpan terenkripsi.
- **AI-nya bebas dipilih.** OpenAI, OpenRouter, Groq, Ollama, vLLM, atau endpoint lain yang kompatibel dengan API OpenAI.

## Isi PRD (12 bagian)

| Bagian | Untuk apa |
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

## Cara menjalankan lainnya

### Dari source code

Butuh Node.js 22 atau lebih baru.

```sh
npm install
npm run dev            # buka http://localhost:3000
```

### Self-host dengan Docker

```sh
cp .env.example .env   # isi SPECLY_PASSWORD kalau server bisa dibuka orang lain
docker compose up -d --build
```

App terikat ke `127.0.0.1:3000`. Untuk akses dari internet, pasang HTTPS di depannya (misalnya Cloudflare Tunnel) dan **wajib isi `SPECLY_PASSWORD`**. Langkah lengkap ada di [docs/deployment.md](docs/deployment.md).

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

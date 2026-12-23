<p align="center"><img src="app/icon.svg" width="72" alt="Logo Specly"></p>

<h1 align="center">Specly</h1>

<p align="center">Ubah ide aplikasimu jadi PRD lewat tanya jawab dengan AI.</p>

<p align="center"><a href="#coba-sekarang">Coba sekarang</a> · <a href="docs/panduan-npx.md">Panduan pemula</a> · <a href="#isi-prd-12-bagian">Isi PRD</a> · <a href="#kontribusi">Kontribusi</a></p>

![Specly mengajukan satu pertanyaan dengan beberapa pilihan jawaban, salah satunya ditandai Rekomendasi](docs/images/tanya.png)

Kalau kamu minta Claude Code, Cursor, atau Copilot membuat aplikasi dari satu kalimat, banyak hal yang akhirnya mereka tebak sendiri, misalnya siapa yang boleh membatalkan pesanan atau laporan apa yang kamu butuhkan. Specly menanyakan hal-hal seperti itu dulu, dalam bahasa Indonesia. Dari jawabanmu, Specly menulis PRD (Product Requirements Document), yaitu dokumen kebutuhan aplikasi yang nanti kamu berikan ke AI tersebut.

Specly dibuat untuk orang yang tidak berlatar belakang IT. Aplikasinya open source, berjalan di komputermu, dan memakai API key AI milikmu sendiri.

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

1. Tulis idemu. Satu kalimat sudah cukup untuk mulai.
2. Specly mengajukan beberapa pertanyaan, paling banyak 8. Setiap pertanyaan punya jawaban yang disarankan, jadi kalau bingung, pilih saja itu.
3. Setelah PRD jadi, lihat panel *Keputusan yang dipakai*. Kalau ada yang tidak cocok, ubah di sana lalu klik *Buat ulang*.
4. Isi tiap bagian bisa kamu edit sendiri atau kamu minta AI yang mengubah. Ada juga tombol **AI Review** untuk memeriksa seluruh PRD. Hasil perbaikannya bisa dibatalkan, dan usulan keputusan baru tetap menunggu persetujuanmu.
5. Download ZIP-nya, lalu taruh isinya di folder proyek yang akan dikerjakan AI. Isinya `PRD.md`, `AGENTS.md` (aturan kerja untuk AI), dan `CARA_PAKAI.md` (panduan untukmu).

![Bagian Kebutuhan Fungsional sedang diedit, dengan kolom untuk meminta perubahan lewat AI](docs/images/edit.png)

<sub>Proyek di gambar ini hanya contoh.</sub>

## Yang perlu kamu tahu

- Kalau ada hal yang belum kamu tentukan, Specly memakai asumsi dan menandainya dengan `[ASSUMPTION: …]`. Cek bagian ini sebelum PRD-nya dipakai.
- Tanya jawabnya dalam bahasa Indonesia, tetapi PRD-nya ditulis dalam bahasa Inggris karena lebih mudah dipahami AI coding agent.
- Tidak perlu membuat akun. Proyekmu disimpan di komputermu, dan API key disimpan terenkripsi. Saat kamu memakai fitur AI, isi proyek dikirim ke penyedia AI yang kamu pilih.
- Kamu bisa memakai OpenAI, OpenRouter, Groq, Ollama, vLLM, atau layanan lain yang kompatibel dengan API OpenAI. Biayanya mengikuti penyedia yang kamu pakai.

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
| Kriteria Keberhasilan | Cara mengukur apakah aplikasinya berhasil |
| Definisi Selesai & Urutan Build | Checklist yang bisa dicek, dan urutan pengerjaan yang disarankan |

Semua bagian ini ditulis dari ide dan jawabanmu.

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
| `SPECLY_PASSWORD` | Password untuk membuka Specly. Isi kalau di-hosting. Untuk pemakaian pribadi, kosongkan saja. |
| `SPECLY_SECRET` | Kunci enkripsi. Kalau kosong, `secret.key` dibuat otomatis di sebelah database. |
| `PRD_DB_PATH` | Lokasi database. Default: [folder data](docs/panduan-npx.md#data-kamu) untuk npx, `data/prd.sqlite` dari source code. |
| `PORT` | Port server dari source code (default `3000`). Untuk npx, pakai `--port`. |

## Troubleshooting

| Masalah | Solusi |
|---|---|
| "AI belum diatur" | Isi Base URL, API key, dan model di *AI Settings* |
| Lupa `SPECLY_PASSWORD` | Lihat atau ganti nilainya di `.env` server, lalu restart |
| API key tiba-tiba kosong | `SPECLY_SECRET` atau file `secret.key` berubah. Isi ulang API key |
| Port terpakai | npx: tambahkan `--port 4000` di belakang perintahnya. Source code: `PORT=3001 npm run dev` |
| Isi PRD meleset atau kurang | Edit langsung bagiannya, atau pakai kolom perbaikan untuk minta AI menulis ulang satu bagian. Untuk menulis ulang semuanya, klik *Buat ulang* |
| Backup atau pindah komputer | Copy seluruh [folder data](docs/panduan-npx.md#data-kamu) |

## Kontribusi

Silakan buka issue atau kirim pull request. Sebelum mengirim perubahan kode, jalankan:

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

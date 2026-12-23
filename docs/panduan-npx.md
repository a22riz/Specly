# Panduan menjalankan Specly

Panduan ini untuk kamu yang belum pernah memakai terminal. Ikuti saja urutannya dari atas. Node.js dan AI cukup disiapkan sekali. Lain kali, kamu tinggal menjalankan perintah di langkah 3.

Yang kamu butuhkan:

- Komputer Windows, macOS, atau Linux dengan internet
- Node.js, program gratis yang menjalankan Specly (dipasang di langkah 1)
- API key dari penyedia AI (dibuat di langkah 4)

## 1. Pasang Node.js

1. Buka [nodejs.org/en/download](https://nodejs.org/en/download).
2. Download installer versi **LTS** untuk komputermu (`.msi` untuk Windows, `.pkg` untuk macOS).
3. Buka file yang terdownload, lalu klik **Next** atau **Continue** sampai selesai. Tidak ada pilihan yang perlu diubah.

Sudah punya Node.js? Specly butuh versi 22 atau lebih baru. Cara mengeceknya ada di langkah 2.

## 2. Buka terminal

Terminal adalah jendela untuk mengetik perintah.

- **Windows:** tekan tombol Windows, ketik `cmd`, lalu buka **Command Prompt**. Jangan pilih PowerShell, karena Windows sering memblokir perintah ini di sana.
- **macOS:** tekan `Cmd` + `Spasi`, ketik `Terminal`, lalu tekan Enter.
- **Linux:** buka aplikasi **Terminal**.

Kalau terminal sudah terbuka sebelum Node.js dipasang, tutup dan buka lagi.

Untuk memastikan Node.js terpasang, ketik perintah ini lalu tekan Enter:

```sh
node --version
```

Angka pertama yang muncul harus 22 atau lebih besar, misalnya `v24.1.0`.

## 3. Jalankan Specly

Salin perintah ini, tempel di terminal, lalu tekan Enter:

```sh
npx https://github.com/a22riz/Specly/releases/download/0.1.0/specly-app.tgz
```

Cara menempel di terminal: `Ctrl` + `V` di Windows, `Cmd` + `V` di macOS, `Ctrl` + `Shift` + `V` di Linux.

Saat pertama kali, muncul pertanyaan `Ok to proceed? (y)`. Ketik `y`, lalu tekan Enter. Specly didownload dulu (sekitar 13 MB).

Kalau berhasil, tampilannya seperti ini dan browser terbuka sendiri:

```
Specly siap dipakai:  http://127.0.0.1:3737
Data tersimpan di:    ...

Biarkan jendela ini tetap terbuka selama kamu memakai Specly.
Untuk berhenti, tekan Ctrl+C di sini.
```

Kalau browser tidak terbuka, salin alamat `http://127.0.0.1:3737` ke browser. Alamat itu hanya bisa dibuka dari komputermu sendiri.

> Salin perintahnya sampai lengkap. Jangan dipendekkan menjadi `npx specly`, karena itu menjalankan program lain milik orang lain.

## 4. Hubungkan AI

Specly memakai akun AI milikmu sendiri. Biayanya biasanya dihitung sesuai pemakaian dan ditagih langsung oleh penyedia AI-nya.

1. Buat API key di salah satu penyedia, lalu salin. API key itu seperti password, jadi jangan dibagikan.
2. Di Specly, klik **AI Settings**.
3. Isi tiga kolomnya sesuai tabel, lalu klik **Simpan**.

| Penyedia | Base URL | API Key | Model |
|---|---|---|---|
| OpenAI | `https://api.openai.com/v1` | dari [platform.openai.com/api-keys](https://platform.openai.com/api-keys) | nama model dari akun OpenAI-mu |
| OpenRouter | `https://openrouter.ai/api/v1` | dari [openrouter.ai/keys](https://openrouter.ai/keys) | nama model dari [openrouter.ai/models](https://openrouter.ai/models) |
| Ollama (AI di komputer sendiri) | `http://localhost:11434/v1` | isi bebas, misalnya `ollama` | nama model yang sudah kamu download di Ollama |

Sekarang klik **Proyek baru** dan ceritakan idemu.

## Pemakaian sehari-hari

| Mau apa | Caranya |
|---|---|
| Membuka Specly | Buka terminal, tekan tombol panah atas sampai perintah tadi muncul, lalu Enter. Kalau tidak muncul, salin lagi dari langkah 3 |
| Menutup Specly | Simpan editanmu di browser, lalu tekan `Ctrl` + `C` di terminal (di Mac juga `Ctrl`, bukan `Cmd`) |
| Memperbarui Specly | Kalau ada versi baru, terminal menampilkan perintah barunya. Tutup Specly, lalu jalankan perintah itu. Proyekmu tetap ada |

## Data kamu

Proyek dan pengaturan tersimpan di komputermu, dan tetap ada setelah Specly ditutup atau diperbarui. Saat kamu memakai fitur AI, isi proyek yang diperlukan dikirim ke penyedia AI yang kamu pilih.

| Sistem | Lokasi folder data |
|---|---|
| Windows | `%APPDATA%\Specly` |
| macOS | `~/Library/Application Support/Specly` |
| Linux | `~/.config/Specly` |

- **Membuka foldernya:** di Windows, tekan `Windows` + `R`, tempel lokasinya, lalu Enter. Di macOS, buka Finder, tekan `Cmd` + `Shift` + `G`, tempel lokasinya, lalu Enter.
- **Backup atau pindah komputer:** tutup Specly, lalu salin **seluruh** folder itu. Jangan hanya satu file, karena API key butuh file `secret.key` di folder yang sama.
- **Menghapus semuanya:** tutup Specly, lalu hapus folder itu. Semua proyek ikut hilang dan tidak bisa dikembalikan.

## Kalau ada masalah

| Yang muncul | Solusinya |
|---|---|
| `npx` atau `node` "is not recognized" / "command not found" | Node.js belum terpasang, atau terminal dibuka sebelum pemasangan selesai. Ulangi langkah 1, lalu buka terminal baru |
| "running scripts is disabled on this system" | Kamu memakai PowerShell. Buka **Command Prompt** (langkah 2), lalu ulangi |
| "Specly butuh Node.js versi 22 atau lebih baru" | Pasang ulang Node.js LTS (langkah 1), buka terminal baru, lalu coba lagi |
| Browser menampilkan "can't be reached" atau "tidak dapat dijangkau" | Specly sedang mati. Jalankan lagi perintahnya, dan biarkan terminalnya terbuka |
| `EALLOWREMOTE` | npm versi 12 ke atas memblokir paket dari link. Pakai perintah ini: `npx --allow-remote=all https://github.com/a22riz/Specly/releases/download/0.1.0/specly-app.tgz` |
| "Specly sudah berjalan di ..." | Specly masih menyala di terminal lain. Pakai saja alamat yang ditampilkan |
| Alamatnya bukan 3737 | Port 3737 sedang dipakai aplikasi lain, jadi Specly memilih nomor lain. Pakai alamat yang tampil di terminal |
| "AI belum diatur" | Isi **AI Settings** (langkah 4) |
| Error saat AI bekerja | Cek Base URL, API key, dan nama model di **AI Settings**, serta saldo di akun penyedia AI-mu |

Masih bermasalah? Buat laporan di [GitHub Issues](https://github.com/a22riz/Specly/issues). Sertakan isi terminalnya, tapi jangan sertakan API key.

## Pilihan tambahan

Pilihan ini tidak wajib. Kalau perlu, tambahkan di belakang perintah pada langkah 3, dipisahkan spasi.

| Pilihan | Fungsi |
|---|---|
| `--port 4000` | Memakai nomor port tertentu |
| `--no-open` | Tidak membuka browser otomatis |
| `--version` | Menampilkan versi Specly |
| `--help` | Menampilkan bantuan |

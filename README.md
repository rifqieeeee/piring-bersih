# Piring Bersih, Hore!

Game edukasi 3D berbasis web untuk anak usia 4–8 tahun: ambil piring kotor, beri sabun, gosok, bilas, lalu simpan di rak.

Dibuat dengan Three.js, Vite, dan JavaScript biasa. Semua objek 3D dan efek suara dibuat lewat kode, tanpa berkas aset dari luar, tanpa backend, dan tanpa API.

## Menjalankan di komputer

Perlu [Node.js](https://nodejs.org) versi 20.19 ke atas, atau 22.12 ke atas.

```bash
npm install
npm run dev
```

Buka alamat yang muncul di terminal (biasanya `http://localhost:5173`).

Untuk mencoba dari HP yang tersambung ke Wi-Fi yang sama, jalankan `npm run dev -- --host`, lalu buka alamat "Network" di HP.

Build produksi:

```bash
npm run build     # hasilnya ada di folder dist/
npm run preview   # melihat hasil build
```

## Cara bermain

| Tahap | Yang dilakukan anak |
| --- | --- |
| 1. Ambil | Ketuk piring, mangkuk, gelas, atau sendok kotor |
| 2. Sabun | Ketuk botol sabun |
| 3. Gosok | Tekan lalu gerakkan spons di atas noda (mouse atau jari) |
| 4. Bilas | Ketuk keran, lalu geser benda ke bawah air |
| 5. Simpan | Matikan keran (+20), lalu ketuk rak atau geser benda ke rak |

Kalau pemain diam sekitar 4,5 detik, muncul ikon tangan yang menunjukkan langkah berikutnya. Tombol `Esc` juga bisa dipakai untuk jeda.

### Level

| Level | Isi | Noda per benda | Jarak gosok per noda |
| --- | --- | --- | --- |
| 1 | 3 piring | 3 | 1,8 |
| 2 | 5 peralatan (piring, mangkuk, sendok) | 3–5 | 2,4 |
| 3 | 7 peralatan (piring, mangkuk, gelas, sendok) | 3–7 | 2,9 |

Angka-angka ini bisa diubah di `src/core/levels.js`.

### Skor dan bintang

- 100 poin untuk setiap benda yang bersih.
- Bonus 20 poin kalau keran dimatikan setelah membilas, sebelum benda disimpan.
- Bintang per level: 1 untuk menyelesaikan level, +1 kalau keran dimatikan minimal pada separuh benda, +1 kalau selalu dimatikan.
- Tidak ada pengurangan skor dan tidak ada batas waktu.

Pengaturan suara dan skor tertinggi disimpan di LocalStorage browser.

## Mengunggah ke GitHub

1. Buat repository kosong di <https://github.com/new> (tanpa README).
2. Di folder proyek ini jalankan:

```bash
git init
git add .
git commit -m "Piring Bersih, Hore!"
git branch -M main
git remote add origin https://github.com/NAMA-ANDA/piring-bersih.git
git push -u origin main
```

Ganti `NAMA-ANDA` dengan nama pengguna GitHub Anda. Folder `node_modules` dan `dist` sudah dikecualikan lewat `.gitignore`.

## Deploy ke Vercel

1. Masuk ke <https://vercel.com> dengan akun GitHub.
2. Pilih **Add New… → Project**, lalu impor repository `piring-bersih`.
3. Pastikan pengaturannya seperti ini (sudah diisi oleh `vercel.json`):

| Pengaturan | Nilai |
| --- | --- |
| Framework Preset | Vite |
| Install Command | `npm install` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

4. Klik **Deploy**. Tidak perlu environment variable.

Setiap `git push` ke branch `main` akan men-deploy versi terbaru.

## Struktur proyek

```text
src/
├── main.js
├── style.css
├── core/      Game.js (alur permainan), Scene.js (kamera, cahaya), Input.js,
│              GameState.js (state machine), Tween.js, levels.js
├── objects/   Kitchen, Sink, Faucet, Dish, Sponge, Soap, DishRack, shared
├── systems/   CleaningSystem, WaterSystem, ParticleSystem, AudioSystem, ScoreSystem
└── ui/        MainMenu, HUD, ResultScreen, Hint, dom
```

## Catatan teknis

- **State:** `MENU → SELECT_DISH → APPLY_SOAP → SCRUBBING → RINSING → PLACE_DISH → LEVEL_COMPLETE / GAME_COMPLETE`, ditambah `PAUSED`. Perpindahan di luar urutan ditolak.
- **Deteksi noda:** raycaster mencari titik sentuh, titik itu diubah ke koordinat lokal benda, lalu dibandingkan dengan posisi tiap noda. Noda hanya berkurang saat spons bergerak di atasnya, jadi satu klik tidak menghapus apa pun.
- **Layar:** kamera menghitung jaraknya sendiri. HP tegak memakai tata letak berbeda (rak di atas, piring kotor di bawah).
- **Performa:** pixel ratio maksimal 2 (1,5 pada perangkat dengan 4 inti atau kurang), jumlah partikel dibatasi, dan bayangan dimatikan otomatis kalau frame rate terus rendah.
- **Suara di iPhone/iPad:** tombol senyap (silent mode) bisa membuat efek suara tidak terdengar.

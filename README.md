# Kota Eldoria v2.0 — 2D Urban Pixel Art Open World Multiplayer RPG

Game web 2D Open World bergaya **Pixel Art RPG perkotaan modern** (*Metro Living World Edition*) menggunakan **HTML5 Canvas, Vanilla JavaScript, WebAudio Chiptune SFX, Node.js, Express, dan Socket.io**. Seluruh grafis (jalan aspal, mobil lalu lintas, 5 gedung + interior, air pelabuhan, karakter 4 arah, potret NPC, dan 15 spesies ikan) dibangkitkan 100% secara **prosedural dengan pixel-matrix** tanpa URL gambar atau audio eksternal.

- **Website Live (Vercel)**: https://kota-eldoria-rpg.vercel.app

## Fitur Utama (v2.0)
- **Kota Pelabuhan Hidup 2880×2880 px**:
  - Siklus **Siang–Senja–Malam** dengan cahaya dinamis pada lampu jalan, air mancur kota, gedung, dan sorot lampu mobil di malam hari, serta tombol pratinjau waktu/cuaca (`⏳`).
  - **Cuaca Hujan Gerimis** dinamis (memberi bonus **+RNG** & memunculkan ikan eksklusif Malam/Hujan!).
  - **Lalu Lintas Mobil Pixel** (taksi, sedan, van, coupe) yang berjalan mulus di jalan raya dan berhenti sopan saat pemain menyeberang.
- **5 Gedung Interior yang Bisa Dimasuki (`[E]`) + Interaksi Ruangan**:
  1. **Kafe Kopi Senja** — NPC *Mina* + Mesin Espresso (`[E]` buff kecepatan jalan **+25%** selama 60 detik!).
  2. **Balai Kota Eldoria** — Lobi marmer + Meja Peta Holografik (`[E]` buka Papan Skor Pemancing Kota).
  3. **Mart 24 & Toko Pancing** — NPC *Dito* + Rak Joran (`[E]` buka Toko Joran & Umpan).
  4. **Apartemen Pelabuhan** — Studio loft tepi teluk + Kasur (`[E]` istirahat & segarkan semangat).
  5. **Pixel Zone Arcade** — Mesin arcade menyala dengan **mini-game playable "Tangkap Bintang Pixel"** (20 detik berhadiah Koin & XP!).
- **Aktivitas Memancing RNG Mendalam (`[F]` & `[Space]`)**:
  - **15 spesies ikan** di 5 tingkat kelangkaan (**Common → Legendary**), termasuk 2 spesies eksklusif Malam/Hujan (*Ikan Lentera Malam* & *Leviathan Kanal Neon*).
  - **3 tingkat Joran**, **3 jenis Umpan (Bait RNG)**, **Combo Streak (`🔥`)**, bar timing **GOOD (+8%) / PERFECT (+25%)**, **Ensiklopedia Fishdex (`[I]`)**, serta **Papan Skor Pemancing Kota (`[L]`)**.
- **Sistem Misi (Quest), Level & XP (`[Q]`)**: 7 misi kota berhadiah Koin & XP dengan *tracker* misi langsung di HUD.
- **Sistem Akun, Login & Auto-Save Profil**:
  - Layar masuk 3 tab: **Masuk (Login)**, **Buat Akun**, dan **Main Tamu** (tanpa daftar).
  - Password diamankan menggunakan **Node `crypto.scrypt` + random salt** dan sesi bertanda tangan **HMAC-SHA256** (`HttpOnly` cookie + Bearer token) dengan fitur **Auto-Resume** saat halaman dibuka ulang serta tombol **Keluar (Logout)** di HUD.
  - Seluruh progres RPG (Koin, Level, XP, Misi, Joran, Umpan, Fishdex, Inventaris Ikan, & Skor Tertinggi Arcade) disimpan otomatis per akun secara terisolasi.
- **Daftar Pemain Online (`[O]`) & Sistem Admin Penuh (`[P]`)**:
  - Semua pemain bisa mengklik tombol **`Online ▾`** di HUD atau menekan **`[O]`** untuk melihat siapa saja yang sedang online lengkap dengan `@username`, badge `👑 ADMIN`, lokasi ruangan/koordinat, dan aktivitas (memancing/berjalan).
  - Akun dengan username **`admin`** (atau tambahan lewat env var `ADMIN_USERNAMES`) otomatis mendapatkan hak akses **👑 ADMIN Utama** dengan Panel Kontrol Admin (`[P]`) yang diverifikasi di server:
    1. **Moderasi Pemain**: Kick, Mute/Unmute chat, dan Ban/Unban akun.
    2. **Broadcast Pengumuman Global**: Banner emas + notifikasi ke seluruh pemain online.
    3. **Teleport Instan & Summon**: Warp ke gedung/lokasi mana pun, teleport ke posisi pemain, atau tarik pemain ke lokasi Admin.
    4. **Kontrol Waktu & Cuaca Global**: Ubah Pagi/Senja/Malam & Hujan secara sinkron untuk semua pemain.
    5. **Hadiah & Kelola Akun**: Beri Koin/XP langsung serta promosikan/turunkan role Admin akun lain.
- **Sosial Multiplayer, Emote, WebAudio & Mobile**:
  - Sinkronisasi real-time posisi, ruangan/gedung, animasi memancing, *speech bubble* 5 detik (`[Enter]`), serta **6 Emote Pixel (`[1]`–`[6]`)** via Socket.io (dengan fallback HTTP otomatis + pembersihan pemain disconnect otomatis).
  - **Efek Suara Chiptune 8-bit** prosedural (WebAudio + tombol mute `🔊`) dan **D-Pad layar sentuh** otomatis untuk HP.
  - **5 NPC Interaktif** dengan potret 96×96, *typewriter*, dialog bercabang, dan input teks bebas `/api/npc-chat` (Gemini API via `GEMINI_API_KEY` + fallback persona cerdas).

## Menjalankan Secara Lokal

```bash
npm install
npm start
```

Buka `http://localhost:3000` di dua tab browser untuk menguji multiplayer. Data akun lokal disimpan di `data/users.json` (otomatis diabaikan oleh `.gitignore`).

> **Variabel Lingkungan Opsional:**
> - `ADMIN_USERNAMES`: Daftar username tambahan yang otomatis menjadi Admin utama, dipisahkan koma (default selalu menyertakan `admin`).
> - `GEMINI_API_KEY`: Mengaktifkan dialog AI NPC menggunakan Gemini API.
> - `AUTH_SECRET`: Kunci rahasia penandatanganan token sesi login (disarankan di produksi).
> - `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` (atau `KV_REST_API_URL` & `KV_REST_API_TOKEN`): Penyimpanan akun lintas-instance untuk deployment serverless Vercel.

## Hosting / Deployment

### Full Persistent WebSocket Multiplayer (Render / Railway / Fly.io)
Repo ini menyertakan [`render.yaml`](./render.yaml) dan [`Dockerfile`](./Dockerfile):

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/PelikDeSekon/kota-eldoria-rpg)

### Vercel Serverless
Repo ini juga menyertakan [`vercel.json`](./vercel.json) dan [`api/index.js`](./api/index.js) untuk deployment langsung di Vercel.

## Kontrol
- `WASD` / `Arrow Keys`: Bergerak 4 arah (atau D-pad virtual di HP)
- `E`: Masuk/keluar gedung, bicara NPC, atau interaksi furnitur ruangan
- `F` / `Space`: Memancing di dermaga / tarik kail saat gigitan (`!`)
- `I`: Tas Ikan, Toko Joran & Umpan, serta Fishdex 15 spesies
- `Q`: Daftar Misi Kota & Klaim Hadiah
- `L`: Papan Skor Pemancing Kota
- `O`: Daftar Pemain yang Sedang Online
- `P`: Panel Kontrol Admin *(khusus akun Admin)*
- `1`–`6`: Kirim Emote Pixel real-time
- `Enter`: Chat cepat (*speech bubble* 5 detik)
- `Esc`: Tutup modal/dialog atau batal memancing

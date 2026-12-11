# Kota Eldoria v3.0 — 2D Urban & Dungeon Pixel Art Open World Multiplayer RPG

Game web 2D Open World bergaya **Pixel Art RPG perkotaan & dungeon** menggunakan **HTML5 Canvas, Vanilla JavaScript, WebAudio Chiptune SFX, Node.js, Express, dan Socket.io**. Seluruh grafis (jalan aspal, mobil lalu lintas, 5 gedung + interior, tambang kristal, mercusuar, 3 dungeon lengkap dengan monster & boss, item tangan, VFX elemen, karakter 4 arah, potret NPC, dan 15 spesies ikan) dibangkitkan 100% secara **prosedural dengan pixel-matrix** tanpa URL gambar atau audio eksternal.

- **Website Live (Vercel)**: https://kota-eldoria-rpg.vercel.app

## Fitur Utama (v3.0)
- **Dunia Open World Diperluas `4032×4032 px` (`84×84` tile)**:
  - **Kota Pelabuhan Eldoria**: Alun-Alun Kota, 5 gedung interior yang bisa dimasuki (`[E]`), lalu lintas mobil pixel yang berhenti sopan, siklus **Siang–Senja–Malam** dengan cahaya dinamis, dan **cuaca Hujan Gerimis** (`+RNG`).
  - **Distrik Tambang Kristal (Timur)**: 14 urat bijih tambang (*Bijih Besi, Kristal Biru, Bijih Emas, Kristal Aether*) yang bisa ditambang menggunakan **Pickaxe** (`[2]` + `[Space]` / klik) dan otomatis respawn.
  - **Lembah Reruntuhan & Gerbang Dungeon (Tenggara)**: Dilengkapi **Kristal Pemulihan HP (`[E]`)** serta akses menuju **3 Dungeon Prosedural**.
  - **Tanjung Mercusuar & Dermaga Laut Dalam (Selatan)**: Mercusuar tinggi + dermaga ke-4 untuk memancing ikan langka laut dalam.
- **3 Dungeon Prosedural, Monster, Boss & Misi Penaklukan**:
  1. **Gua Kristal Goblin (Lv.1+)** — *Slime Kristal*, *Goblin Penambang*, Boss **👑 Raja Slime Aether** + Peti Harta Karun.
  2. **Ruang Bawah Tanah Bara (Lv.2+)** — *Tengkorak Bara*, *Ksatria Magma*, Boss **👑 Penjaga Api Eldoria** + Peti Harta Karun.
  3. **Kuil Badai Kuno (Lv.3+)** — *Roh Es Kuno*, *Golem Petir*, Boss **👑 Naga Badai Pixel** + Peti Harta Karun.
  - Dilengkapi **12 Misi (Quest)** di `[Q]` termasuk 5 Misi Tambang & Penaklukan Dungeon berhadiah Koin & XP.
- **Starter Pack Item Tangan & 4 Kekuatan Elemen + Efek Hit**:
  - Karakter langsung memegang item Starter Pack secara visual di tangan (sinkron ke pemain lain): **`[1]` 🎣 Joran Pancing**, **`[2]` ⛏️ Pickaxe Tambang**, dan **`[3]` ⚔️ Pedang Elemen**.
  - **4 Kekuatan Elemen** (`[4]`–`[7]`) dengan serangan tebasan (`[Space]` / klik kiri) dan Ledakan AoE 360° (`[R]`):
    - **`[4]` 🔥 Api**: Partikel api menyala + status **Burn DoT** (damage bakar berkelanjutan).
    - **`[5]` ❄️ Es**: Gelombang kristal es + status **Freeze** (memperlambat musuh 60%).
    - **`[6]` ⚡ Petir**: Sambaran **Chain Lightning** bercabang yang memantul hingga ke 2 musuh terdekat.
    - **`[7]` 🌪️ Angin**: Tebasan jangkauan luas + **Knockback** dorong kuat & cincin angin.
  - Setiap pukulan musuh memicu *white hit flash*, *screen shake*, partikel elemen, dan angka damage/CRIT melayang.
- **Efek Visual Khusus (VFX)**:
  - **Naik Level**: Menjatuhkan **berkas cahaya pixel selebar 84px** ke karakter, berkilat putih terang (*flash white*), lalu menyempit hilang secara bertahap.
  - **Dash (`[Shift]`)**: Meluncur cepat dengan *invulnerability frames* sambil memunculkan **3 cincin udara tinggi sepanjang jalur dash dengan radius `74px`, `56px`, dan `40px`**.
- **HUD Minimalis & Bersih**:
  - **Panel Profil Tersembunyi**: Disembunyikan secara default di pojok kiri atas (hanya tampil pil ringkas `[Tab] Profil • Lv • Koin • Online`) dan dibuka/ditutup instan dengan tombol **`Tab`**.
  - **Chat Auto-Fade**: Opasitas kotak chat otomatis turun saat tidak digunakan, lalu kembali terang saat diarahkan kursor, saat mengetik (`[Enter]`), atau ketika ada pesan baru.
- **5 Gedung Interior (`[E]`) & Memancing RNG Mendalam (`[F]`)**:
  - Kafe Kopi Senja (buff speed +25%), Balai Kota (Papan Skor), Mart 24 & Toko Pancing (3 Joran + 3 Umpan), Apartemen Pelabuhan (istirahat & pulih HP), serta Pixel Zone Arcade (mini-game playable *Tangkap Bintang Pixel*).
  - 15 spesies ikan di 5 kelangkaan (**Common → Legendary**), Combo Streak, timing **GOOD / PERFECT**, Fishdex (`[I]`), dan Papan Skor (`[L]`).
- **Sistem Akun, Online Roster (`[O]`), & Panel Admin (`[P]`)**:
  - Login, Buat Akun (`scrypt` + HMAC-SHA256 `HttpOnly` cookie + Auto-Resume), Mode Tamu, dan Auto-Save cloud termasuk progres item/elemen/dungeon.
  - Lihat pemain online (`[O]`) & Panel Kontrol Admin server-verified (`[P]`) untuk akun **`admin`** (Moderasi Kick/Mute/Ban, Broadcast, Teleport instan termasuk Tambang/3 Dungeon/Mercusuar, Waktu/Cuaca Global, Hadiah Koin/XP, dan Kelola Role Admin).

## Menjalankan Secara Lokal

```bash
npm install
npm start
```

Buka `http://localhost:3000` di browser (atau dua tab untuk uji multiplayer). Data akun lokal disimpan di `data/users.json` (otomatis diabaikan oleh `.gitignore`).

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
- `Shift`: Dash cepat + 3 cincin udara tinggi (`74`, `56`, `40px`)
- `Tab`: Buka / sembunyikan Panel Profil HUD
- `1` / `2` / `3`: Ganti Item Tangan Starter Pack (`🎣 Joran` / `⛏️ Pickaxe` / `⚔️ Pedang Elemen`)
- `4` / `5` / `6` / `7`: Ganti Kekuatan Elemen (`🔥 Api` / `❄️ Es` / `⚡ Petir` / `🌪️ Angin`)
- `Space` / Klik Kiri: Gunakan item tangan (Tambang Bijih / Serang Musuh Elemen / Tarik Kail)
- `R`: Skill Ledakan Elemen AoE 360°
- `E`: Masuk/keluar gedung & portal dungeon, bicara NPC, peti harta, atau kristal pemulihan
- `F`: Memancing cepat di dermaga
- `I` / `Q` / `L`: Tas & Fishdex / Daftar Misi / Papan Skor
- `O`: Daftar Pemain Online
- `P`: Panel Kontrol Admin *(khusus akun Admin)*
- `Enter`: Chat cepat (*speech bubble* 5 detik, auto-fade saat tidak dipakai)
- `Esc`: Tutup modal/dialog atau batal memancing

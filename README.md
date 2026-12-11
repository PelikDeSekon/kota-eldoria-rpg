# Kota Eldoria — 2D Urban Pixel Art Open World Multiplayer RPG

Game web 2D Open World bergaya **Pixel Art RPG perkotaan** menggunakan **HTML5 Canvas, Vanilla JavaScript, Node.js, Express, dan Socket.io**. Seluruh grafis (jalan aspal, trotoar, gedung, ruangan interior, air pelabuhan, karakter 4 arah, potret NPC, dan ikon ikan) dibangun 100% secara **prosedural dengan pixel-matrix** tanpa URL gambar eksternal.

## Fitur Utama
- **Dunia Kota Pelabuhan 2880×2880 px**: Alun-Alun Kota dengan Air Mancur animasi, jalan raya beraspal & *zebra cross*, lampu jalan, taman kota, jembatan, kanal & teluk pelabuhan, serta mini-map real-time.
- **4 Gedung yang Bisa Dimasuki (`[E]`)**:
  - **Kafe Kopi Senja** (dengan NPC *Mina si Pedagang* di dalam ruangan)
  - **Balai Kota Eldoria** (lobi marmer & peta kota holografik)
  - **Mart 24 & Toko Pancing** (dengan NPC *Dito si Kasir* & rak joran)
  - **Apartemen Pelabuhan** (studio loft tepi teluk)
- **Aktivitas Memancing Sistem RNG (`[F]` & `[Space]`)**:
  - 3 dermaga kayu pelabuhan dengan animasi joran, tali pancing, pelampung, dan bar timing (**GOOD +8% RNG** / **PERFECT +25% RNG**).
  - 5 tingkat kelangkaan (**Common, Uncommon, Rare, Epic, Legendary**), berat ikan acak (`kg`), pengumuman tangkapan langka di chat kota, **Tas Ikan (`[I]`)**, sistem jual ikan, dan upgrade 3 tingkat joran.
- **Real-Time Multiplayer**: Kustomisasi nickname & warna jaket, sinkronisasi posisi + ruangan + status memancing (Socket.io dengan interpolasi gerakan & fallback HTTP), *speech bubble* 5 detik (`[Enter]`), serta pembersihan instan saat disconnect.
- **5 NPC Interaktif**: Potret pixel 96×96, efek mengetik (*typewriter*), dialog bercabang (`1`–`4`), dan input teks bebas ke `/api/npc-chat` (mendukung Gemini API via `GEMINI_API_KEY` dengan fallback persona kontekstual).

## Menjalankan Secara Lokal

```bash
npm install
npm start
```

Buka `http://localhost:3000` di dua tab browser untuk menguji multiplayer.

> **Opsional (AI NPC dengan Gemini):**
> ```bash
> GEMINI_API_KEY=your_api_key_here npm start
> ```

## Hosting / Deployment

### Opsi 1 — Full Persistent WebSocket Multiplayer (Disarankan: Render / Railway / Fly.io)
Repo ini menyertakan [`render.yaml`](./render.yaml) dan [`Dockerfile`](./Dockerfile) untuk menjalankan server Node.js + Socket.io secara *persistent*:

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/PelikDeSekon/kota-eldoria-rpg)

### Opsi 2 — Vercel
Repo ini juga menyertakan [`vercel.json`](./vercel.json) dan [`api/index.js`](./api/index.js) dengan mode sinkronisasi HTTP otomatis agar langsung berjalan di Vercel Serverless.

## Kontrol
- `WASD` / `Arrow Keys`: Bergerak 4 arah
- `E`: Masuk/keluar gedung atau bicara dengan NPC
- `F`: Mulai memancing di dermaga / tarik kail saat gigitan (`!`)
- `Space`: Tarik kail saat gigitan (`!`)
- `I`: Buka Tas Ikan, cek peluang RNG, jual ikan, dan upgrade joran
- `Enter`: Buka/kirim chat cepat (*speech bubble* 5 detik)
- `Esc`: Tutup dialog / tas / batal memancing

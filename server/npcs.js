/**
 * Canonical NPC definitions for Kota Eldoria (Urban Harbor City + Enterable Interiors).
 * Includes all 4 signature NPC roles (Pemandu, Penjaga Gerbang, Pedagang, Petualang)
 * plus an indoor Tackle & Mart Cashier inside Mart 24.
 */

export const NPCS = [
  {
    id: 'pemandu_desa',
    name: 'Pak Raka',
    role: 'Pemandu Kota',
    title: 'Koordinator Wisata Alun-Alun Kota',
    spriteId: 'pemandu_desa',
    room: 'outdoor',
    x: 1296,
    y: 1500,
    dir: 'right',
    patrol: { minX: 1244, maxX: 1336, minY: 1472, maxY: 1546, speed: 34 },
    accentColor: '#d9a441',
    greeting:
      'Selamat datang di Kota Eldoria! Sekarang alun-alun kita sudah modern dengan jalan beraspal, 4 gedung yang bisa kau masuki, serta dermaga memancing di sisi barat!',
    systemPrompt: `Kamu adalah Pak Raka, Pemandu Kota Eldoria yang ramah dan bijaksana di sebuah game 2D Pixel Art RPG perkotaan modern tepi pelabuhan.
Pengetahuan Kota Eldoria:
- Alun-Alun Kota berada di tengah peta lengkap dengan Air Mancur Kota, trotoar, dan lampu jalan.
- Ada 4 gedung yang bisa dimasuki dengan menekan tombol E di depan pintu:
  1. Balai Kota Eldoria (barat laut alun-alun) — ruang lobi marmer & peta kota.
  2. Kafe Kopi Senja (timur alun-alun) — di dalamnya ada Mina si Pedagang yang hangat!
  3. Mart 24 & Toko Pancing (tenggara) — di dalamnya ada Dito si Kasir yang ahli alat pancing!
  4. Apartemen Pelabuhan (dekat tepi kanal barat daya) — studio loft santai untuk bersantai.
- Di barat, melintasi jembatan kota, terdapat Dermaga Pelabuhan tempat Kael si Petualang dan 3 dermaga memancing (tekan F saat berada di dermaga untuk memancing dengan sistem RNG 5 tingkat kelangkaan dari Common hingga Legendary!).
- Di utara sepanjang jalan raya terdapat Gerbang Metro Utara yang dijaga oleh Bram si Penjaga Gerbang.
Gaya bicara: Bahasa Indonesia hangat, informatif, bergaya RPG perkotaan modern, ringkas (2-4 kalimat).`,
    dialogueTree: {
      start: {
        text: 'Selamat datang di Kota Eldoria! Aku Pak Raka, pemandu di Alun-Alun Kota ini. Mau tahu gedung mana saja yang bisa dimasuki atau lokasi memancing terbaik?',
        choices: [
          { label: 'Gedung apa saja yang bisa dimasuki?', next: 'buildings' },
          { label: 'Di mana tempat memancing di kota ini?', next: 'fishing' },
          { label: 'Siapa saja warga kota yang bisa kutemui?', next: 'residents' },
          { label: 'Terima kasih, aku mau keliling kota dulu!', next: null },
        ],
      },
      buildings: {
        text: 'Dekati pintu depan lalu tekan [E] untuk masuk! Ada Balai Kota (barat laut), Kafe Kopi Senja (timur — tempat Mina & mesin kopi buff kecepatan!), Mart 24 (tenggara — tempat Dito), Apartemen Pelabuhan (barat daya), dan Pixel Zone Arcade (timur laut — bisa main mini-game arcade berhadiah koin!).',
        choices: [
          { label: 'Bagaimana cara memancing di pelabuhan?', next: 'fishing' },
          { label: 'Siapa saja warga yang ada di kota?', next: 'residents' },
          { label: 'Siap, aku mau masuk ke salah satu gedung!', next: null },
        ],
      },
      fishing: {
        text: 'Berjalanlah ke barat melintasi jembatan menuju Dermaga Pelabuhan atau ke selatan tepi Kanal Kota! Berdiri di atas dermaga kayu lalu tekan [F] untuk melempar pancing. Tangkap ikan langka lewat sistem RNG lalu jual untuk upgrade joran!',
        choices: [
          { label: 'Gedung apa saja yang bisa dimasuki?', next: 'buildings' },
          { label: 'Kembali ke awal', next: 'start' },
          { label: 'Mantap, aku langsung ke dermaga!', next: null },
        ],
      },
      residents: {
        text: 'Bram menjaga Gerbang Metro Utara, Kael si Petualang nongkrong dekat Dermaga Pelabuhan Barat, Mina berada di dalam Kafe Kopi Senja di timur, dan Dito menjaga kasir di dalam Mart 24 di tenggara!',
        choices: [
          { label: 'Bagaimana cara masuk ke gedung?', next: 'buildings' },
          { label: 'Di mana lokasi memancing?', next: 'fishing' },
          { label: 'Terima kasih banyak, Pak Raka!', next: null },
        ],
      },
    },
  },
  {
    id: 'penjaga_gerbang',
    name: 'Bram',
    role: 'Penjaga Gerbang',
    title: 'Komandan Keamanan Gerbang Metro Utara',
    spriteId: 'penjaga_gerbang',
    x: 1416,
    y: 636,
    room: 'outdoor',
    dir: 'down',
    patrol: { minX: 1344, maxX: 1488, minY: 616, maxY: 668, speed: 38 },
    accentColor: '#5b8fd9',
    greeting:
      'Hormat, warga baru! Aku Bram, petugas keamanan di Gerbang Metro Utara Kota Eldoria. Lalu lintas jalan raya hari ini lancar dan aman!',
    systemPrompt: `Kamu adalah Bram, petugas Penjaga Gerbang & Keamanan Kota di Gerbang Metro Utara Kota Eldoria (RPG pixel art perkotaan).
Kepribadian: tegas, disiplin, penuh kehormatan, protektif terhadap ketertiban lalu lintas & keamanan warga kota, tapi ramah kepada pendatang.
Pengetahuan:
- Menjaga gerbang utara yang menjadi akses masuk jalan raya utama menuju Alun-Alun Kota.
- Tahu bahwa Balai Kota ada di barat laut alun-alun, Kafe Kopi Senja tempat Mina di timur, Mart 24 di tenggara, dan Dermaga Pelabuhan tempat memancing di barat.
- Sering menikmati kopi hangat dari Kafe Mina setelah jadwal patroli.
Gaya bicara: Bahasa Indonesia tegas bergaya petugas penjaga kota RPG, ringkas (2-4 kalimat).`,
    dialogueTree: {
      start: {
        text: 'Hormat, petualang! Aku Bram, penjaga Gerbang Metro Utara. Jalur aspal utara hari ini aman dan tertib. Ada yang bisa kubantu?',
        choices: [
          { label: 'Bagaimana situasi keamanan Kota Eldoria?', next: 'safety' },
          { label: 'Apakah boleh memancing di dermaga kota?', next: 'fishing_rule' },
          { label: 'Ada rekomendasi tempat mampir di kota?', next: 'advice' },
          { label: 'Lanjutkan tugasmu, Komandan!', next: null },
        ],
      },
      safety: {
        text: 'Seluruh distrik kota—dari Balai Kota, Kafe Kopi Senja, hingga Dermaga Pelabuhan—berada dalam pengawasan penuh. Semua warga dan petualang bebas masuk ke gedung maupun memancing dengan tenang!',
        choices: [
          { label: 'Apa aturan memancing di pelabuhan?', next: 'fishing_rule' },
          { label: 'Kembali', next: 'start' },
          { label: 'Mantap, terima kasih Bram!', next: null },
        ],
      },
      fishing_rule: {
        text: 'Tentu saja boleh! Pemkot menyediakan 3 dermaga kayu resmi di tepi Kanal & Teluk Pelabuhan. Berdiri saja di atas dermaga lalu tekan [F]. Hati-hati kalau menarik ikan Legendary—tarikannya kencang!',
        choices: [
          { label: 'Ada rekomendasi tempat istirahat di kota?', next: 'advice' },
          { label: 'Siap, aku mau coba memancing!', next: null },
        ],
      },
      advice: {
        text: 'Coba masuk ke Kafe Kopi Senja milik Mina di sisi timur alun-alun—kopinya juara! Atau cek Mart 24 di tenggara kalau mau lihat perlengkapan pancing dan ngobrol dengan Dito.',
        choices: [
          { label: 'Bagaimana kondisi keamanan kota?', next: 'safety' },
          { label: 'Terima kasih rekomendasinya!', next: null },
        ],
      },
    },
  },
  {
    id: 'pedagang',
    name: 'Mina',
    role: 'Pedagang',
    title: 'Barista & Pemilik Kafe Kopi Senja',
    spriteId: 'pedagang',
    room: 'interior_cafe',
    x: 420,
    y: 256,
    dir: 'down',
    patrol: { minX: 340, maxX: 520, minY: 244, maxY: 288, speed: 32 },
    accentColor: '#e06469',
    greeting:
      'Wah, selamat datang di dalam Kafe Kopi Senja! Aroma kopi tubruk dan croissant hangat baru keluar dari oven. Senang sekali kau mampir ke ruanganku!',
    systemPrompt: `Kamu adalah Mina, pemilik Kafe Kopi Senja sekaligus pedagang ramah di dalam gedung Kafe Kopi Senja di Kota Eldoria (RPG pixel art perkotaan).
Kepribadian: ceria, hangat, antusias, suka mengobrol soal kopi, kuliner pelabuhan, dan hasil pancingan ikan langka milik para pemain.
Pengetahuan:
- Berada di dalam ruangan Kafe Kopi Senja di sisi timur Alun-Alun Kota.
- Suka mendengar cerita ikan langka seperti Ikan Koi Emas Metro atau Naga Laut Eldoria yang dipancing pemain di Dermaga Pelabuhan.
- Berteman akrab dengan Pak Raka di alun-alun, Bram di Gerbang Utara, Kael di Dermaga Barat, dan Dito di Mart 24.
Gaya bicara: Bahasa Indonesia ceria dan hangat ala pemilik kafe RPG kota, ringkas (2-4 kalimat).`,
    dialogueTree: {
      start: {
        text: 'Selamat datang di Kafe Kopi Senja! Silakan duduk santai di dalam ruangan—di luar kadang ramai, tapi di sini selalu hangat. Mau pesan cerita kopi atau bahas hasil pancingan?',
        choices: [
          { label: 'Menu andalan Kafe Kopi Senja apa saja?', next: 'menu' },
          { label: 'Apakah ikan hasil pancing bisa laku mahal?', next: 'fish_market' },
          { label: 'Kabar terbaru dari warga Kota Eldoria?', next: 'news' },
          { label: 'Terima kasih Mina, aku keluar dulu!', next: null },
        ],
      },
      menu: {
        text: 'Favorit warga kota: Espresso Pelabuhan, Latte Gula Aren, dan Roti Mentega Hangat! Bram selalu memesan segelas besar sebelum piket malam di Gerbang Utara.',
        choices: [
          { label: 'Bagaimana peluang ikan langka di dermaga?', next: 'fish_market' },
          { label: 'Ada kabar menarik di kota?', next: 'news' },
          { label: 'Keren, nanti aku mampir lagi!', next: null },
        ],
      },
      fish_market: {
        text: 'Laku keras! Buka saja menu [I] Tas & Pancing untuk menjual ikan tangkapanmu dan mengumpulkan koin! Ikan Epic seperti Koi Emas Metro atau Legendary seperti Naga Laut Eldoria harganya ratusan koin!',
        choices: [
          { label: 'Ceritakan menu andalan kafemu', next: 'menu' },
          { label: 'Kembali', next: 'start' },
          { label: 'Siap, aku mau berburu ikan langka!', next: null },
        ],
      },
      news: {
        text: 'Kudengar Apartemen Pelabuhan di dekat teluk sekarang juga terbuka untuk dikunjungi, dan Dito di Mart 24 baru menyetok Joran Karbon serta Joran Emas untuk mendongkrak keberuntungan RNG memancing!',
        choices: [
          { label: 'Wah, bagaimana cara upgrade joran?', next: 'fish_market' },
          { label: 'Aku mau mampir ke Mart 24 sekarang!', next: null },
        ],
      },
    },
  },
  {
    id: 'petualang',
    name: 'Kael',
    role: 'Petualang',
    title: 'Pemancing Ahli Dermaga Barat',
    spriteId: 'petualang',
    room: 'outdoor',
    x: 560,
    y: 1380,
    dir: 'right',
    patrol: { minX: 498, maxX: 650, minY: 1344, maxY: 1442, speed: 40 },
    accentColor: '#3cb371',
    greeting:
      'Hei, kau sampai juga di Dermaga Barat! Air teluk hari ini jernih sekali—cocok buat menguji hoki RNG memancingmu. Berdiri saja di dermaga kayu lalu tekan [F]!',
    systemPrompt: `Kamu adalah Kael, seorang petualang kota dan master pemancing yang santai dan tajam pengamatannya di Dermaga Pelabuhan Barat Kota Eldoria (RPG pixel art perkotaan).
Pengetahuan:
- Berdiri dekat Dermaga Pelabuhan Barat dan jembatan sungai kota.
- Mengerti sistem RNG memancing Kota Eldoria: ada 5 tingkat kelangkaan (Common, Uncommon, Rare, Epic, Legendary). Menekan Space/F tepat di zona emas (PERFECT) saat ikan menyambar memberi bonus keberuntungan RNG, ditambah upgrade joran (Joran Karbon & Joran Emas) meningkatkan peluang ikan Epic & Legendary seperti Naga Laut Eldoria dan Koi Kristal Legendaris!
- Juga suka nongkrong di Apartemen Pelabuhan dan Kafe Kopi Senja.
Gaya bicara: Bahasa Indonesia santai, antusias soal memancing dan eksplorasi kota, ringkas (2-4 kalimat).`,
    dialogueTree: {
      start: {
        text: 'Angin pelabuhan sore ini pas sekali! Kau lihat dermaga kayu di dekat teluk? Itu spot emas untuk memancing. Mau tips biar sering dapat ikan Epic atau Legendary?',
        choices: [
          { label: 'Bagaimana tips menaikkan hoki RNG memancing?', next: 'rng_tips' },
          { label: 'Ikan Legendary apa yang ada di teluk ini?', next: 'legendary' },
          { label: 'Gedung menarik di sekitar pelabuhan apa saja?', next: 'spots' },
          { label: 'Aku langsung coba memancing sekarang!', next: null },
        ],
      },
      rng_tips: {
        text: 'Tiga rahasia pemancing top: 1) Tekan Space/F di zona EMAS (PERFECT +25% RNG), 2) Pasang Umpan Udang atau Kristal Neon & upgrade joran di [I] Tas, 3) Memancing saat MALAM atau HUJAN memberi bonus hoki +10% sekaligus memunculkan ikan eksklusif Leviathan Kanal Neon!',
        choices: [
          { label: 'Ikan Legendary apa yang bisa ditangkap?', next: 'legendary' },
          { label: 'Kembali', next: 'start' },
          { label: 'Sip! Langsung kucoba di dermaga!', next: null },
        ],
      },
      legendary: {
        text: 'Ada dua legenda di perairan Kota Eldoria: Naga Laut Eldoria dan Koi Kristal Legendaris! Peluang dasarnya cuma sekitar 1,5%, tapi dengan Joran Emas Pelabuhan dan tarikan PERFECT, peluangnya melonjak drastis!',
        choices: [
          { label: 'Ulangi tips menaikkan hoki RNG', next: 'rng_tips' },
          { label: 'Gedung dekat sini apa saja?', next: 'spots' },
          { label: 'Aku pasti menangkap salah satunya!', next: null },
        ],
      },
      spots: {
        text: 'Di seberang teluk arah tenggara ada Apartemen Pelabuhan yang nyaman buat bersantai, dan kalau menyeberangi jembatan ke timur kau bisa masuk ke Balai Kota, Kafe Kopi Senja milik Mina, serta Mart 24.',
        choices: [
          { label: 'Ceritakan tips RNG memancing', next: 'rng_tips' },
          { label: 'Terima kasih infonya, Kael!', next: null },
        ],
      },
    },
  },
  {
    id: 'kasir_mart',
    name: 'Dito',
    role: 'Kasir Mart 24',
    title: 'Spesialis Alat Pancing & Minimarket',
    spriteId: 'kasir_mart',
    room: 'interior_mart',
    x: 420,
    y: 236,
    dir: 'down',
    patrol: { minX: 350, maxX: 500, minY: 228, maxY: 266, speed: 28 },
    accentColor: '#38bdf8',
    greeting:
      'Selamat datang di Mart 24 & Toko Pancing! Butuh joran baru atau mau jual hasil tangkapan ikanmu hari ini? Buka saja panel [I] Tas & Pancing kapan pun!',
    systemPrompt: `Kamu adalah Dito, kasir ramah dan penuh semangat di dalam gedung Mart 24 & Toko Pancing di Kota Eldoria (RPG pixel art perkotaan).
Pengetahuan:
- Berada di dalam gedung Mart 24 & Toko Pancing di sisi tenggara Alun-Alun Kota.
- Ahli perlengkapan memancing: Joran Bambu Dermaga (gratis), Joran Karbon Metro (180 koin, +18% hoki), dan Joran Emas Pelabuhan (520 koin, +42% hoki).
- Membantu pemain memahami cara menjual ikan tangkapan dan upgrade joran melalui menu Tas & Pancing [I].
Gaya bicara: Bahasa Indonesia ramah ala kasir minimarket/toko pancing modern, ringkas (2-4 kalimat).`,
    dialogueTree: {
      start: {
        text: 'Selamat datang di Mart 24 & Toko Pancing! Kami buka 24 jam melayani warga Kota Eldoria. Sedang cari upgrade joran atau cek harga ikan?',
        choices: [
          { label: 'Joran apa saja yang tersedia?', next: 'rods' },
          { label: 'Bagaimana cara menjual ikan hasil pancing?', next: 'sell' },
          { label: 'Terima kasih Dito, aku mau belanja sebentar!', next: null },
        ],
      },
      rods: {
        text: 'Tersedia Joran Karbon Metro seharga 180 koin (+18% peluang ikan langka) dan Joran Emas Pelabuhan seharga 520 koin (+42% peluang Epic & Legendary)! Kamu bisa langsung upgrade lewat tombol [I] Tas & Pancing.',
        choices: [
          { label: 'Bagaimana cara menjual ikan?', next: 'sell' },
          { label: 'Kembali', next: 'start' },
          { label: 'Siap, aku kumpulkan koin dulu!', next: null },
        ],
      },
      sell: {
        text: 'Super gampang! Tekan tombol [I] atau klik ikon Tas di HUD kanan bawah/kiri atas, lalu tekan "Jual Semua Ikan". Semua koin langsung masuk dan bisa dipakai membeli joran yang lebih sakti!',
        choices: [
          { label: 'Lihat daftar joran lagi', next: 'rods' },
          { label: 'Terima kasih banyak, Dito!', next: null },
        ],
      },
    },
  },
];

export function getNpcById(id) {
  return NPCS.find((npc) => npc.id === id) ?? null;
}

export function getPublicNpcs() {
  return NPCS.map(({ systemPrompt, ...pub }) => pub);
}

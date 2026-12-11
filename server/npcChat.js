/**
 * NPC Free-Text Chat Engine for Kota Eldoria
 * Uses Google Gemini Interactions API (@google/genai) when GEMINI_API_KEY is set,
 * and falls back to an urban/fishing/interior-aware persona engine otherwise.
 */

import { GoogleGenAI } from '@google/genai';
import { getNpcById } from './npcs.js';

let geminiClient = null;

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({ apiKey });
  }
  return geminiClient;
}

function pick(list, seedStr) {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  return list[hash % list.length];
}

function generatePersonaFallback(npc, message, playerName) {
  const text = message.toLowerCase();
  const name = playerName || 'Petualang';
  const seed = `${npc.id}:${text}:${message.length}`;
  const has = (...words) => words.some((w) => text.includes(w));

  if (has('halo', 'hai', 'hello', 'hi', 'selamat', 'salam')) {
    const greetings = {
      pemandu_desa: `Halo, ${name}! Selamat datang di Alun-Alun Kota Eldoria. Ada gedung yang ingin kau kunjungi atau mau coba memancing di dermaga barat?`,
      penjaga_gerbang: `Hormat, ${name}! Gerbang Metro Utara aman dan lancar hari ini. Ada yang bisa kubantu?`,
      pedagang: `Hai, ${name}! Senang banget kau masuk ke Kafe Kopi Senja! Sini duduk santai sambil ngobrol hangat.`,
      petualang: `Hei, ${name}! Pas sekali mampir ke Dermaga Barat—airnya lagi tenang buat melempar pancing!`,
      kasir_mart: `Selamat datang di Mart 24, ${name}! Lagi cari upgrade joran pancing atau mau jual ikan hasil tangkapan?`,
    };
    return greetings[npc.id] || `Halo, ${name}! Senang bertemu di Kota Eldoria.`;
  }

  if (has('mancing', 'pancing', 'ikan', 'rng', 'joran', 'legendary', 'dermaga', 'fish')) {
    const fishingReplies = {
      petualang: `Untuk memancing, berdiri di atas dermaga kayu lalu tekan [F], ${name}! Saat tanda [!] muncul, tekan Space atau F tepat di zona emas biar bonus RNG-mu naik drastis dan peluang dapat Naga Laut Eldoria makin besar!`,
      kasir_mart: `Semua ikan tangkapan RNG dari Common sampai Legendary bisa dijual lewat panel [I] Tas & Pancing, ${name}! Kumpulkan 180 koin untuk Joran Karbon atau 520 koin untuk Joran Emas Pelabuhan!`,
      pedagang: `Wah, kalau kau dapat Ikan Koi Emas Metro atau Udang Dermaga dari memancing, kasih tahu aku ya, ${name}! Kael di Dermaga Barat jagonya soal trik timing PERFECT memancing!`,
      pemandu_desa: `Ada 3 dermaga kayu di sisi barat dan tepi teluk barat daya kota, ${name}. Berdiri di dermaga lalu tekan [F] untuk memancing dengan sistem RNG 5-tier kelangkaan!`,
      penjaga_gerbang: `Memancing di semua dermaga resmi Kota Eldoria gratis dan aman, ${name}! Pastikan saja kau upgrade joran di menu [I] biar peluang dapat ikan langka makin tinggi.`,
    };
    return fishingReplies[npc.id];
  }

  if (has('gedung', 'ruang', 'masuk', 'kafe', 'balai', 'mart', 'apartemen', 'toko', 'pintu', 'interior')) {
    const buildingReplies = {
      pemandu_desa: `Di Kota Eldoria ada 4 gedung yang bisa kau masuki dengan menekan [E] di depan pintunya, ${name}: Balai Kota (barat laut), Kafe Kopi Senja (timur), Mart 24 & Toko Pancing (tenggara), dan Apartemen Pelabuhan (dekat teluk)!`,
      pedagang: `Kau sedang berada di dalam Kafe Kopi Senja sekarang, ${name}! Untuk keluar kembali ke jalan raya kota, jalan ke keset pintu bawah lalu tekan [E].`,
      kasir_mart: `Ini dia bagian dalam Mart 24 & Toko Pancing, ${name}! Coba kunjungi juga Kafe Kopi Senja milik Mina di utara sini atau Balai Kota di dekat alun-alun.`,
      petualang: `Kalau lelah memancing di dermaga, kau bisa masuk ke Apartemen Pelabuhan di seberang teluk atau ngopi santai di dalam Kafe Kopi Senja di timur, ${name}!`,
      penjaga_gerbang: `Balai Kota Eldoria ada tepat di selatan sini dekat alun-alun, ${name}. Cukup berdiri di depan pintu masuk gedung mana pun lalu tekan [E]!`,
    };
    return buildingReplies[npc.id];
  }

  if (has('siapa', 'nama', 'peran', 'kenalan')) {
    const intros = {
      pemandu_desa: `Aku Pak Raka, Pemandu Kota di Alun-Alun Eldoria. Aku siap membantu siapa pun mengenal gedung kota dan spot memancing terbaik, ${name}!`,
      penjaga_gerbang: `Aku Bram, Komandan Keamanan Gerbang Metro Utara Kota Eldoria. Tugas utamaku menjaga lalu lintas dan ketertiban kota tetap aman.`,
      pedagang: `Aku Mina, barista sekaligus pemilik Kafe Kopi Senja! Kalau butuh tempat hangat di dalam ruangan, kedaiku selalu terbuka untukmu, ${name}.`,
      petualang: `Panggil aku Kael, pemancing dan penjelajah Dermaga Barat Kota Eldoria. Aku paling hafal rahasia ikan Legendary di teluk ini!`,
      kasir_mart: `Aku Dito, kasir Mart 24 & Toko Pancing! Aku bantu stok joran karbon dan joran emas buat para pemancing di Kota Eldoria.`,
    };
    return intros[npc.id];
  }

  if (has('kopi', 'harga', 'beli', 'jual', 'koin', 'uang', 'menu')) {
    const shopReplies = {
      pedagang: `Espresso Pelabuhan dan Latte Gula Aren di Kafe Kopi Senja selalu segar, ${name}! Sambil santai, kau juga bisa buka [I] Tas & Pancing untuk menjual ikan tangkapanmu dan cek koleksi koin.`,
      kasir_mart: `Di Mart 24 ada Joran Karbon Metro (180 koin) dan Joran Emas Pelabuhan (520 koin), ${name}! Jual ikan hasil pancing lewat menu [I] biar koinmu cepat terkumpul!`,
      pemandu_desa: `Untuk urusan kopi mampirlah ke dalam Kafe Kopi Senja milik Mina, sedangkan urusan joran dan jual ikan cek Mart 24 atau langsung tekan tombol [I], ${name}!`,
      penjaga_gerbang: `Aku tidak jualan, ${name}, tapi kopi di dalam Kafe Mina dan joran di Mart 24 terkenal paling bagus se-Kota Eldoria!`,
      petualang: `Cara tercepat cari koin di kota ini adalah memancing di dermaga barat sampai dapat ikan Rare atau Epic lalu jual lewat panel [I], ${name}!`,
    };
    return shopReplies[npc.id];
  }

  const snippet = message.trim().slice(0, 60);
  const genericPool = {
    pemandu_desa: [
      `Topik menarik tentang "${snippet}", ${name}! Kota Eldoria memang penuh kejutan—coba jelajahi keempat gedung yang bisa dimasuki atau uji hoki memancing di Dermaga Barat!`,
      `Soal "${snippet}" ya, ${name}... Di Alun-Alun Kota ini banyak petualang membahas hal seru seperti itu. Jangan lupa mampir juga ke Kafe Mina di timur!`,
    ],
    penjaga_gerbang: [
      `Catatanku menerima masukanmu soal "${snippet}", ${name}. Sebagai penjaga Gerbang Metro Utara, aku pastikan Kota Eldoria tetap aman untuk semua penjelajah!`,
      `Hm, "${snippet}" ya, ${name}? Menarik sekali—kalau butuh info jalan kota atau dermaga, tanyakan saja padaku.`,
    ],
    pedagang: [
      `Haha, obrolan soal "${snippet}" cocok banget ditemani segelas kopi hangat di dalam Kafe Kopi Senja, ${name}!`,
      `Wah, menarik juga ya soal "${snippet}", ${name}! Setelah santai di kafe, coba deh memancing di dermaga pelabuhan—seru banget!`,
    ],
    petualang: [
      `"${snippet}"... pemikiran yang tajam, ${name}. Di tepi dermaga pelabuhan sambil menunggu pelampung bergoyang, hal-hal seperti itu sering terpikir olehku.`,
      `Menarik sekali menanyakan "${snippet}", ${name}! Coba lempar pancingmu di dermaga barat—siapa tahu hoki RNG-mu hari ini lagi tinggi!`,
    ],
    kasir_mart: [
      `Wah, seru juga bahasan soal "${snippet}", ${name}! Kalau butuh joran baru atau istirahat di Mart 24, pintuku selalu terbuka 24 jam!`,
      `Haha siap, ${name}! Sambil bahas "${snippet}", jangan lupa cek koleksi ikanmu di panel [I] Tas & Pancing ya!`,
    ],
  };

  return pick(genericPool[npc.id] || [`Menarik sekali, ${name}! Selamat menikmati Kota Eldoria.`], seed);
}

export async function generateNpcReply({ npcId, message, playerName, history = [] }) {
  const npc = getNpcById(npcId);
  if (!npc) {
    throw new Error('NPC tidak ditemukan.');
  }

  const trimmedMessage = String(message ?? '').trim().slice(0, 300);
  if (!trimmedMessage) {
    throw new Error('Pesan tidak boleh kosong.');
  }

  const safePlayerName = String(playerName ?? 'Petualang').trim().slice(0, 20) || 'Petualang';
  const client = getGeminiClient();

  if (client) {
    try {
      const recentHistory = Array.isArray(history) ? history.slice(-6) : [];
      const historyLines = recentHistory
        .filter((h) => h && typeof h.text === 'string' && (h.sender === 'player' || h.sender === 'npc'))
        .map((h) => `${h.sender === 'player' ? safePlayerName : npc.name}: ${h.text.slice(0, 220)}`)
        .join('\n');

      const promptInput = historyLines
        ? `Riwayat percakapan sebelumnya:\n${historyLines}\n\n${safePlayerName} berkata: "${trimmedMessage}"\nJawab sebagai ${npc.name} (${npc.role}) secara alami dan ringkas.`
        : `${safePlayerName} berkata: "${trimmedMessage}"\nJawab sebagai ${npc.name} (${npc.role}) secara alami dan ringkas.`;

      const interaction = await client.interactions.create({
        model: 'gemini-4-hydrogen',
        input: promptInput,
        system_instruction: npc.systemPrompt,
        generation_config: {
          max_output_tokens: 220,
        },
        store: false,
      });

      const replyText = interaction?.output_text?.trim();
      if (replyText) {
        return {
          reply: replyText,
          source: 'gemini',
          npcId: npc.id,
          npcName: npc.name,
          npcRole: npc.role,
        };
      }
    } catch (err) {
      console.warn(`[NPC Chat] Gemini API fallback triggered for ${npc.id}:`, err?.message || err);
    }
  }

  return {
    reply: generatePersonaFallback(npc, trimmedMessage, safePlayerName),
    source: 'persona',
    npcId: npc.id,
    npcName: npc.name,
    npcRole: npc.role,
  };
}

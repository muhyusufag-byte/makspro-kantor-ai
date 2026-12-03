/**
 * Kantor AI MAKSPRO: beberapa karyawan AI (staf.js) dalam satu aplikasi. Cloudflare Worker + file statis (folder public).
 *
 * POST /api  header x-key = APP_PASSWORD
 *   {op:'info'}                                          -> {ok, asof, staf:[profil publik]}
 *   {op:'ask', staf, q, history:[{r:'u'|'a', t}]}        -> {ok, a, cut}
 *   {op:'grup', staf, topik, log:[{s:'owner'|id, t}], tahap:'diskusi'|'kesimpulan'} -> {ok, a, cut}  (Ruang Rapat)
 *   {op:'mm', tahap:'rencana'|'kerja'|'sintesis', tujuan, ...}  -> Master Mind (orkestrator): rencana JSON, kerja satu karyawan, hasil akhir
 *   {op:'mem'} -> {ok, notes}   {op:'memadd', t, kat, oleh} / {op:'memedit', id, t, kat} / {op:'memdel', id} -> {ok, notes}
 *     Ingatan bersama: catatan yang ikut dibaca semua karyawan (Durable Object MEM, kelas Ingatan).
 *
 * Variabel (Cloudflare › Workers & Pages › makspro-kantor-ai › Settings › Variables and Secrets):
 *   APP_PASSWORD       wajib (Secret): password untuk masuk ke aplikasi
 *   AI_PROVIDER        opsional: "cloudflare" (bawaan, Workers AI gratis lewat binding AI) atau "anthropic"
 *   AI_MODEL_CF        opsional, bawaan @cf/google/gemma-4-26b-a4b-it
 *   ANTHROPIC_API_KEY  wajib bila AI_PROVIDER=anthropic (Secret); AI_MODEL opsional, bawaan claude-opus-5-5
 *   AI_DAILY_LIMIT     opsional: batas pertanyaan per karyawan per hari, bawaan 50
 * AI_TEST_URL hanya untuk uji lokal (tiruan Workers AI dan Claude API).
 */
import { DurableObject } from 'cloudflare:workers';
import { STAF, ASOF, systemFor, publicStaf } from './staf.js';
import { parsePlan } from './rencana.js';

const MAX_Q = 3000, MAX_TURNS = 6, MAX_TURN_LEN = 4000;
const CF_MODEL = '@cf/google/gemma-4-26b-a4b-it';


const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});
const str = (v, max) => String(v == null ? '' : v).slice(0, max);
const clean = (v) => String(v || '').trim().replace(/^["'`]+|["'`]+$/g, '').trim();

/* perbandingan password tanpa bocor lewat waktu */
function same(a, b) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] || 0) ^ (y[i] || 0);
  return d === 0;
}

/* batas salah password (8x / 15 menit per IP) dan batas pertanyaan harian; perkiraan per instance Worker */
const FAIL = new Map(), USE = new Map();
function locked(ip) { const e = FAIL.get(ip); return e && e.n >= 8 && Date.now() - e.t < 15 * 60e3; }
function failed(ip) {
  if (FAIL.size > 5000) FAIL.clear();
  const e = FAIL.get(ip);
  if (!e || Date.now() - e.t > 15 * 60e3) FAIL.set(ip, { n: 1, t: Date.now() }); else e.n++;
}
function overLimit(who, limit) {
  const k = new Date().toISOString().slice(0, 10) + '|' + who;
  if (USE.size > 500) USE.clear();
  const n = (USE.get(k) || 0) + 1;
  if (n > limit) return true;
  USE.set(k, n);
  return false;
}

function workersAi(env) {
  if (env.AI && typeof env.AI.run === 'function') return env.AI;
  const u = clean(env.AI_TEST_URL);
  if (!u) return null;
  return {
    async run(model, input) {
      const r = await fetch(u.replace(/\/$/, '') + '/run/' + model, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((j && j.error) || 'HTTP ' + r.status);
      return j;
    },
  };
}

/** tanggal hari ini di WIB, mis. "Kamis, 3 Desember 2026" (dipakai karyawan untuk menyusun jadwal) */
function todayWIB() {
  try { return new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()); }
  catch { return new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); }
}

/** cek penyedia AI; mengembalikan {cfAi, provider, key} atau {err: Response} */
function aiSetup(env) {
  const cfAi = workersAi(env);
  const provider = clean(env.AI_PROVIDER).toLowerCase() || (cfAi ? 'cloudflare' : 'anthropic');
  const key = clean(env.ANTHROPIC_API_KEY);
  if (provider === 'cloudflare' && !cfAi) return { err: json({ ok: false, error: 'AI belum aktif: binding Workers AI ("AI") belum tersedia.' }, 503) };
  if (provider !== 'cloudflare' && !key) return { err: json({ ok: false, error: 'AI belum aktif: isi ANTHROPIC_API_KEY di pengaturan Cloudflare.' }, 503) };
  return { cfAi, provider, key };
}

/** kirim ke AI; mengembalikan Response {ok, a, cut} atau error */
async function runModel(env, ai, SYSTEM, messages, maxTok, who) {
  if (ai.provider === 'cloudflare') {
    let out;
    try {
      out = await ai.cfAi.run(clean(env.AI_MODEL_CF) || CF_MODEL, {
        messages: [{ role: 'system', content: SYSTEM }].concat(messages),
        max_tokens: Math.min(maxTok, 2048), temperature: 0.3, chat_template_kwargs: { enable_thinking: false },
      });
    } catch (err) {
      const m = String((err && err.message) || err || '');
      if (/neuron|daily|quota|limit|3036/i.test(m)) return json({ ok: false, error: 'Jatah AI gratis harian dari Cloudflare sudah habis. Coba lagi besok.' }, 429);
      return json({ ok: false, error: 'Layanan AI Cloudflare sedang bermasalah: ' + str(m, 160) + '. Coba lagi nanti.' }, 502);
    }
    const ch = out && Array.isArray(out.choices) ? out.choices[0] : null;
    let text = ch ? (ch.message || {}).content : out && out.response;
    if (Array.isArray(text)) text = text.map((p) => (p && p.text) || '').join('');
    text = String(text || '').trim();
    if (!text) return json({ ok: false, error: who + ' tidak memberi jawaban. Coba lagi.' }, 502);
    return json({ ok: true, a: text, cut: ch ? ch.finish_reason === 'length' : false });
  }

  /* Claude API (tanpa SDK, cukup fetch) */
  const base = (clean(env.ANTHROPIC_BASE_URL) || 'https://api.anthropic.com').replace(/\/$/, '');
  let r;
  try {
    r = await fetch(base + '/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': ai.key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: clean(env.AI_MODEL) || 'claude-opus-5-5', max_tokens: maxTok, system: SYSTEM, messages }),
    });
  } catch {
    return json({ ok: false, error: 'Tidak bisa menghubungi layanan AI. Coba lagi nanti.' }, 502);
  }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 || r.status === 403) return json({ ok: false, error: 'Kunci API AI ditolak. Periksa ANTHROPIC_API_KEY di Cloudflare.' }, 502);
  if (r.status === 429) return json({ ok: false, error: 'Layanan AI sedang ramai. Coba lagi sebentar lagi.' }, 429);
  if (!r.ok) return json({ ok: false, error: 'Layanan AI sedang bermasalah (kode ' + r.status + '). Coba lagi nanti.' }, 502);
  if (j.stop_reason === 'refusal') return json({ ok: false, error: who + ' tidak dapat menjawab permintaan ini. Coba ubah kalimatnya.' });
  const text = (Array.isArray(j.content) ? j.content : []).filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
  if (!text) return json({ ok: false, error: who + ' tidak memberi jawaban. Coba lagi.' }, 502);
  return json({ ok: true, a: text, cut: j.stop_reason === 'max_tokens' });
}

function findStaf(id) { return STAF.find((x) => x.id === String(id || '')); }
function dailyLimit(env) { return Math.max(1, parseInt(env.AI_DAILY_LIMIT, 10) || 50); }

/* ---- Ingatan bersama (Durable Object, satu untuk seluruh kantor) ---- */
const MEM_MAX = 100, MEM_LEN = 500, MEM_PROMPT = 6000;
const KAT = { keputusan: 'Keputusan', target: 'Target', info: 'Info bisnis (internal)', pelanggan: 'Boleh disampaikan ke pelanggan' };

export class Ingatan extends DurableObject {
  async list() { return (await this.ctx.storage.get('notes')) || []; }
  async put(notes) { await this.ctx.storage.put('notes', notes); return notes; }
  async add(items) {
    const notes = await this.list();
    if (notes.length + items.length > MEM_MAX) return { err: 'Ingatan penuh (maksimal ' + MEM_MAX + ' catatan). Hapus catatan lama dulu.' };
    for (const n of items) notes.unshift(n);
    return { notes: await this.put(notes) };
  }
  async edit(id, t, kat) {
    const notes = await this.list();
    const n = notes.find((x) => x.id === id);
    if (!n) return { err: 'Catatan tidak ditemukan.' };
    n.t = t; if (kat) n.kat = kat; n.ubah = Date.now();
    return { notes: await this.put(notes) };
  }
  async del(id) { return { notes: await this.put((await this.list()).filter((x) => x.id !== id)) }; }
}

function memStub(env) { return env.MEM ? env.MEM.get(env.MEM.idFromName('kantor')) : null; }
async function memList(env) { const s = memStub(env); if (!s) return []; try { return await s.list(); } catch { return []; } }
const tglPendek = (ms) => new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(ms));

/** teks ingatan untuk prompt; karyawan dengan ingatan:'pelanggan' hanya mendapat catatan yang boleh disampaikan ke pelanggan */
async function memPrompt(env, st) {
  let notes = await memList(env);
  if (st.ingatan === 'pelanggan') notes = notes.filter((n) => n.kat === 'pelanggan');
  if (!notes.length) return '';
  const lines = [];
  let total = 0, skip = 0;
  for (const n of notes) {
    const who = n.oleh === 'pemilik' ? 'pemilik' : n.oleh === 'rapat' ? 'hasil rapat' : ((STAF.find((x) => x.id === n.oleh) || {}).nama || 'tim');
    const line = '- [' + (KAT[n.kat] || 'Catatan') + ', ' + tglPendek(n.tgl) + ', dari ' + who + '] ' + n.t;
    if (total + line.length > MEM_PROMPT) { skip++; continue; }
    lines.push(line); total += line.length;
  }
  return 'INGATAN BERSAMA (catatan tim, terbaru di atas' + (skip ? '; ' + skip + ' catatan lama tidak dimuat' : '') + '):\n' + lines.join('\n') + '\n\n';
}

async function mem(env, body) {
  const s = memStub(env);
  if (!s) return json({ ok: false, error: 'Ingatan bersama belum aktif (binding MEM belum ada). Deploy ulang dari repo.' }, 503);
  const op = body.op;
  const kat = KAT[body.kat] ? body.kat : 'info';
  let r;
  if (op === 'mem') return json({ ok: true, notes: await s.list(), kat: KAT, max: MEM_MAX });
  if (op === 'memadd') {
    const list = (Array.isArray(body.items) ? body.items : [{ t: body.t, kat: body.kat }]).slice(0, 10);
    const oleh = body.oleh === 'rapat' ? 'rapat' : STAF.some((x) => x.id === body.oleh) ? body.oleh : 'pemilik';
    const items = list.map((x) => ({ id: crypto.randomUUID().slice(0, 12), t: str(x && x.t, MEM_LEN).trim(), kat: KAT[x && x.kat] ? x.kat : kat, oleh, tgl: Date.now() })).filter((x) => x.t);
    if (!items.length) return json({ ok: false, error: 'Tulis isi catatan dulu.' }, 400);
    r = await s.add(items);
  } else if (op === 'memedit') {
    const t = str(body.t, MEM_LEN).trim();
    if (!t) return json({ ok: false, error: 'Isi catatan tidak boleh kosong.' }, 400);
    r = await s.edit(String(body.id || ''), t, KAT[body.kat] ? body.kat : '');
  } else if (op === 'memdel') {
    r = await s.del(String(body.id || ''));
  } else return json({ ok: false, error: 'Perintah tidak dikenal.' }, 400);
  if (r.err) return json({ ok: false, error: r.err }, 400);
  return json({ ok: true, notes: r.notes, kat: KAT, max: MEM_MAX });
}

async function ask(env, body) {
  const st = findStaf(body.staf);
  if (!st) return json({ ok: false, error: 'Karyawan tidak ditemukan.' }, 400);
  const ai = aiSetup(env);
  if (ai.err) return ai.err;
  const q = str(body.q, MAX_Q).trim();
  if (!q) return json({ ok: false, error: 'Tulis pertanyaan dulu.' }, 400);
  const limit = dailyLimit(env);
  if (overLimit(st.id, limit)) return json({ ok: false, error: 'Batas ' + limit + ' pertanyaan per hari untuk ' + st.nama + ' sudah tercapai. Coba lagi besok.' }, 429);

  const hist = (Array.isArray(body.history) ? body.history : []).filter((m) => m && (m.r === 'u' || m.r === 'a') && m.t).slice(-MAX_TURNS);
  while (hist.length && hist[0].r !== 'u') hist.shift();
  const turns = hist.map((m) => ({ role: m.r === 'u' ? 'user' : 'assistant', content: str(m.t, MAX_TURN_LEN) }));
  turns.push({ role: 'user', content: q });
  const messages = [{ role: 'user', content: 'HARI INI: ' + todayWIB() + '\n\n' + (await memPrompt(env, st)) + 'BAHAN (per ' + ASOF + '):\n' + st.pengetahuan + '\nPERTANYAAN:\n' + turns.shift().content }];
  for (const m of turns) {
    const last = messages[messages.length - 1];
    if (last.role === m.role) last.content += '\n\n' + m.content; else messages.push(m);
  }
  return runModel(env, ai, systemFor(st), messages, 8000, st.nama);
}

/* ---- Ruang Rapat: diskusi bergiliran seluruh karyawan ---- */
const GRUP_LOG_MAX = 16000, GRUP_ITEM_MAX = 3000;

function transkrip(log) {
  const lines = [];
  let total = 0;
  for (let i = log.length - 1; i >= 0; i--) {
    const m = log[i];
    const who = m.s === 'owner' ? 'Pemilik MAKSPRO' : (findStaf(m.s) ? findStaf(m.s).nama + ' (' + findStaf(m.s).jabatan + ')' : null);
    if (!who) continue;
    const line = who + ': ' + str(m.t, GRUP_ITEM_MAX);
    if (total + line.length > GRUP_LOG_MAX) { lines.unshift('[bagian awal rapat dipotong]'); break; }
    lines.unshift(line);
    total += line.length;
  }
  return lines.join('\n\n');
}

async function grup(env, body) {
  const st = findStaf(body.staf);
  if (!st) return json({ ok: false, error: 'Karyawan tidak ditemukan.' }, 400);
  const topik = str(body.topik, MAX_Q).trim();
  if (!topik) return json({ ok: false, error: 'Tulis topik rapat dulu.' }, 400);
  const tutup = body.tahap === 'kesimpulan';
  const ai = aiSetup(env);
  if (ai.err) return ai.err;
  const limit = dailyLimit(env);
  if (overLimit(st.id, limit)) return json({ ok: false, error: 'Batas ' + limit + ' permintaan per hari untuk ' + st.nama + ' sudah tercapai. Coba lagi besok.' }, 429);
  const log = (Array.isArray(body.log) ? body.log : []).filter((m) => m && typeof m.t === 'string' && m.t.trim()).slice(-40);
  const peserta = STAF.filter((s) => s.id !== 'mastermind').map((s) => '- ' + s.nama + ' (' + s.jabatan + ')').join('\n');
  const tugas = tutup
    ? 'Sekarang giliran Anda, ' + st.nama + ', sebagai PEMIMPIN RAPAT untuk MENUTUP diskusi. Tulis hasil rapat dengan bagian (judul bagian cukup ditulis **tebal**):\n'
      + '**Ringkasan masalah** (2-3 kalimat), **Pendapat tim** (satu poin per karyawan, termasuk perbedaan pendapat), **Solusi yang disepakati** (pilih yang terbaik dan beri alasannya), '
      + '**Rencana tindakan** (poin "tugas – penanggung jawab – tanggal selesai"; tugas karyawan AI disertai permintaan siap tempel dengan awalan "Tempel ke <nama>:"), '
      + '**Keputusan yang dibutuhkan dari pemilik** (paling banyak 3), dan terakhir **Untuk diingat** (paling banyak 5 poin berawalan "-": keputusan atau fakta penting dari rapat ini, masing-masing satu kalimat yang tetap jelas bila dibaca tanpa transkrip).'
    : 'Sekarang giliran Anda, ' + st.nama + ', berbicara di rapat.';
  const SYSTEM = systemFor(st) + `

MODE RAPAT TIM: Anda sedang ikut rapat di grup chat bersama seluruh karyawan AI Kantor AI MAKSPRO dan pemilik.
- Bicara sebagai diri Anda dari sudut pandang jabatan Anda (bukan menulis balasan untuk pelanggan, kecuali diminta).
- Tanggapi pendapat rekan yang sudah bicara: sebut namanya, setujui atau bantah dengan alasan, lalu tambahkan hal baru. Jangan mengulang yang sudah disampaikan.
- Bila pemilik menambahkan arahan di tengah rapat, utamakan arahan itu.
${tutup ? '- Anda menutup rapat: tulis lengkap tetapi padat.' : '- Singkat: paling banyak sekitar 150 kata. Tanpa salam pembuka. Akhiri dengan satu usulan konkret dari bidang Anda.'}
- Peserta rapat:
${peserta}`;
  const content = 'HARI INI: ' + todayWIB() + '\n\n' + (await memPrompt(env, st)) + 'BAHAN ANDA (per ' + ASOF + '):\n' + (st.pengetahuan || '(tidak ada)')
    + '\n\nTOPIK RAPAT DARI PEMILIK:\n' + topik
    + '\n\nTRANSKRIP RAPAT SEJAUH INI:\n' + (transkrip(log) || '(belum ada yang bicara; Anda yang pertama)')
    + '\n\nPERTANYAAN:\n' + tugas;
  return runModel(env, ai, SYSTEM, [{ role: 'user', content }], tutup ? 6000 : 1500, st.nama);
}

/* ---- Master Mind: rencana -> kerja per karyawan -> hasil akhir (diatur bergiliran oleh aplikasi) ---- */
const MM_HASIL_MAX = 3500;
function hasilTeks(hasil) {
  return (Array.isArray(hasil) ? hasil : []).slice(0, 8).map((h, i) => {
    const s = findStaf(h && h.staf);
    return 'Langkah ' + (i + 1) + ' – ' + (s ? s.nama : 'karyawan') + '\nTugas: ' + str(h && h.tugas, 600) + '\nHasil:\n' + str(h && h.t, MM_HASIL_MAX);
  }).join('\n\n---\n\n');
}
async function textOf(res) { const j = await res.clone().json().catch(() => ({})); return j.ok ? j.a : null; }

async function mm(env, body) {
  const boss = findStaf('mastermind');
  if (!boss) return json({ ok: false, error: 'Master Mind tidak ditemukan.' }, 400);
  const tujuan = str(body.tujuan, MAX_Q).trim();
  if (!tujuan) return json({ ok: false, error: 'Tulis tujuan atau proyek dulu.' }, 400);
  const ai = aiSetup(env);
  if (ai.err) return ai.err;
  const limit = dailyLimit(env);
  const hari = 'HARI INI: ' + todayWIB() + '\n\n';
  const sebelumnya = str(body.sebelumnya, 6000).trim();
  const tim = STAF.filter((s) => s !== boss).map((s) => ({ id: s.id, nama: s.nama }));

  if (body.tahap === 'rencana') {
    if (overLimit(boss.id, limit)) return json({ ok: false, error: 'Batas ' + limit + ' permintaan per hari untuk Master Mind sudah tercapai. Coba lagi besok.' }, 429);
    const content = hari + (await memPrompt(env, boss)) + 'BAHAN (per ' + ASOF + '):\n' + boss.pengetahuan
      + '\n\nTUJUAN DARI PEMILIK:\n' + tujuan
      + (sebelumnya ? '\n\nHASIL AKHIR SEBELUMNYA (pemilik mungkin meminta revisi atas hasil ini):\n' + sebelumnya : '')
      + '\n\nPERTANYAAN:\nSusun rencana kerja. Balas HANYA dengan JSON valid tanpa teks lain, dengan bentuk:\n'
      + '{"ringkas":"1-3 kalimat: pemahaman Anda atas tujuan dan hasil akhir yang akan diserahkan","langkah":[{"staf":"id karyawan","tugas":"instruksi lengkap dan mandiri untuk karyawan itu"}]}\n'
      + 'Aturan: 2 sampai 5 langkah, urutkan agar langkah berikutnya bisa memakai hasil langkah sebelumnya, pakai hanya id: ' + tim.map((x) => x.id).join(', ')
      + '. Tulis tugas yang jelas (apa yang dibuat, untuk siapa, berapa banyak). Bila pemilik hanya meminta revisi kecil, cukup 1-2 langkah.';
    let res = await runModel(env, ai, systemFor(boss), [{ role: 'user', content }], 2000, boss.nama);
    let txt = await textOf(res);
    if (txt == null) return res;
    let plan = parsePlan(txt, tim);
    if (!plan) {
      res = await runModel(env, ai, systemFor(boss), [{ role: 'user', content }, { role: 'assistant', content: str(txt, 2000) },
        { role: 'user', content: 'Jawaban tadi bukan JSON yang valid. Ulangi HANYA dengan JSON sesuai bentuk yang diminta.' }], 2000, boss.nama);
      txt = await textOf(res);
      if (txt == null) return res;
      plan = parsePlan(txt, tim);
    }
    if (!plan) return json({ ok: false, error: 'Master Mind belum berhasil menyusun rencana. Coba lagi atau perjelas tujuannya.' }, 502);
    return json({ ok: true, rencana: plan });
  }

  if (body.tahap === 'kerja') {
    const st = findStaf(body.staf);
    if (!st || st === boss) return json({ ok: false, error: 'Karyawan tidak ditemukan.' }, 400);
    const tugas = str(body.tugas, 1500).trim();
    if (!tugas) return json({ ok: false, error: 'Tugas kosong.' }, 400);
    if (overLimit(st.id, limit)) return json({ ok: false, error: 'Batas ' + limit + ' permintaan per hari untuk ' + st.nama + ' sudah tercapai. Coba lagi besok.' }, 429);
    const SYSTEM = systemFor(st) + `

MODE TUGAS DARI MASTER MIND: Master Mind (orkestrator tim) membagi tujuan pemilik menjadi beberapa langkah dan memberi Anda satu langkah.
- Kerjakan tugas Anda sampai tuntas dan siap pakai; jangan bertanya balik. Bila informasi kurang, buat asumsi yang masuk akal dan tandai [asumsi].
- Pakai dan sesuaikan diri dengan hasil rekan di langkah sebelumnya; jangan mengulang pekerjaan mereka.
- Fokus pada bidang Anda. Hasil Anda akan disatukan Master Mind dengan hasil rekan lain.`;
    const prev = hasilTeks(body.hasil);
    const content = hari + (await memPrompt(env, st)) + 'BAHAN (per ' + ASOF + '):\n' + (st.pengetahuan || '(tidak ada)')
      + '\n\nTUJUAN PEMILIK:\n' + tujuan + '\n\nHASIL REKAN DI LANGKAH SEBELUMNYA:\n' + (prev || '(belum ada; Anda yang pertama)')
      + '\n\nPERTANYAAN:\n' + tugas;
    return runModel(env, ai, SYSTEM, [{ role: 'user', content }], 4000, st.nama);
  }

  if (body.tahap === 'sintesis') {
    if (overLimit(boss.id, limit)) return json({ ok: false, error: 'Batas ' + limit + ' permintaan per hari untuk Master Mind sudah tercapai. Coba lagi besok.' }, 429);
    const r = body.rencana && typeof body.rencana === 'object' ? body.rencana : {};
    const content = hari + (await memPrompt(env, boss)) + 'BAHAN (per ' + ASOF + '):\n' + boss.pengetahuan
      + '\n\nTUJUAN DARI PEMILIK:\n' + tujuan + '\n\nRENCANA ANDA:\n' + str(r.ringkas, 1500)
      + (sebelumnya ? '\n\nHASIL AKHIR SEBELUMNYA:\n' + sebelumnya : '')
      + '\n\nHASIL KERJA TIM:\n' + (hasilTeks(body.hasil) || '(tidak ada langkah; jawab langsung dari bahan)')
      + '\n\nPERTANYAAN:\nSatukan semuanya menjadi HASIL AKHIR untuk pemilik dengan bagian (judul bagian cukup **tebal**): '
      + '**Ringkasan** (2-4 kalimat), **Hasil utama** (paket gabungan siap pakai: susun rapi per bagian, ambil versi terbaik, buang yang tumpang tindih, sebutkan bila ada yang bertentangan dan pilihan Anda), '
      + '**Langkah berikutnya untuk pemilik** (berurutan, dengan tanggal), dan terakhir **Untuk diingat** (paling banyak 5 poin berawalan "-": keputusan atau fakta penting, satu kalimat jelas per poin).';
    return runModel(env, ai, systemFor(boss), [{ role: 'user', content }], 8000, boss.nama);
  }
  return json({ ok: false, error: 'Tahap tidak dikenal.' }, 400);
}

async function api(request, env) {
  if (request.method !== 'POST') return json({ ok: false, error: 'Method tidak didukung' }, 405);
  const pass = clean(env.APP_PASSWORD);
  if (!pass) return json({ ok: false, error: 'APP_PASSWORD belum diatur di Cloudflare (Settings › Variables and Secrets).', nopass: true }, 503);
  const ip = request.headers.get('cf-connecting-ip') || 'lokal';
  if (locked(ip)) return json({ ok: false, error: 'Terlalu banyak percobaan salah. Coba lagi 15 menit lagi.' }, 429);
  const k = clean(request.headers.get('x-key'));
  if (!k || !same(k, pass)) { if (k) failed(ip); return json({ ok: false, error: 'Password salah.' }, 401); }
  let body;
  try { body = await request.json(); } catch { body = null; }
  if (!body || typeof body !== 'object') return json({ ok: false, error: 'Body harus JSON' }, 400);
  if (body.op === 'info') return json({ ok: true, asof: ASOF, staf: publicStaf() });
  if (body.op === 'ask') return ask(env, body);
  if (body.op === 'grup') return grup(env, body);
  if (body.op === 'mm') return mm(env, body);
  if (/^mem(add|edit|del)?$/.test(String(body.op))) return mem(env, body);
  return json({ ok: false, error: 'Perintah tidak dikenal.' }, 400);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname === '/api/') return api(request, env);
    return env.ASSETS.fetch(request); // header keamanan halaman: public/_headers
  },
};

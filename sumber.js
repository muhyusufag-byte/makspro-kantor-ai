/**
 * Sumber info terkini untuk Daftar Tugas: berita (Google News RSS per topik) dan tautan pilihan pemilik
 * (RSS/Atom atau halaman web biasa). Diambil oleh Worker saat tugas dijalankan; AI sendiri tidak membuka internet.
 */
const UA = 'Mozilla/5.0 (compatible; KantorAI-MAKSPRO/1.0)';
const MAX_TOPIK = 3, MAX_URL = 5, MAX_ITEM = 8, MAX_HALAMAN = 3500, MAX_TOTAL = 14000, MAX_UNDUH = 400000;

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
function dec(s) {
  return String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
      if (e[0] === '#') { const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''; }
      return ENT[e.toLowerCase()] != null ? ENT[e.toLowerCase()] : m;
    });
}
export function teksHtml(html) {
  return dec(String(html || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<(script|style|noscript|svg|head|nav|footer|form)[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(br|\/p|\/div|\/li|\/h\d|\/tr)[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' '))
    .replace(/[ \t ]+/g, ' ').replace(/\s*\n\s*/g, '\n').replace(/\n{2,}/g, '\n').trim();
}
const tag = (s, n) => { const m = s.match(new RegExp('<' + n + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + n + '>', 'i')); return m ? m[1] : ''; };
function tglWIB(s) {
  const t = Date.parse(dec(s).trim());
  if (!isFinite(t)) return '';
  return new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(t));
}

/** daftar berita dari RSS/Atom */
export function bacaFeed(xml, max = MAX_ITEM) {
  const blok = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  return blok.slice(0, max).map((b) => {
    const judul = teksHtml(tag(b, 'title'));
    let link = dec(tag(b, 'link')).trim();
    if (!link) { const m = b.match(/<link[^>]*href="([^"]+)"/i); link = m ? dec(m[1]) : ''; }
    const sumber = teksHtml(tag(b, 'source'));
    const tgl = tglWIB(tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date'));
    let isi = teksHtml(dec(tag(b, 'description') || tag(b, 'summary') || tag(b, 'content')));
    if (isi.startsWith(judul)) isi = isi.slice(judul.length).trim();
    if (isi.length < 40 && judul.includes(isi)) isi = ''; // Google News: deskripsi hanya mengulang judul
    return { judul, link, sumber, tgl, isi: isi.slice(0, 300) };
  }).filter((x) => x.judul);
}

export const urlBerita = (q) => 'https://news.google.com/rss/search?q=' + encodeURIComponent(q + ' when:3d') + '&hl=id&gl=ID&ceid=ID:id';

async function unduh(url, fetchFn) {
  const r = await fetchFn(url, { headers: { 'user-agent': UA, accept: 'application/rss+xml, application/xml, text/html;q=0.9, */*;q=0.5' }, redirect: 'follow', signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const t = await r.text();
  return { teks: t.slice(0, MAX_UNDUH), jenis: r.headers.get('content-type') || '' };
}
const host = (u) => { try { return new URL(u).hostname; } catch { return u; } };

/** daftar topik & tautan yang valid dari isian pemilik */
export function rapikanSumber(topik, urls) {
  const t = String(topik || '').split(/[,;\n]/).map((x) => x.trim().slice(0, 80)).filter(Boolean).slice(0, MAX_TOPIK);
  const u = (Array.isArray(urls) ? urls : String(urls || '').split(/\s+/)).map((x) => String(x).trim())
    .filter((x) => /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(x) && x.length <= 400).slice(0, MAX_URL);
  return { topik: t.join(', '), urls: [...new Set(u)] };
}

/** ambil semua sumber; mengembalikan {teks, daftar:[{judul,url}], gagal:[host]} */
export async function ambilSumber({ topik, urls }, fetchFn = fetch) {
  const bagian = [], daftar = [], gagal = [];
  const tps = String(topik || '').split(',').map((x) => x.trim()).filter(Boolean).slice(0, MAX_TOPIK);
  const kerja = tps.map((q) => ({ q, url: urlBerita(q) })).concat((urls || []).slice(0, MAX_URL).map((url) => ({ url })));
  const hasil = await Promise.all(kerja.map((k) => unduh(k.url, fetchFn).then((r) => ({ k, r }), (e) => ({ k, e }))));
  for (const { k, r, e } of hasil) {
    if (e) { gagal.push(k.q ? 'berita "' + k.q + '"' : host(k.url)); continue; }
    const feed = /xml|rss|atom/i.test(r.jenis) || /^\s*(<\?xml|<rss|<feed)/i.test(r.teks);
    if (feed) {
      const items = bacaFeed(r.teks);
      if (!items.length) { gagal.push(k.q ? 'berita "' + k.q + '" (kosong)' : host(k.url) + ' (kosong)'); continue; }
      bagian.push((k.q ? 'Berita terbaru tentang "' + k.q + '" (Google News, 3 hari terakhir):' : 'Feed ' + host(k.url) + ':') + '\n'
        + items.map((x) => '- [' + (x.sumber || host(x.link || k.url)) + (x.tgl ? ', ' + x.tgl : '') + '] ' + x.judul + (x.isi ? ': ' + x.isi : '')).join('\n'));
      items.slice(0, 3).forEach((x) => daftar.push({ judul: x.judul, url: x.link }));
    } else {
      const judul = teksHtml(tag(r.teks, 'title')).slice(0, 150) || host(k.url);
      const isi = teksHtml(r.teks).slice(0, MAX_HALAMAN);
      if (!isi) { gagal.push(host(k.url) + ' (kosong)'); continue; }
      bagian.push('Halaman ' + host(k.url) + ' - "' + judul + '":\n' + isi);
      daftar.push({ judul, url: k.url });
    }
  }
  let teks = bagian.join('\n\n');
  if (teks.length > MAX_TOTAL) teks = teks.slice(0, MAX_TOTAL) + '\n(dipotong)';
  return { teks, daftar: daftar.slice(0, 12), gagal };
}

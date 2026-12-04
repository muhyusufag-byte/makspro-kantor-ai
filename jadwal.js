/**
 * Jadwal Daftar Tugas (zona WIB, UTC+7, tanpa musim panas).
 * jadwal = { tipe: 'sekali', tgl: 'YYYY-MM-DD', jam: 'HH:MM' }
 *        | { tipe: 'harian', jam }
 *        | { tipe: 'mingguan', hari: [0..6] (0 = Minggu), jam }
 *        | { tipe: 'bulanan', tanggal: 1..28, jam }
 */
const WIB = 7 * 3600e3;
export const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

/** rapikan & periksa jadwal dari aplikasi; mengembalikan jadwal bersih atau {err} */
export function cekJadwal(j, now = Date.now()) {
  if (!j || typeof j !== 'object') return { err: 'Jadwal belum diisi.' };
  const jam = String(j.jam || '').trim();
  const m = jam.match(/^([01]?\d|2[0-3])[:.]([0-5]\d)$/);
  if (!m) return { err: 'Jam belum benar (contoh 07:00).' };
  const out = { tipe: String(j.tipe), jam: m[1].padStart(2, '0') + ':' + m[2] };
  if (out.tipe === 'sekali') {
    const d = String(j.tgl || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!d) return { err: 'Pilih tanggalnya.' };
    out.tgl = d[0];
    if (nextRun(out, now) == null) return { err: 'Waktu itu sudah lewat. Pilih tanggal/jam yang akan datang.' };
  } else if (out.tipe === 'mingguan') {
    const h = [...new Set((Array.isArray(j.hari) ? j.hari : []).map(Number).filter((x) => x >= 0 && x <= 6))].sort();
    if (!h.length) return { err: 'Pilih minimal satu hari.' };
    out.hari = h;
  } else if (out.tipe === 'bulanan') {
    const t = parseInt(j.tanggal, 10);
    if (!(t >= 1 && t <= 28)) return { err: 'Tanggal bulanan harus 1 sampai 28.' };
    out.tanggal = t;
  } else if (out.tipe !== 'harian') return { err: 'Jenis jadwal tidak dikenal.' };
  return out;
}

/** waktu jalan berikutnya (ms) setelah `from`, atau null bila tidak ada lagi */
export function nextRun(j, from = Date.now()) {
  const [h, mi] = j.jam.split(':').map(Number);
  if (j.tipe === 'sekali') {
    const [y, mo, d] = j.tgl.split('-').map(Number);
    const t = Date.UTC(y, mo - 1, d, h, mi) - WIB;
    return t > from ? t : null;
  }
  const w = new Date(from + WIB);
  for (let k = 0; k <= 62; k++) {
    const t = Date.UTC(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate() + k, h, mi) - WIB;
    if (t <= from) continue;
    const x = new Date(t + WIB);
    if (j.tipe === 'mingguan' && !j.hari.includes(x.getUTCDay())) continue;
    if (j.tipe === 'bulanan' && x.getUTCDate() !== j.tanggal) continue;
    return t;
  }
  return null;
}

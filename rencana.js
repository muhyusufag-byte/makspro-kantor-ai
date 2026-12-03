/**
 * Membaca rencana kerja Master Mind dari jawaban AI (JSON {ringkas, langkah:[{staf, tugas}]}).
 * Dipisah dari worker.js supaya bisa diuji dengan Node biasa.
 * tim: [{id, nama}] karyawan yang boleh ditugaskan. Mengembalikan null bila jawaban tidak bisa dibaca.
 */
export function parsePlan(text, tim, maxLangkah = 6) {
  const s = String(text || '').replace(/```(?:json)?/gi, '');
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  let o;
  try { o = JSON.parse(s.slice(a, b + 1)); } catch { return null; }
  if (!o || typeof o !== 'object') return null;
  const idOf = (v) => {
    const k = String(v || '').trim().toLowerCase();
    const t = tim.find((x) => x.id === k || x.nama.toLowerCase() === k);
    return t ? t.id : null;
  };
  const langkah = (Array.isArray(o.langkah) ? o.langkah : [])
    .map((x) => ({ staf: idOf(x && x.staf), tugas: String((x && x.tugas) || '').trim().slice(0, 1500) }))
    .filter((x) => x.staf && x.tugas)
    .slice(0, maxLangkah);
  const ringkas = String(o.ringkas || '').trim().slice(0, 1500);
  if (!ringkas && !langkah.length) return null;
  return { ringkas, langkah };
}

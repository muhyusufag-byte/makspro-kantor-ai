/**
 * Notifikasi HP (Web Push) Kantor AI, tanpa layanan pihak ketiga (disalin dari MAKSPRO lib/push.js).
 * Kunci VAPID dibuat sekali oleh server dan disimpan di Durable Object Tugas; hanya kunci publiknya yang dikirim ke aplikasi.
 * Isi notifikasi dienkripsi (RFC 8291, aes128gcm) dan ditandatangani VAPID (RFC 8292) dengan WebCrypto.
 */
const te = new TextEncoder();
export const b64u = (buf) => {
  const a = new Uint8Array(buf); let s = '';
  for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
export const ub64 = (s) => {
  s = String(s || '').replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const b = atob(s), o = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i);
  return o;
};
const cat = (...parts) => {
  const n = parts.reduce((a, p) => a + p.length, 0), o = new Uint8Array(n); let i = 0;
  for (const p of parts) { o.set(p instanceof Uint8Array ? p : Uint8Array.from(p), i); i += p.length; }
  return o;
};
async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}

/** kunci VAPID baru: { pub: base64url titik publik 65 byte, jwk: kunci privat } */
export async function newVapid() {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { pub: b64u(await crypto.subtle.exportKey('raw', k.publicKey)), jwk: await crypto.subtle.exportKey('jwk', k.privateKey) };
}

async function vapidAuth(endpoint, v) {
  const aud = new URL(endpoint).origin;
  const h = b64u(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const p = b64u(te.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: v.asal || 'https://makspro-kantor-ai.workers.dev' })));
  const key = await crypto.subtle.importKey('jwk', v.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(h + '.' + p));
  return `vapid t=${h}.${p}.${b64u(sig)}, k=${v.pub}`;
}

/** enkripsi isi notifikasi untuk satu langganan (RFC 8291) */
export async function encryptPayload(sub, text) {
  const uaPub = ub64(sub.keys.p256dh), auth = ub64(sub.keys.auth);
  const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, as.privateKey, 256));
  const prkKey = await hmac(auth, shared);
  const ikm = (await hmac(prkKey, cat(te.encode('WebPush: info\0'), uaPub, asPub, [1]))).slice(0, 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(te.encode('Content-Encoding: aes128gcm\0'), [1]))).slice(0, 16);
  const nonce = (await hmac(prk, cat(te.encode('Content-Encoding: nonce\0'), [1]))).slice(0, 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(te.encode(text), [2])));
  const hdr = new Uint8Array(86);
  hdr.set(salt, 0); new DataView(hdr.buffer).setUint32(16, 4096); hdr[20] = 65; hdr.set(asPub, 21);
  return cat(hdr, ct);
}

/** kirim satu notifikasi; hasil = kode status HTTP (0 bila gagal terhubung) */
export async function sendPush(sub, msg, v) { // v = { pub, jwk, asal }
  try {
    if (!sub || !sub.endpoint || !/^https:\/\//.test(sub.endpoint) || !sub.keys) return 0;
    const body = await encryptPayload(sub, JSON.stringify(msg));
    const r = await fetch(sub.endpoint, {
      method: 'POST',
      headers: { TTL: '43200', Urgency: 'normal', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: await vapidAuth(sub.endpoint, v) },
      body,
    });
    return r.status;
  } catch { return 0; }
}


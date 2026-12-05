# Kantor AI MAKSPRO

Aplikasi **karyawan AI** untuk pemilik MAKSPRO, terpisah dari situs MAKSPRO: punya alamat, server, dan password sendiri.
Bisa dipasang di HP sebagai aplikasi (ikon hijau bergambar tim). Pilih karyawan, ketuk ikon tugas atau tulis permintaan sendiri.

```
HP / browser → Cloudflare Worker makspro-kantor-ai → Workers AI (gratis) atau Claude API
```

## Karyawan

| Karyawan | Jabatan | Tugas |
|---|---|---|
| 🧩 Master Mind | Orkestrator tim | Menerima tujuan/proyek, membagi langkah ke karyawan yang tepat, menjalankannya berurutan, lalu menyatukan hasilnya |
| 🔬 Analis R&D | Riset & pengembangan produk | Peluang bisnis digital, pesaing, pasar UMKM, regulasi, rencana pengembangan |
| 📣 Makspro | Staf pemasaran | Strategi promosi, target pasar, kampanye, materi penjualan, program afiliasi |
| 🤝 Cees | Customer service | Menyusun balasan untuk calon pelanggan (WhatsApp/DM/komentar) yang siap disalin |
| 🎬 Cooc | Content creator | Ide konten, caption, naskah video pendek, kalender konten, materi edukasi |
| 💰 Fintc | Analis keuangan | Arus kas, laba rugi, titik impas, unit ekonomi (CAC/LTV), anggaran promosi, proyeksi 12 bulan, skenario harga |
| 📅 Plano | Perencanaan & jadwal | Prioritas tugas, agenda harian, rencana mingguan/90 hari, pembagian tugas ke tim, agenda rapat |

Setiap permintaan dikirim bersama tanggal hari ini (WIB), sehingga jadwal Plano memakai tanggal yang benar.
Plano tidak bisa menyimpan jadwal atau mengirim pengingat: salin jadwalnya ke kalender HP / Google Calendar.
Fintc hanya menghitung dengan angka yang Anda tulis (atau dari Ingatan Bersama); angka yang belum ada ditandai [asumsi].
Cukup tulis angka total, tanpa nomor rekening atau gaji per orang.

## Fokus pembahasan & info terkini

Karyawan adalah ahli di bidangnya (riset, pemasaran, layanan pelanggan, konten, keuangan, perencanaan) untuk usaha atau topik apa pun, tidak hanya MAKSPRO.

- Di beranda pilih **Fokus pembahasan**: MAKSPRO, KOPI LABUAN, Umum, atau usaha/topik lain yang Anda tambahkan (maksimal 10 tambahan). Fokus juga bisa diganti di atas ruang chat.
- Setiap fokus punya **profil singkat** (jenis usaha, produk, harga, jam buka, target pelanggan, tantangan). Profil dibaca semua karyawan termasuk Cees, jadi jangan menulis password, nomor rekening, atau data pribadi.
- Fakta usaha hanya diambil dari profil, Ingatan Bersama, lampiran, atau tulisan Anda. Untuk MAKSPRO, fakta produk sudah dimuat otomatis.
- Riwayat chat dan tombol tugas cepat dipisah per fokus. Tugas di Daftar Tugas juga bisa diberi fokus.
- **Info terkini**: setiap fokus punya topik berita (Google News 3 hari terakhir) dan tautan sumber. Sistem mengambil berita lalu meringkasnya (poin + sumber + tanggal, ditambah dampak/peluang). Diperbarui dengan tombol 🔄 atau otomatis setiap pukul 06.00 WIB. Ringkasan ini ikut dibaca karyawan; bila sudah lebih dari 3 hari, karyawan diberi tahu bahwa info mungkin tidak terbaru.

## Lampiran, bicara, dan notifikasi

- **📎 Lampiran** (di setiap chat karyawan, Ruang Rapat, dan Master Mind): maksimal 3 file per pesan, masing-masing
  maks 6 MB. **PDF, Excel (xlsx/xls/ods), Word (docx/odt)** dibaca oleh Workers AI *toMarkdown*; **CSV/teks** dibaca
  langsung; **foto** (nota, laporan, tangkapan layar) disalin teks dan angkanya oleh model AI bergambar. Hasil bacaan
  (maks 60.000 huruf per file) dikirim bersama permintaan Anda; isi file tidak disimpan di server maupun di riwayat chat.
  Untuk data dashboard MAKSPRO (mis. KOPI LABUAN): unduh laporan Excel/PDF dari dashboard lalu lampirkan.
- **🎤 Bicara**: ketuk mikrofon lalu bicara; teks masuk ke kolom chat atau kolom Tugas. Memakai pengenal suara bawaan
  browser (di Chrome, suara diproses oleh Google). Izinkan mikrofon saat diminta.
- **🔔 Notifikasi HP**: di **Daftar Tugas**, ketuk **Aktifkan** (lalu **Kirim tes**). Setiap hasil tugas terjadwal yang selesai
  dikirim sebagai notifikasi; ketuk notifikasinya untuk membuka hasil. Di iPhone, pasang aplikasi ke Layar Utama dulu.
  Kunci notifikasi (VAPID) dibuat otomatis dan disimpan di Durable Object `Tugas`; tidak perlu mengisi apa pun.

## Daftar Tugas (karyawan bekerja sendiri sesuai jadwal)

Di beranda, ketuk **📋 Daftar Tugas → + Tugas**, lalu isi:
- **Tugas**: apa yang dikerjakan. Boleh di luar MAKSPRO (kondisi ekonomi, harga bahan, tren bisnis, pengetahuan umum).
- **Dikerjakan oleh**: pilih karyawan. Pilih **Master Mind** untuk pekerjaan besar: ia membagi langkah ke karyawan lain lalu menyatukan hasilnya.
- **Jadwal (WIB)**: sekali (tanggal + jam), setiap hari, setiap minggu (pilih harinya), atau setiap bulan (tanggal 1–28).
- **Materi yang dibutuhkan**: bentuk hasil yang Anda mau (jumlah poin, bagian, panjang, saran tindakan, dsb.).
- **Info terkini (opsional)**: topik berita (maks 3, pisahkan koma) yang diambil dari **Google News 3 hari terakhir** saat tugas
  dijalankan, dan/atau tautan sumber lain (maks 5: halaman berita, RSS, situs resmi).

Ketuk contoh siap pakai (📰 Ekonomi minggu ini, ☕ Harga bahan kafe, 📅 Rencana minggu, 🎬 Ide konten tren, 🧩 Laporan bulanan
tim) untuk mengisi formulir otomatis. Tugas berjalan di server Cloudflare walaupun aplikasi ditutup. Hasilnya masuk ke tab
**Hasil** (tanda "baru" di beranda), lengkap dengan daftar sumber yang dibaca, tombol Salin, 🔊 Dengar, dan 📌 Ingat.
**▶ Jalankan sekarang** untuk mencoba tanpa menunggu jadwal; **Jeda** untuk menghentikan sementara.

Fakta terkini hanya boleh diambil dari sumber yang dilampirkan (karyawan menyebut nama sumber dan tanggalnya). Untuk berita,
yang terbaca adalah **judul dan ringkasan** berita, bukan isi artikel lengkap; tambahkan tautan halaman tertentu bila perlu
isi lengkap. Bila sumber gagal diambil, karyawan menyebutkan bahwa kondisi terbaru belum bisa dipastikan. Maksimal 30 tugas
dan 60 hasil terakhir. Penyimpanannya Durable Object `Tugas` (binding `TUGAS`, alarm, paket gratis), dibuat otomatis saat
deploy. Setiap tugas memakai jatah AI harian yang sama dengan chat (`AI_DAILY_LIMIT`).

## Ingatan Bersama

Catatan yang **dibaca semua karyawan** di setiap chat dan rapat, tersimpan di server (bukan di HP), jadi tetap ada saat
ganti HP atau memulai chat baru. Buka **🧠 Ingatan Bersama** di beranda untuk menambah, mengubah, atau menghapus catatan.
Cara lain: ketuk **📌 Ingat** di bawah jawaban karyawan, atau **📌 Simpan … poin ke ingatan** di hasil rapat (bagian
"Untuk diingat" dari Plano). Tidak ada yang tersimpan tanpa Anda tekan tombolnya.

| Jenis | Dibaca oleh |
|---|---|
| Keputusan, Target, Info bisnis (internal) | Semua karyawan kecuali Cees |
| Boleh disampaikan ke pelanggan | Semua karyawan, termasuk Cees |

Maksimal 100 catatan × 500 huruf; yang terbaru diutamakan bila terlalu panjang untuk dibaca AI. Penyimpanannya Durable Object
Cloudflare `Ingatan` (binding `MEM`, paket gratis), dibuat otomatis saat deploy. Isinya ikut dikirim ke layanan AI, jadi jangan
menyimpan data pribadi (gaji, nomor HP, data pelanggan) atau password.

## Master Mind (orkestrator)

Buka **Master Mind**, tulis tujuan atau proyek (atau ketuk tugas siap pakai seperti **Kampanye Lengkap**). Alurnya:
1. **Rencana**: Master Mind memecah tujuan menjadi 2–5 langkah dan memilih karyawan untuk tiap langkah.
2. **Kerja**: karyawan mengerjakan langkahnya berurutan; setiap karyawan membaca hasil rekan di langkah sebelumnya.
3. **Hasil akhir**: Master Mind menyatukan semuanya (ringkasan, hasil utama siap pakai, langkah berikutnya untuk pemilik,
   dan "Untuk diingat" yang bisa disimpan ke Ingatan Bersama).

Tulis revisi (mis. "buat lebih singkat") dan Master Mind mengulang dengan memakai hasil akhir sebelumnya. Tombol **Hentikan**
berhenti setelah langkah yang sedang berjalan. Bedanya dengan Ruang Rapat: rapat = semua karyawan **berdiskusi** mencari
solusi; Master Mind = karyawan **mengerjakan** bagian masing-masing sampai jadi satu paket. Rencana dibaca dari JSON di
`rencana.js`. Satu tugas memakai 2 jatah Master Mind + 1 jatah tiap karyawan yang ditugaskan.

## Suara (hasil rapat bisa didengarkan)

Di **Ruang Rapat** dan **Master Mind** ada baris suara di atas chat:
- **▶ Dengarkan rapat**: membacakan putaran rapat terakhir berurutan. Setiap karyawan disebut namanya dulu, lalu
  pendapatnya; hasil rapat Plano dibaca terakhir. Di Master Mind, tombolnya **▶ Dengarkan hasil** (hasil akhir saja).
- **Bacakan otomatis**: setiap karyawan langsung dibacakan begitu selesai berbicara, jadi rapat bisa didengarkan
  sambil melihat Kantor 3D atau sambil mengerjakan hal lain.
- **1× / 1,2× / 1,4× / 0,9×**: kecepatan suara.

Setiap jawaban karyawan juga punya tombol **🔊 Dengar**. Tiap karyawan diberi nada suara yang sedikit berbeda.
Suara dibuat oleh mesin suara bawaan HP/browser (gratis, tanpa biaya server). Di Android, pastikan suara
**Bahasa Indonesia** terpasang: **Setelan → Aksesibilitas/Sistem → Output text-to-speech → Mesin Google → Bahasa Indonesia**.
Jika HP dalam mode senyap atau volume media 0, suara tidak terdengar.

## Kantor 3D

Di beranda, ketuk **Kantor 3D** untuk melihat semua karyawan di ruang kantor 3D (bisa di HP). Karyawan memakai seragam
polo hijau MAKSPRO dan tampil **tanpa wajah** (faceless). Yang terlihat:
- Karyawan yang sedang mengerjakan tugas mengetik di mejanya (lingkaran hijau + label "Mengerjakan…").
- Saat Ruang Rapat berjalan, karyawan berjalan bergantian ke meja rapat; yang sedang berbicara diberi tanda "Berbicara".
- Master Mind berdiri di depan **Papan Tugas** yang menampilkan status seluruh tim.

Geser untuk memutar, cubit untuk zoom, **Pusatkan** untuk kembali ke tampilan awal. Ketuk karyawan untuk membuka ruang
kerjanya; tombol kembali membawa Anda ke Kantor 3D lagi. Tampilan 3D memakai Three.js (`public/vendor/three/`, lisensi MIT)
dan hanya dimuat saat Kantor 3D dibuka, jadi beranda tetap ringan. File: `public/kantor3d.js`.

## Ruang Rapat (diskusi seluruh karyawan)

Di beranda, ketuk **Ruang Rapat**, lalu tulis masalah atau proyek. Karyawan berbicara bergiliran (Analis R&D → Makspro → Cees →
Cooc → Fintc → karyawan baru lainnya); masing-masing membaca pendapat rekan sebelumnya, menanggapi, dan memberi usulan dari bidangnya.
Terakhir **Plano** menutup rapat: ringkasan, solusi yang disepakati, rencana tindakan (penanggung jawab + tanggal + permintaan
siap tempel), dan keputusan yang dibutuhkan dari pemilik. Tulis arahan untuk putaran berikutnya; tombol **Hentikan** menghentikan
rapat setelah pembicara saat ini. Satu putaran rapat memakai satu jatah harian dari setiap karyawan.

Semua hasil adalah **draf**. Karyawan AI tidak mengirim pesan atau memposting sendiri; Anda yang memeriksa lalu menyalin.
Cees tidak pernah menyebut harga, nomor rekening, atau nomor WhatsApp Admin (itu Anda isi sendiri), dan hanya memakai fakta
produk di `staf.js` (`PRODUK`). Bila ditanya hal di luar itu, Cees menulis bahwa tim akan mengecek.

## Isi folder

| File | Fungsi |
|---|---|
| `public/index.html` | Aplikasi: layar masuk, daftar karyawan, ruang kerja tiap karyawan (ikon tugas + chat + tombol Salin) |
| `public/kantor3d.js`, `public/vendor/three/` | Kantor 3D (karyawan faceless berseragam MAKSPRO) |
| `public/manifest.webmanifest`, `public/icons/`, `public/sw.js` | Supaya bisa dipasang di HP sebagai aplikasi |
| `worker.js` | Server: `/api` (cek password, kirim permintaan ke AI sesuai karyawan) dan file aplikasi |
| `staf.js` | **Daftar karyawan**: nama, jabatan, peran, bahan pengetahuan, ikon tugas. Juga fakta produk MAKSPRO (`PRODUK`) |
| `push.js` | Notifikasi HP (Web Push, disalin dari MAKSPRO) |
| `jadwal.js`, `sumber.js` | Daftar Tugas: hitung jadwal WIB, dan ambil berita (Google News RSS) / tautan sumber |
| `knowledge.js` | Hasil riset pasar (dipakai Analis R&D dan Makspro). Perbarui teks dan `RND_ASOF` setiap ada riset baru |
| `wrangler.jsonc` | Pengaturan Worker Cloudflare (nama `makspro-kantor-ai`, binding AI) |

## Menambah karyawan baru

Tambahkan satu blok di daftar `STAF` dalam `staf.js` (salin blok karyawan yang ada lalu ubah):

```js
{
  id: 'keu',                       // huruf kecil, unik
  nama: 'Kiki',
  jabatan: 'Staf keuangan',
  ikon: '📊', warna: '#e3eefc',
  sapaan: 'Halo, saya Kiki. …',
  peran: 'Tugas dan aturan kerja karyawan ini…',
  pengetahuan: PRODUK,             // bahan yang boleh dipakai
  tugas: [ { label: 'Cek arus kas', ikon: '💸', q: 'Permintaan lengkap yang dikirim saat ikon diketuk' } ],
},
```

Setelah digabungkan ke `main`, Cloudflare memasang ulang otomatis dan karyawan baru muncul di aplikasi.
Jangan memasukkan data pribadi (nama/gaji karyawan, pelanggan, nomor HP) atau kunci rahasia ke `staf.js` dan `knowledge.js`.

## Pasang di Cloudflare (sekali saja)

1. Buka **dash.cloudflare.com → Workers & Pages → Create → Import a repository**.
2. Pilih repo **makspro-kantor-ai**. Biarkan nama project `makspro-kantor-ai`, build command kosong, deploy command
   `npx wrangler deploy`. Klik **Deploy**.
3. Setelah selesai, buka **makspro-kantor-ai → Settings → Variables and Secrets → Add**:
   - Type **Secret**, nama `APP_PASSWORD`, isi dengan password pilihan Anda (minimal 10 karakter, jangan sama dengan
     kode Admin MAKSPRO).
4. Buka alamatnya: **https://makspro-kantor-ai.<subdomain-anda>.workers.dev**. Masukkan password tadi.
5. Di HP (Chrome): menu **⋮ → Instal aplikasi**.

Setiap perubahan yang digabungkan ke `main` otomatis dipasang ulang oleh Cloudflare.

## Pengaturan opsional

| Variabel | Isi |
|---|---|
| `AI_PROVIDER` | `cloudflare` (bawaan, gratis) atau `anthropic` (Claude, lebih tajam untuk analisis dan tulisan) |
| `ANTHROPIC_API_KEY` | Wajib bila memakai Claude (jenis **Secret**) |
| `AI_MODEL` / `AI_MODEL_CF` | Ganti model AI (bawaan `claude-opus-5-5` / `@cf/google/gemma-4-26b-a4b-it`) |
| `AI_DAILY_LIMIT` | Batas permintaan per hari **per karyawan** (bawaan 50) |

## Keamanan

- Tanpa password yang benar, aplikasi tidak menjawab apa pun. Delapan kali salah dalam 15 menit dari alamat IP yang sama
  dikunci selama 15 menit.
- Riwayat chat hanya tersimpan di perangkat Anda; tombol **Keluar** menghapusnya.
- Password dan kunci API hanya diisi di Cloudflare, tidak pernah ditulis di repo atau dikirim lewat chat.

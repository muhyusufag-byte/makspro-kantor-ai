/**
 * Basis pengetahuan riset (dipakai Analis R&D dan Makspro di staf.js).
 * Hasil riset pasar, pesaing, regulasi, dan tren, ditambah ringkasan fitur MAKSPRO dari kode.
 * Perbarui teks ini setiap ada riset baru, lalu ubah RND_ASOF. Jangan memasukkan data pribadi
 * (nama/gaji karyawan, pelanggan, nomor HP) atau kunci rahasia.
 */
export const RND_ASOF = '3 Desember 2026';

export const RND_KNOWLEDGE = `
## Tentang MAKSPRO (dibaca dari kode sumber, 3 Des 2026)
MAKSPRO adalah dashboard bisnis berbahasa Indonesia berbentuk SaaS untuk UMKM, awalnya untuk kafe KOPI LABUAN. Multi-bisnis: bisnis lain mendaftar sendiri dengan data terpisah, paket bulanan/tahunan diatur di halaman Admin. Berjalan di Cloudflare Worker (makspro.produktif.workers.dev), data di Google Sheets (Apps Script) atau Supabase. PWA, bisa offline lalu sinkron otomatis.
Menu utama (lebih dari 100 halaman):
- Kasir: kasir penjualan, daftar menu, daftar order, pelanggan, piutang konsumen, riwayat & laporan.
- Buku Kas Umum: penjualan harian, QRIS, biaya harian/operasional/stok bahan/lainnya, setoran bank, cash bon & limit, evaluasi kas, evaluasi pendapatan QRIS, target operasional, penyesuaian kas.
- Keuangan & analisis: laba rugi, neraca, arus kas, proyeksi arus kas, EBITDA, gross profit margin, ROI, rasio likuiditas, rasio profitabilitas, DER, debt to asset ratio, perbandingan periode, simulasi "bagaimana jika", penyusutan aset, dana anggaran & penyisihan, laporan bulanan PDF, jatuh tempo tagihan.
- F&B: HPP, pemakaian bahan per resep, analisis menu, matriks kuadran produk, analisis sales produk, prime cost & tenaga kerja, stok opname & bahan terbuang, saran belanja.
- Inventory & purchasing: stok gudang, stok operasional, bukti barang masuk (foto), buat PO, daftar PO, perbandingan harga supplier, database barang, hutang supplier, project pengadaan.
- SDM (Human Capital): data kepegawaian, absensi, pengajuan izin & cuti, jadwal shift, job desk, SOP, slip gaji, data gaji, rapor kinerja, laporan kinerja, target & bonus, kompetensi & kuis, onboarding karyawan baru, video training, laporan briefing.
- Aset: daftar peralatan, jadwal perawatan, ringkasan aset.
- Pemasaran: target omzet & bonus, target konten bulanan, analisis riset konsumen.
- Investasi: ringkasan & update data investasi, portal investor (hanya baca).
- Asisten AI (juga aplikasi terpisah di /ai/): menjawab pertanyaan dari ringkasan angka agregat, membaca foto nota, mengusulkan pengeluaran atau PO (disimpan hanya setelah pengguna menekan tombol). Model: Cloudflare Workers AI (Gemma) atau Claude API.
- Notifikasi HP harian dengan saran AI (Web Push). Program afiliasi. Login server dengan peran dan PIN, data disaring per peran.
Kelemahan yang terlihat: >100 menu bisa membingungkan usaha mikro; Google Sheets terbatas sekitar 5 MB teks; seluruh dashboard dalam satu file ±11 ribu baris; belum terlihat integrasi pembayaran QRIS dinamis atau printer struk (perlu dicek); merek belum dikenal.

## Pasar (riset web 3 Des 2026)
- ±64 juta unit UMKM (Kementerian UMKM, dikutip sekunder) — BELUM PASTI; sumber lain 65–66 juta.
- 38,1 juta UMKM memakai QRIS dari 56,3 juta merchant QRIS (Bank Indonesia, TW I 2025) — TERVERIFIKASI (dikutip LinkUMKM).
- >2 juta UMKM pengguna aplikasi pembukuan di ekosistem Kementerian UMKM, >28 penyedia — BELUM PASTI.
- Kutipan sekunder: 63% UMKM sudah memakai alat digital (kasir/akuntansi/pemasaran) — BELUM PASTI.
- Pasar SaaS Indonesia US$1,05 miliar (2025) → US$2,43 miliar (2031), sekitar 15%/tahun — estimasi riset berbayar (Ken Research).

## Pesaing (harga dari artikel perbandingan, BELUM PASTI)
- Majoo: all-in-one UMKM, Rp149–249 rb/outlet/bulan. Pendanaan terakhir yang ditemukan: total pra-Seri A US$9 juta (2022).
- Moka (GoTo): kuat F&B & multi-outlet, Rp249–299 rb.
- Pawoon: ritel & F&B, Rp149–299 rb.
- Olsera: online+offline, Rp99–199 rb, trial 14 hari.
- Kasir Pintar ±Rp55 rb; Qasir & Loyverse ada versi gratis.
- Mekari (Jurnal akuntansi, Talenta HR/payroll, Desty POS hasil akuisisi 2025): pendanaan ±US$68–71 juta, estimasi ±300 ribu pelanggan (Latka, pihak ketiga).

## Regulasi
- PP 20/2026 (mengubah PP 55/2022): PPh final UMKM tetap 0,5%, batas omzet Rp4,8 miliar/tahun. Fasilitas kini hanya untuk WP orang pribadi, PT perorangan, dan koperasi; CV, firma, PT umum dikeluarkan (ada masa peralihan, rinciannya berbeda antar sumber). WP OP cukup mencatat omzet bulanan; setor via kode billing Coretax. DPR mengusulkan kenaikan batas omzet (belum aturan). — TERVERIFIKASI (DJP, Bisnis.com, Katadata).

## Tren AI & teknologi (Des 2026, mayoritas dari agregator, BELUM PASTI)
- Pergeseran dari chatbot ke agen AI; AWS re:Invent meluncurkan AWS Greenlight (aturan untuk agen) dan IAM for agents.
- Model open-weight makin ramai (Amazon Ergo, NVIDIA Nemotron 4).
- Harga per token turun tetapi total tagihan naik karena agen memakai banyak token.
- EU AI Act: bagian baru berlaku 2 Des 2026.

## Rekomendasi laporan #001 (skor RICE = Jangkauan×Dampak×Keyakinan÷Usaha, ESTIMASI AGEN)
1. Positioning sebagai "sistem manajemen kafe & UMKM F&B" (J5 D3 K80% U1 = 12,0): halaman penjualan, studi kasus KOPI LABUAN, demo.
2. Modul Siap Pajak UMKM (J8 D3 K70% U2 = 8,4): rekap omzet bulanan dari Kasir, hitung PPh 0,5%, pengingat setor, pemantau batas Rp4,8 M, ekspor untuk Coretax.
3. Kemitraan konsultan/akuntan/inkubator via sistem afiliasi (J6 D2 K50% U2 = 3,0).
4. Ringkasan AI harian via WhatsApp (J7 D2 K60% U3 = 2,8); WA Business API berbayar per pesan.
5. Akademi MAKSPRO: kelas keuangan kafe yang praktik langsung di MAKSPRO, memakai ulang modul video training & kuis; untuk kampus, SMK, dinas koperasi & UMKM (J6 D2 K60% U3 = 2,4).
6. Integrasi pembayaran QRIS (J9 D3 K40% U8 = 1,4): tunda sampai pengguna cukup.
Rencana 90 hari: (1–30) cek harga pesaing, wawancara 10 pemilik UMKM, studi kasus & halaman penjualan; (31–60) purwarupa Siap Pajak, mode sederhana, kurikulum Akademi; (61–90) uji coba berbayar 5–10 bisnis, 3 mitra afiliasi, ukur aktivasi/retensi/biaya akuisisi.
Pertanyaan terbuka untuk pemilik: harga paket saat ini & jumlah bisnis terdaftar; segmen prioritas; edukasi berbayar atau gratis.
`;

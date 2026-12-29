# SawitPlan

Aplikasi web progresif untuk merencanakan kas kebun sawit dan rumah tangga. [Buka aplikasi](https://sawitplan.vercel.app).

## Mulai di ponsel

1. Buka alamat produksi saat online. Tunggu tulisan **Siap offline**. Gunakan menu instal aplikasi atau tambahkan ke layar utama di peramban yang mendukungnya. Gunakan alamat, profil browser, dan perangkat yang sama.
2. Data contoh memperlihatkan kekurangan kas keluarga Rp200.000 pada hari ketiga. Buka **Rencana → Uji skenario**. Coba transfer Rp200.000 pada hari kedua dan ubah waktu atau jumlah pembayaran panen. Skenario bersifat sementara. Gunakan **Jadikan rencana transfer** untuk menyimpan transfer ke agenda.
3. Sebelum mencatat data nyata, klik **Mulai buku saya** dan masukkan saldo awal. Langkah ini mengganti buku contoh termasuk setiap perubahan di dalamnya. Cadangkan dahulu bila perlu.
4. Gunakan **Pemasukan**, **Pengeluaran**, atau **Transfer**. Pilih kas, tanggal, dan status. Transfer mencatat pengalihan alokasi uang tanpa melakukan pembayaran atau menghubungi bank.
5. Ketuk baris agenda untuk mengubah, membatalkan, atau merealisasikan rencana. Buka **Buku kas** untuk mencari atau membetulkan catatan. Di **Laporan**, pilih rentang dan status sebelum mengekspor CSV.

## Model dan batasan

- Satu buku aktif di satu profil browser. IndexedDB menyimpan data utama. Pembaruan memakai transaksi Dexie dengan pemeriksaan versi. Jika dua tab berbenturan, muat ulang tab yang kedaluwarsa.
- Saldo aktual adalah saldo awal ditambah transaksi aktual. Satu transfer memberi efek berlawanan ke dua kas. Realisasi memperbarui catatan yang sama. Perhitungan memakai rupiah bulat.
- Proyeksi mulai hari ini, termasuk hari ini, sampai 5, 7, 14, 30 atau 90 hari. Rencana lewat tempo yang terbuka dihitung pada hari pertama. Peringatan memakai saldo akhir hari pertama yang negatif per kas. Urutan dalam satu hari tidak dihitung.
- **Tanpa estimasi** mengecualikan seluruh pemasukan rencana. **Dengan estimasi** memasukkan pemasukan yang dipilih. Uji stres panen diterapkan pada kategori bernama Panen TBS. Saldo yang diproyeksikan mengikuti input pengguna.
- **Cadangan** menyediakan kunci lokal opsional dan ekspor atau pemulihan snapshot terenkripsi. Cloud memerlukan akun dan koneksi. Pencadangan dipicu secara manual. Sesi akun hanya di memori. Tidak ada sinkronisasi antarperangkat. Menghapus data situs atau kehilangan perangkat dapat menghilangkan seluruh data yang belum dicadangkan. Mengganti kunci lokal tidak mengubah cadangan lama. Simpan frasa sandi dengan aman, tanpa frasa itu cadangan tidak dapat dipulihkan. Ekspor CSV tidak terenkripsi.
- **Mode riset** adalah alat uji coba terpisah untuk H1, H2 dan H3. Gunakan hanya kode anonim. Log lokal terpisah dari isi buku dan tidak termasuk enkripsi atau pencadangan buku. Ekspor CSV sebelum membersihkan data situs. Tidak ada hasil peserta yang disertakan.

## Pengembangan

Gunakan Node.js 24 dan npm. Jalankan dari akar repositori.

```sh
npm ci
npm run dev
```

Akses offline hanya diaktifkan pada build produksi. Periksa dengan perintah berikut, lalu buka http://127.0.0.1:3333.

```sh
npm run check
npm test
npm run build
npm start
```

Untuk uji otomatis, hentikan server lokal terlebih dahulu. Jalankan `npx playwright install chromium` dan `npm run e2e` setelah build. Variabel opsional `CHROMIUM_PATH` memilih biner yang sudah tersedia. Playwright menjalankan server lokal sendiri.

## Deployment dan Supabase

- Next.js menghasilkan ekspor statis. Pengaturan Vercel menggunakan preset Other, perintah `npm run build`, output `out`. Skrip pascabuild membuat service worker dengan daftar aset dan versi cache berbasis isi. Tutup seluruh tab lama dan buka kembali saat online untuk menggunakan pembaruan.
- Proyek baru dapat menjalankan SQL di `supabase/migrations`. Untuk salinan lokal, isi `.env.local` sesuai `.env.example` dengan URL proyek dan kunci publishable. Konfigurasi setara diperlukan di Vercel sebelum build. Jangan masukkan kunci rahasia ke aplikasi atau repositori. Tanpa konfigurasi ini fungsi lokal tetap tersedia.
- Atur Site URL dan daftar redirect Supabase Auth ke domain produksi untuk tautan konfirmasi. Gunakan akun yang sudah terverifikasi. Uji kirim email dan pemulihan lintas perangkat dengan data sintetis sebelum studi lapangan.
- Setiap baris cadangan memuat satu snapshot terenkripsi menggunakan Web Crypto. Pemilik diambil dari auth.uid(). Kebijakan RLS membatasi baca, tambah dan hapus ke akun pemilik. Lakukan uji kapasitas, privasi dan pengelolaan akun sebelum melibatkan peserta nyata.

## Protokol uji coba

H1 memakai pencatatan biaya angkut dan verifikasi setelah muat ulang. Kondisi pembanding mensyaratkan respons manifest dari jaringan sebelum penyimpanan lokal. Ini simulasi ketergantungan jaringan, bukan transaksi tulis ke basis data server. H2 membandingkan tampilan gabungan dan dua kas. H3 membandingkan daftar bertanggal dan proyeksi. Setiap hipotesis memiliki satu tugas contoh per kondisi. Ekspor mencakup durasi hingga kirim, jawaban, kondisi, jaringan dan skor. Pengujian perangkat lunak tidak menggantikan studi manusia, kontrol urutan, persetujuan peserta, maupun skenario tambahan tanpa defisit.

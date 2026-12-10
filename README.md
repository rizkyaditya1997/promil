# Log Promil & Ibadah Suami-Istri

Aplikasi web sederhana (bisa dipasang di layar utama HP seperti aplikasi) untuk mencatat ikhtiar program hamil dan ibadah harian suami-istri. Ini versi web dari file Excel *Log Harian Promil dan Ibadah Suami Istri*: isiannya sama, cara hitung skornya juga sama.

## Fitur
- **Isi harian** dengan tombol tap, tanpa dropdown. Tersimpan otomatis.
- Pindah **Suami / Istri** di bagian atas. Geser kiri/kanan untuk ganti hari.
- **Skor Ibadah & Skor Sehat** otomatis, memakai rumus yang sama dengan Excel.
- Tombol cepat: *Semua tepat waktu*, *Sedang haid → isi Udzur*, *Salin dari kemarin*.
- **Rekap** per bulan atau 30 hari terakhir: rata-rata skor, grafik harian, dan tabel jumlah hari (pengganti sheet Dashboard).
- **Siklus**: hari ke-berapa, perkiraan masa subur, ovulasi, dan haid berikutnya, ditampilkan dalam kalender.
- **Jadwal kontrol & hasil tes** dokter.
- **Impor dari file Excel lama**, unduh CSV untuk Excel, dan cadangan/pulihkan (.json).
- Tetap bisa dibuka tanpa internet (PWA).

## 1. Pasang di GitHub Pages (gratis)
1. Buat akun di github.com kalau belum punya.
2. Klik **New repository**. Beri nama, mis. `promil`. Pilih **Public**, lalu **Create**.
3. Klik **uploading an existing file**. Seret **semua isi folder ini** (index.html, app.js, style.css, sw.js, manifest.webmanifest, folder `icons`, folder `apps-script`, README.md), lalu **Commit changes**.
4. Buka **Settings → Pages**. Di *Branch*, pilih `main` dan folder `/ (root)`, lalu **Save**.
5. Tunggu 1–2 menit. Aplikasi akan aktif di `https://NAMA-AKUN.github.io/promil/`

> Repo publik hanya berisi **kode** aplikasi. **Data isian tidak pernah masuk ke GitHub.** Data tersimpan di HP masing-masing (dan di Google Sheets Anda sendiri jika disambungkan).

## 2. Pasang di HP seperti aplikasi
- **Android (Chrome):** buka link, ketuk menu ⋮, lalu **Tambahkan ke layar utama / Instal aplikasi**.
- **iPhone (Safari):** buka link, ketuk tombol Bagikan, lalu **Tambah ke Layar Utama**.

## 3. Pindahkan data dari Excel lama
Menu **Lainnya → Impor dari file Excel lama**, lalu pilih file `.xlsx`. Isian Suami dan Istri terbaca otomatis.

## 4. (Disarankan) Sinkron HP suami ↔ istri lewat Google Sheets
Tanpa langkah ini, setiap HP menyimpan datanya sendiri-sendiri. Dengan sinkron, suami dan istri bisa melihat isian dan rekap yang sama.

1. Buat **Google Sheet** baru.
2. Buka **Ekstensi → Apps Script**, lalu tempel isi `apps-script/Code.gs`.
3. Ganti `GANTI_DENGAN_KODE_RAHASIA_ANDA` dengan kata sandi buatan sendiri, lalu simpan.
4. Klik **Deploy → New deployment → Web app**. Isi *Execute as: Me* dan *Who has access: Anyone*, lalu **Deploy** dan izinkan akses.
5. Salin **Web app URL** (yang berakhiran `/exec`).
6. Di aplikasi, buka **Lainnya → Sinkron** di **kedua HP**. Tempel URL dan kode rahasia yang sama, lalu ketuk **Sinkron sekarang**.

Titik kecil di kanan atas aplikasi menunjukkan status sinkron: hijau = berhasil, kuning = sedang berjalan, merah = gagal. Di Google Sheet akan muncul sheet `tabel` yang rapi untuk dibaca atau difilter.

## Mengubah aplikasi
- Pilihan jawaban dan daftar isian ada di bagian atas `app.js` (`OPT` dan `SECTIONS`).
- Setelah mengubah file, naikkan `VERSION` di `sw.js` (mis. `promil-v2`) supaya HP mengambil versi terbaru.

*Perkiraan masa subur hanya hitungan kalender, bukan pengganti saran dokter.*

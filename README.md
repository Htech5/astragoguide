# GO GUIDE – Siap Jalan Check

Aplikasi web versi digital dari **Vehicle Readiness Check (VRC)** dan **FIT-CHECK** untuk mobile employee.
Form multi-langkah untuk karyawan, dashboard dan CMS untuk admin. Seluruh antarmuka berbahasa Indonesia.

Stack: Next.js (App Router) + TypeScript + Tailwind CSS + Prisma + Neon (PostgreSQL) + Vercel Blob.

---

## 1. Membuat database di Neon

1. Buat akun di <https://neon.com> lalu buat project baru (pilih region terdekat, misalnya Singapore).
2. Buka **Dashboard → Connect**. Ambil dua connection string:
   - **Pooled** (host mengandung `-pooler`) → dipakai runtime aplikasi, isi ke `DATABASE_URL`.
   - **Direct** (host tanpa `-pooler`) → dipakai `prisma migrate` dan seed, isi ke `DIRECT_URL`.
3. Pastikan kedua URL diakhiri `?sslmode=require`.

## 2. Variabel environment

Salin `.env.example` menjadi `.env`, lalu isi:

| Variabel | Keterangan |
|---|---|
| `DATABASE_URL` | Neon connection string **pooled**, dipakai runtime. |
| `DIRECT_URL` | Neon connection string **direct**, dipakai migrasi dan seed. |
| `AUTH_SECRET` | Rahasia penandatangan JWT sesi, minimal 32 karakter acak. |
| `ADMIN_USERNAME` | Username akun admin awal. |
| `ADMIN_PASSWORD` | Password admin awal, minimal 8 karakter. Seed menolak bila lebih pendek. |
| `EMPLOYEE_USERNAME` | Username akun bersama karyawan. |
| `EMPLOYEE_PASSWORD` | Password akun karyawan, minimal 8 karakter. |
| `BLOB_READ_WRITE_TOKEN` | Token Vercel Blob untuk unggah PDF panduan. |

Membuat `AUTH_SECRET`:

```bash
openssl rand -base64 48
```

### Keamanan login

Tidak memakai captcha pihak ketiga. Pengaman login berupa penguncian bertingkat per kombinasi
alamat IP dan username:

| Kegagalan beruntun | Waktu tunggu |
|---|---|
| 1–2 | tidak ada |
| 3 | 1 menit |
| 4 | 2 menit |
| 5 | 4 menit |
| 6 | 8 menit |
| seterusnya | berlipat dua, maksimal 60 menit |

Hitungan direset setiap login berhasil, dan catatan kegagalan lebih tua dari 24 jam diabaikan.
Counter disimpan di tabel `LoginAttempt` agar tetap benar di lingkungan serverless.


## 3. Menjalankan lokal

```bash
npm install                # sekaligus menjalankan prisma generate (postinstall)
npm run db:migrate         # buat tabel di Neon (memakai DIRECT_URL)
npm run db:seed            # akun awal, pertanyaan VRC/FIT, 3 cabang contoh, pengaturan awal
npm run dev                # http://localhost:3000
```

Perintah lain:

```bash
npm run db:demo -- 14            # isi 14 submission contoh untuk mencoba dashboard
npm run db:demo -- bersihkan     # hapus SELURUH submission (termasuk data asli)
npm test                   # unit test logika penilaian (Vitest)
npm run lint               # ESLint
npm run build              # production build
npm run db:studio          # Prisma Studio
```

Seed bersifat idempoten: aman dijalankan ulang, tidak menduplikasi data.

## 4. Deploy ke Vercel

1. Push repo ke GitHub, lalu **Import Project** di Vercel.
2. Isi semua environment variable dari tabel di atas pada **Settings → Environment Variables**
   (Production dan Preview).
3. Buat **Storage → Blob** store dan hubungkan ke project. Vercel mengisi `BLOB_READ_WRITE_TOKEN`
   secara otomatis; pastikan variabel tersebut tersedia di environment yang dipakai.
4. `prisma generate` otomatis berjalan saat build lewat script `postinstall`.
5. Jalankan migrasi sekali ke database produksi:

   ```bash
   npm run db:deploy        # prisma migrate deploy
   npm run db:seed          # cukup sekali, saat database masih kosong
   ```

   Keduanya memakai `DIRECT_URL`, jadi bisa dijalankan dari mesin lokal dengan `.env` produksi
   atau lewat `vercel env pull`.

Catatan serverless: aplikasi tidak pernah menulis file ke disk dan tidak menyimpan state di memori
proses. Rate limit login disimpan di tabel `LoginAttempt`, bukan di memori.

## 5. Mengganti logo

Ganti `public/logo.png` dengan file logo Anda, lalu sesuaikan `logoWidth` dan `logoHeight` di
`src/lib/brand.ts` bila rasionya berbeda. Favicon dihasilkan dari `src/app/icon.svg` yang memuat
logo yang sama. Nama aplikasi dan nama organisasi juga diatur di `src/lib/brand.ts`.

## 5b. Sistem desain

Token warna, tipografi, dan komponen dasar ada di `src/app/globals.css`. Arah desain: Swiss /
utilitarian — grid tegas, garis 1px, tanpa gradien dan bayangan tebal. Biru Astra dipakai sebagai
warna struktur, oranye sebagai satu-satunya warna aksi. Huruf: Archivo (judul), DM Sans (antarmuka),
IBM Plex Mono (angka).

## 6. Struktur penting

| Path | Isi |
|---|---|
| `src/lib/scoring.ts` | Logika penilaian VRC, FIT-CHECK, suhu, dan status akhir (murni, tanpa I/O). |
| `src/lib/scoring.test.ts` | Unit test logika penilaian. |
| `src/lib/db.ts` | Prisma Client runtime (pooled). |
| `src/lib/brand.ts` | Nama aplikasi, nama organisasi, dan path logo. |
| `prisma/schema.prisma` | Model data. |
| `prisma/seed.ts` | Seed akun, pertanyaan, cabang contoh, pengaturan. |
| `src/app/form/hasil/[id]/print-report.tsx` | Versi dokumen dari halaman hasil, dipakai saat Cetak atau Simpan PDF. |
| `src/lib/export-rows.ts` | Sumber data bersama untuk ekspor CSV dan Excel. |

## 6b. Keluaran dokumen

- **Cetak atau Simpan PDF** pada halaman hasil tidak mencetak tampilan layar, melainkan menyusun
  ulang isinya sebagai dokumen ilmiah: halaman A4, huruf serif, ringkasan, bagian bernomor, tabel
  rincian penilaian, daftar temuan, rekomendasi tindak lanjut, dan ruang tanda tangan.
- **Ekspor Excel** (`.xlsx`) dan **Ekspor CSV** tersedia di halaman Submissions dan mengikuti filter
  yang sedang aktif. Berkas Excel menyimpan angka sebagai angka asli dengan format persen, suhu, dan
  tanggal, lengkap dengan baris judul beku serta filter otomatis.

## 7. Logika penilaian ringkas

- Skala tiap item: **2** = baik, **1** = perlu perhatian, **0** = tidak layak.
- **VRC**: persentase dari skor maksimum. HIJAU ≥ 85%, KUNING ≥ 70%, selain itu MERAH.
- **FIT-CHECK**: skor absolut. HIJAU ≥ 15, KUNING ≥ 11, selain itu MERAH.
- **Item kritikal** mendahului skor: satu item kritikal bernilai 0 memaksa status MERAH; item
  kritikal bernilai 1 menurunkan HIJAU menjadi KUNING.
- **Suhu tubuh**: 36,1–37,2 °C = 2; 37,3–37,4 atau 35,5–36,0 = 1; ≥ 37,5 atau < 35,5 = 0.
- **Status akhir** = status terburuk dari VRC dan FIT-CHECK: keduanya hijau = SIAP JALAN, ada merah =
  TIDAK JALAN, selain itu HOLD.

Ambang VRC, FIT, dan batas suhu dapat diubah admin di `/admin/pengaturan`. Penilaian selalu dihitung
ulang di server dari definisi pertanyaan di database.

Catatan skor maksimum FIT-CHECK: dengan pertanyaan bawaan, Bagian A (7 item × 2 = 14) + suhu (2) +
Bagian C (2) menghasilkan **18**, bukan 16. Ambang absolut tetap 15 dan 11 sesuai ketentuan, dan skor
maksimum selalu dihitung dari jumlah pertanyaan aktif. Bila admin menambah atau menonaktifkan
pertanyaan sehingga ambang tidak lagi masuk akal, CMS menampilkan peringatan.

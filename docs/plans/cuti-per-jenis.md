# Rencana Implementasi Web: Cuti per Jenis & DynamicCutiForm

Tanggal: 2026-12-30
Status: Implemented (2026-12-31)
Branch: `feat/cuti-per-jenis`

Rencana backend lengkap ada di repo backend:
`si-pesona-backend/docs/plans/cuti-per-jenis.md`

## Ruang Lingkup

1. Service API baru di `src/lib/services/`:
   - `getFormSchema(jenisCutiId)` -> `GET /api/v1/jenis-cuti/{id}/form-schema`
   - `previewDurasi(payload)` -> `POST /api/v1/cuti/preview-durasi`
   - create/update pengajuan mendukung `multipart/form-data` (data JSON + lampiran)
   - upload/list/download/delete lampiran cuti
2. Komponen `DynamicCutiForm` (Svelte 5):
   - memuat schema saat jenis cuti berubah
   - field umum selalu tampil
   - field khusus dirender dinamis: text, textarea, number, date, select, radio, checkbox, file
   - validasi client-side + menampilkan error validasi backend per field
   - preview durasi server-side (`3 (TIGA) BULAN` / `14 (EMPAT BELAS) HARI KALENDER` / workday)
   - upload lampiran PDF/JPG/PNG maksimal 5 MB
3. Integrasi halaman:
   - `cuti/tambah`: pilih jenis -> form dinamis -> submit multipart -> redirect detail
   - `cuti/[id]/edit`: muat data tambahan & lampiran -> edit -> submit
   - `cuti/[id]`: tampilkan data tambahan, durasi terformat, daftar lampiran + tombol download, tombol cetak Word/PDF tetap tersedia
4. Testing:
   - unit test service & komponen
   - `bun run check`, lint, test:unit, build
   - E2E alur cuti per jenis + upload/download lampiran

## Keputusan yang Relevan untuk Web

- Cuti Sakit & Melahirkan: nomor surat dokter/bidan, tanggal surat, dan lampiran wajib.
- Alasan Penting: kategori alasan + alasan detail wajib; bukti pendukung opsional.
- CLTN: nomor SK PPK/Gubernur dan Pertek BKN opsional saat awal, bisa dilengkapi saat edit.
- Alur status tetap ajukan -> simpan -> langsung bisa cetak.
- Layout dokumen diatur backend; web hanya mengunduh/menampilkan.

## Alur Kerja Git

- Bekerja di branch `feat/cuti-per-jenis`, jangan commit ke `main`.
- Setelah selesai dan semua test/check/build lokal hijau, push branch dan buat PR ke `main`.
- Tunggu CI hijau, lalu merge ke `main`.

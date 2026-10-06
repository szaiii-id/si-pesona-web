#!/usr/bin/env bun
/**
 * Runner — generate SEMUA fixture E2E sekaligus.
 *
 * Jalankan:
 *   - Langsung:   bun run e2e/fixtures-generator/index.ts
 *   - Via script: bun run e2e:fixtures         (dari package.json)
 *   - Auto:       bun run test:e2e             (dipanggil sebelum playwright)
 *
 * Output: frontend/e2e/fixtures/*.xlsx
 *
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * ➕ TAMBAH FITUR BARU:
 *   1. Buat file `e2e/fixtures-generator/<fitur>.ts`
 *      dengan export function `generate<Fitur>Fixtures()`
 *   2. Import di bawah
 *   3. Tambahkan ke array `generators`
 *   4. Selesai — tidak perlu ubah package.json
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 */
import { generatePegawaiFixtures } from './fixtexture-pegawai';
import { generateKuotaCutiFixtures } from './fixtexture-kouta-cuti';

// ==========================================
// DAFTAR GENERATOR
// ==========================================
// Urutan eksekusi = urutan array.
// Setiap generator = fungsi async tanpa argumen.
//
// ⚠️ Setiap fungsi harus:
//    - Punya signature: async function(): Promise<void>
//    - Return void (tidak throw — error ditangkap per-generator di bawah)
const generators: Array<{
    name: string;
    fn: () => Promise<void>;
}> = [
    { name: 'Pegawai',    fn: generatePegawaiFixtures },
    { name: 'Kuota Cuti', fn: generateKuotaCutiFixtures },

    // ➕ Tambah fitur baru di sini:
    // { name: 'Riwayat Golongan', fn: generateRiwayatGolonganFixtures },
    // { name: 'Riwayat Jabatan',  fn: generateRiwayatJabatanFixtures },
];

// ==========================================
// MAIN RUNNER
// ==========================================
async function main(): Promise<void> {
    console.log('\n🔧 Generate E2E Fixtures');
    console.log('============================================');

    const startTime = Date.now();
    let errorCount = 0;

    for (const gen of generators) {
        try {
            await gen.fn();
        } catch (err) {
            errorCount++;
            console.error(
                `   ❌ Gagal generate ${gen.name}:`,
                err instanceof Error ? err.message : err
            );
            // Tidak throw — lanjut ke generator berikutnya.
            // Test yang butuh fixture akan fail sendiri dengan pesan jelas.
        }
    }

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log('============================================');

    if (errorCount > 0) {
        console.log(`⚠️  Selesai dengan ${errorCount} error dalam ${elapsed}s\n`);
    } else {
        console.log(`✨ Selesai dalam ${elapsed}s\n`);
    }
}

// ==========================================
// RUNNER
// ==========================================
main().catch((err) => {
    console.error('❌ Fatal:', err);
    process.exit(1);
});
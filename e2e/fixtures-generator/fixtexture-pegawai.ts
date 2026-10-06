#!/usr/bin/env bun
/**
 * Generate E2E fixtures untuk test Import/Export Pegawai.
 *
 * Bisa dijalankan:
 *   - Langsung:  bun run e2e/fixtures-generator/pegawai.ts
 *   - Via runner: bun run e2e/fixtures-generator/index.ts
 *
 * Output: frontend/e2e/fixtures/*.xlsx
 *
 * ⚠️ Nama master data (jabatan, golongan, satker, status) HARUS match
 *    dengan yang di-seed di global-setup.ts.
 */
import ExcelJS from 'exceljs';
import { mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
// ⚠️ fixtures ada 1 level di atas (e2e/fixtures-generator/ → e2e/fixtures/)
const FIXTURES_DIR = resolve(__dirname, '..', 'fixtures');

// ==========================================
// KONSTANTA — Header Excel
// ==========================================
const SHEET_NAME = 'Data Pegawai';

const HEADERS = [
    'nip', 'nama', 'gelar_depan', 'gelar_belakang', 'nama_panggilan',
    'status_pegawai', 'pendidikan_akhir', 'golongan',
    'tmt_golongan', 'nomor_sk_golongan', 'jabatan', 'satuan_kerja',
    'tmt_jabatan', 'nomor_sk_jabatan',
];

// ==========================================
// KONSTANTA — Master Data (HARUS match global-setup.ts)
// ==========================================
const E2E_NIP_PREFIX = '9999';
const ADMIN_NIP = '196812251998031004';

// Status pegawai (dari SEED_STATUS_PEGAWAI)
const STATUS_AKTIF = 'Aktif';

// Golongan (dari SEED_GOLONGAN)
const GOLONGAN_III_A = 'III/a';
const GOLONGAN_III_B = 'III/b';
const GOLONGAN_IV_A = 'IV/a';

// Jabatan (dari SEED_JABATAN)
const JABATAN_KEPALA = 'Kepala Dinas Pariwisata';
const JABATAN_SEKRETARIS = 'Sekretaris Dinas Pariwisata';

// Satuan Kerja (dari SEED_SATKER)
const SATKER_DINAS = 'Dinas Pariwisata';
const SATKER_SEKRETARIAT = 'Sekretariat';

// ==========================================
// HELPER
// ==========================================
async function createExcel(filename: string, rows: string[][]): Promise<void> {
    const filePath = resolve(FIXTURES_DIR, filename);

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(SHEET_NAME);

    ws.addRow(HEADERS);

    for (const row of rows) {
        ws.addRow(row);
    }

    ws.columns.forEach((col) => {
        col.width = 18;
    });

    await wb.xlsx.writeFile(filePath);
    console.log(`     ✅ ${filename} (${rows.length} baris data)`);
}

// ==========================================
// EXPORTED FUNCTION
// ==========================================
export async function generatePegawaiFixtures(): Promise<void> {
    console.log('   🔧 Pegawai...');

    if (!existsSync(FIXTURES_DIR)) {
        mkdirSync(FIXTURES_DIR, { recursive: true });
    }

    // 1. Template kosong — hanya header
    await createExcel('template-empty.xlsx', []);

    // 2. Import valid — 2 pegawai baru
    await createExcel('import-valid.xlsx', [
        [
            `${E2E_NIP_PREFIX}00000000000001`, '[E2E] Import 1', '', '', '',
            STATUS_AKTIF, '', GOLONGAN_III_A,
            '2020-01-15', '', JABATAN_KEPALA, SATKER_DINAS, '2020-01-15', '',
        ],
        [
            `${E2E_NIP_PREFIX}00000000000002`, '[E2E] Import 2', '', '', '',
            STATUS_AKTIF, '', GOLONGAN_III_B,
            '2020-01-15', '', JABATAN_SEKRETARIS, SATKER_SEKRETARIAT, '2020-01-15', '',
        ],
    ]);

    // 3. Import invalid — NIP kosong + NIP non-numerik
    await createExcel('import-invalid.xlsx', [
        [
            '', '[E2E] Invalid 1', '', '', '',
            STATUS_AKTIF, '', GOLONGAN_III_A,
            '2020-01-15', '', JABATAN_KEPALA, SATKER_DINAS, '2020-01-15', '',
        ],
        [
            'ABCDE12345', '[E2E] Invalid 2', '', '', '',
            STATUS_AKTIF, '', GOLONGAN_III_A,
            '2020-01-15', '', JABATAN_KEPALA, SATKER_DINAS, '2020-01-15', '',
        ],
    ]);

    // 4. Import skip — NIP admin (sudah ada dari seeder)
    await createExcel('import-skip.xlsx', [
        [
            ADMIN_NIP, '[E2E] Skip Existing', '', '', '',
            STATUS_AKTIF, '', GOLONGAN_IV_A,
            '2020-01-15', '', JABATAN_KEPALA, SATKER_DINAS, '2020-01-15', '',
        ],
    ]);
}

// ==========================================
// AUTO-RUN (kalau dijalankan langsung)
// ==========================================
// `import.meta.main` = true kalau file ini dijalankan langsung
// (bun run e2e/fixtures-generator/pegawai.ts)
// false kalau di-import dari file lain (index.ts)
if (import.meta.main) {
    generatePegawaiFixtures()
        .then(() => console.log('\n✨ Selesai\n'))
        .catch((err) => {
            console.error('❌ Gagal:', err);
            process.exit(1);
        });
}
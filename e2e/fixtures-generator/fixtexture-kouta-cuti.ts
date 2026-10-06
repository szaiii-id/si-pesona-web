#!/usr/bin/env bun
/**
 * Generate E2E fixtures untuk test Import Kuota Cuti.
 *
 * Bisa dijalankan:
 *   - Langsung:  bun run e2e/fixtures-generator/kuota-cuti.ts
 *   - Via runner: bun run e2e/fixtures-generator/index.ts
 *
 * Output: frontend/e2e/fixtures/kuota-*.xlsx
 *
 * ⚠️ Format Excel (8 kolom, sesuai backend parser):
 *    nip | nama | kuota_N2 | terpakai_N2 | kuota_N1 | terpakai_N1 | kuota_N | terpakai_N
 *
 * Keterangan:
 *   - N  = tahun berjalan
 *   - N1 = N - 1
 *   - N2 = N - 2
 *
 * Aturan backend parser:
 *   - Kolom kuota_YYYY  : kosong / 0 → default 12
 *   - Kolom terpakai_YYYY: kosong → fallback ke nilai DB
 */
import ExcelJS from 'exceljs';
import { mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
// ⚠️ fixtures ada 1 level di atas (e2e/fixtures-generator/ → e2e/fixtures/)
const FIXTURES_DIR = resolve(__dirname, '..', 'fixtures');

// ==========================================
// KONSTANTA — tahun dinamis
// ==========================================
const TAHUN_N = new Date().getFullYear();
const TAHUN_N1 = TAHUN_N - 1;
const TAHUN_N2 = TAHUN_N - 2;

// ==========================================
// KONSTANTA — Header Excel (8 kolom)
// ==========================================
const SHEET_NAME = 'Kuota Cuti';

const HEADERS = [
    'nip',
    'nama',
    `kuota_${TAHUN_N2}`,
    `terpakai_${TAHUN_N2}`,
    `kuota_${TAHUN_N1}`,
    `terpakai_${TAHUN_N1}`,
    `kuota_${TAHUN_N}`,
    `terpakai_${TAHUN_N}`,
];

// ==========================================
// HELPER — create Excel
// ==========================================
async function createExcel(
    filename: string,
    rows: (string | number)[][]
): Promise<void> {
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
export async function generateKuotaCutiFixtures(): Promise<void> {
    console.log('   🔧 Kuota Cuti...');
    console.log(`      Tahun N=${TAHUN_N}, N-1=${TAHUN_N1}, N-2=${TAHUN_N2}`);

    if (!existsSync(FIXTURES_DIR)) {
        mkdirSync(FIXTURES_DIR, { recursive: true });
    }

    const ts = Date.now();

    // 1. Template kosong — hanya header
    await createExcel('kuota-template-empty.xlsx', []);

    // 2. Import valid — 2 pegawai dengan nilai wajar
    //    NIP pakai prefix 88 + timestamp (harus di-seed pegawai dulu di test)
    await createExcel('kuota-import-valid.xlsx', [
        [
            `88${ts}01`, '[E2E] Kuota Valid 1',
            12, 2,   // N-2: kuota 12, terpakai 2 → sisa 10 → carry max 6
            12, 3,   // N-1: kuota 12, terpakai 3 → sisa 9  → carry max 6
            12, 0,   // N  : kuota 12, terpakai 0
        ],
        [
            `88${ts}02`, '[E2E] Kuota Valid 2',
            12, 0,
            12, 6,
            12, 1,
        ],
    ]);

    // 3. Import invalid — NIP kosong + NIP non-numerik
    await createExcel('kuota-import-invalid.xlsx', [
        [
            '', '[E2E] Invalid NIP Kosong',
            12, 0, 12, 0, 12, 0,
        ],
        [
            'ABCDE12345', '[E2E] Invalid NIP Alpha',
            12, 0, 12, 0, 12, 0,
        ],
    ]);

    // 4. Import dengan nilai terpakai kosong (test fallback ke DB)
    await createExcel('kuota-import-partial.xlsx', [
        [
            `88${ts}03`, '[E2E] Kuota Partial',
            12, '',  // terpakai N-2 kosong → fallback DB
            12, '',  // terpakai N-1 kosong
            12, '',  // terpakai N kosong
        ],
    ]);

    // 5. Import kuota 0 (test default 12)
    await createExcel('kuota-import-zero.xlsx', [
        [
            `88${ts}04`, '[E2E] Kuota Zero',
            0, 0,
            0, 0,
            0, 0,
        ],
    ]);
}

// ==========================================
// AUTO-RUN (kalau dijalankan langsung)
// ==========================================
if (import.meta.main) {
    generateKuotaCutiFixtures()
        .then(() => console.log('\n✨ Selesai\n'))
        .catch((err) => {
            console.error('❌ Gagal:', err);
            process.exit(1);
        });
}
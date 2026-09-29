import { request, type APIRequestContext } from '@playwright/test';
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// ==========================================
// KONFIGURASI
// ==========================================
// Di CI, tiap shard punya backend port sendiri (8081/8082/8083).
// Di lokal, default 8080.
//
// Logika:
//  - Kalau BACKEND_URL di-set eksplisit di env → pakai itu
//  - Kalau SHARD_INDEX ada (CI sharding) → port = 8080 + shard
//  - Kalau tidak ada → lokal, pakai localhost:8080
//
// Host:
//  - CI    → 127.0.0.1 (hindari isu IPv6 ::1 di runner GitHub)
//  - Lokal → localhost  (nyaman dibuka di browser)
const isCI = !!process.env.CI;
const SHARD_INDEX = Number(process.env.SHARD_INDEX ?? '0');
const HOST = isCI ? '127.0.0.1' : 'localhost';
const BACKEND_PORT = 8080 + SHARD_INDEX;
const BACKEND_URL =
  process.env.BACKEND_URL || `http://${HOST}:${BACKEND_PORT}`;

const API_PREFIX = '/api/v1';

// Pakai admin dari seeder (bukan register baru).
// NIP & password harus match dengan:
//  - backend/cmd/seed/main.go (fallback NIP: 196812251998031004)
//  - backend/Makefile target `seed-admin` (BOOTSTRAP_ADMIN_PASSWORD via .env)
const E2E_NIP = '196812251998031004';
const E2E_PASSWORD = 'sipesona01';

// ==========================================
// PATH RESOLUTION (ESM-safe)
// ==========================================
// Playwright jalan dari `frontend/` (karena playwright.config.ts ada di sana).
// import.meta.url → file:///.../frontend/e2e/global-setup.ts
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// ==========================================
// DATA MASTER — diambil dari Excel Data Pegawai
// ==========================================
const SEED_JENIS = ['Struktural', 'JFT', 'JFU'];

const SEED_ESELON = [
    { nama_eselon: 'JPT Pratama', tingkat: 1 },
    { nama_eselon: 'Administrator', tingkat: 2 },
    { nama_eselon: 'Pengawas', tingkat: 3 },
];

const SEED_GOLONGAN = [
    { kategori: 'PNS', kode_ruang: 'III/a', nama_pangkat: 'Penata Muda' },
    { kategori: 'PNS', kode_ruang: 'III/b', nama_pangkat: 'Penata Muda Tk. I' },
    { kategori: 'PNS', kode_ruang: 'IV/a', nama_pangkat: 'Pembina' },
];

// ==========================================
// DATA MASTER — SATUAN KERJA (HIERARKI + ALIAS)
// ==========================================
// Format:
//  - nama:   nama lengkap satker
//  - alias:  singkatan (opsional, null kalau tidak ada)
//  - parent: nama parent (null untuk root)
//
// ⚠️ Parent harus di-define SEBELUM child di array ini.
const SEED_SATKER: Array<{
    nama: string;
    alias: string | null;
    parent: string | null;
}> = [
    // === Root ===
    { nama: 'Dinas Pariwisata', alias: 'Dispar', parent: null },

    // === Level 2: Sekretariat ===
    { nama: 'Sekretariat', alias: 'Sekret', parent: 'Dinas Pariwisata' },

    // === Level 3: Sub Bagian (parent: Sekretariat) ===
    {
        nama: 'Sub Bagian Umum dan Kepegawaian',
        alias: 'Subbag Umum',
        parent: 'Sekretariat',
    },
    {
        nama: 'Sub Bagian Perencanaan, Keuangan dan Aset',
        alias: 'Subbag Perencanaan',
        parent: 'Sekretariat',
    },

    // === Level 2: Bidang Pemasaran ===
    {
        nama: 'Bidang Pemasaran Pariwisata',
        alias: 'Bid. Pemasaran',
        parent: 'Dinas Pariwisata',
    },

    // === Level 3: Seksi di Bidang Pemasaran ===
    {
        nama: 'Seksi Promosi Wisata',
        alias: 'Seksi Promosi',
        parent: 'Bidang Pemasaran Pariwisata',
    },
    {
        nama: 'Seksi Data dan Informasi Pariwisata',
        alias: 'Seksi Data',
        parent: 'Bidang Pemasaran Pariwisata',
    },

    // === Level 2: Bidang Pengembangan Destinasi ===
    {
        nama: 'Bidang Pengembangan Destinasi',
        alias: 'Bid. Destinasi',
        parent: 'Dinas Pariwisata',
    },

    // === Level 3: Seksi di Bidang Pengembangan Destinasi ===
    {
        nama: 'Seksi Pengelolaan Kawasan Pariwisata',
        alias: 'Seksi Kawasan',
        parent: 'Bidang Pengembangan Destinasi',
    },
    {
        nama: 'Seksi Pemberdayaan Masyarakat Wisata',
        alias: 'Seksi Pemberdayaan',
        parent: 'Bidang Pengembangan Destinasi',
    },
    {
        nama: 'Seksi Pembinaan Usaha Pariwisata',
        alias: 'Seksi Pembinaan',
        parent: 'Bidang Pengembangan Destinasi',
    },
];

const SEED_STATUS_PEGAWAI = ['Aktif', 'Cuti', 'Pensiun'];

const SEED_JABATAN = [
    {
        nama_jabatan: 'Kepala Dinas Pariwisata',
        jenis: 'Struktural',
        eselon: 'JPT Pratama',
    },
    {
        nama_jabatan: 'Sekretaris Dinas Pariwisata',
        jenis: 'Struktural',
        eselon: 'Administrator',
    },
    {
        nama_jabatan: 'Kepala Sub Bagian Umum dan Kepegawaian',
        jenis: 'Struktural',
        eselon: 'Pengawas',
    },
];

// ==========================================
// HELPER — AUTO-SEED ADMIN (idempotent)
// ==========================================
// Cek login dulu — kalau 401, jalankan CLI seeder.
//
// Perintah seeder (dari backend/Makefile target `seed-admin`):
//   cd backend && go run cmd/seed/main.go
//
// Seeder idempotent:
//   - Kalau admin sudah ada → skip (tidak error)
//   - Kalau belum ada → insert admin
async function ensureAdminExists(api: APIRequestContext): Promise<void> {
    const loginCheck = await api.post(`${API_PREFIX}/auth/login`, {
        data: { nip: E2E_NIP, password: E2E_PASSWORD },
    });

    if (loginCheck.ok()) {
        console.log('[E2E Seed] ⏭️  Admin sudah ada');
        return;
    }

    console.log('[E2E Seed] 🔧 Admin belum ada — auto-seed via CLI...');

    // Naik dari frontend/e2e/ → frontend/ → project-root → backend/
    const projectRoot = resolve(__dirname, '..', '..');
    const backendDir = resolve(projectRoot, 'backend');

    if (!existsSync(backendDir)) {
        throw new Error(
            `[E2E Seed] ❌ Folder backend tidak ditemukan: ${backendDir}\n` +
            `       Pastikan global-setup.ts ada di frontend/e2e/.`
        );
    }

    try {
        // ✅ Command yang BENAR (dari Makefile target `seed-admin`):
        //    `go run cmd/seed/main.go` — TANPA argumen.
        //
        // Env override:
        //  - BOOTSTRAP_ADMIN_NIP       → paksa sama dengan E2E_NIP
        //  - BOOTSTRAP_ADMIN_PASSWORD  → paksa sama dengan E2E_PASSWORD
        //  - APP_ENV                   → 'development' (agar password opsional)
        //  - DATABASE_URL              → teruskan dari env (untuk shard DB)
        //
        // Dengan env override ini, kita TIDAK tergantung .env atau default
        // password di seeder — password admin DIJAMIN sama dengan test.
        execSync('go run cmd/seed/main.go', {
            cwd: backendDir,
            stdio: 'inherit',
            timeout: 60_000,
            env: {
                ...process.env,
                // Teruskan DATABASE_URL dari parent (untuk shard DB)
                DATABASE_URL: process.env.DATABASE_URL || '',
                BOOTSTRAP_ADMIN_NIP: E2E_NIP,
                BOOTSTRAP_ADMIN_PASSWORD: E2E_PASSWORD,
                APP_ENV: 'development',
            },
        });

        console.log('[E2E Seed] ✅ Admin berhasil di-seed via CLI');

        // Verifikasi login ulang
        const verifyLogin = await api.post(`${API_PREFIX}/auth/login`, {
            data: { nip: E2E_NIP, password: E2E_PASSWORD },
        });

        if (!verifyLogin.ok()) {
            const text = await verifyLogin.text();
            throw new Error(
                `[E2E Seed] ❌ Login tetap gagal setelah seed: ` +
                `${verifyLogin.status()} — ${text}`
            );
        }

        console.log('[E2E Seed] ✅ Verifikasi login berhasil');
    } catch (err) {
        if (err instanceof Error) {
            throw new Error(
                `[E2E Seed] ❌ Gagal auto-seed admin: ${err.message}\n` +
                `       Coba jalankan manual: cd backend && make seed-admin`
            );
        }
        throw err;
    }
}

// ==========================================
// HELPER — SEED ONE (IDEMPOTENT)
// ==========================================
async function seedOne(
    api: APIRequestContext,
    endpoint: string,
    data: Record<string, unknown>,
    label: string
): Promise<number | null> {
    try {
        const res = await api.post(endpoint, { data });

        if (res.status() === 201) {
            console.log(`[E2E Seed] ✅ ${label}`);
            const body = await res.json();
            return body.data?.id ?? null;
        }

        if (res.status() === 409) {
            console.log(`[E2E Seed] ⏭️  ${label} (sudah ada)`);
            return null;
        }

        const text = await res.text();
        console.warn(`[E2E Seed] ⚠️  ${label} — HTTP ${res.status()}: ${text}`);
        return null;
    } catch (err) {
        console.error(`[E2E Seed] ❌ ${label}:`, err);
        return null;
    }
}

// ==========================================
// HELPER — FETCH ID BY FIELD VALUE
// ==========================================
async function fetchIdByName(
    api: APIRequestContext,
    endpoint: string,
    field: string,
    value: string
): Promise<number | null> {
    try {
        const res = await api.get(endpoint);
        if (!res.ok()) return null;

        const body = await res.json();
        const items = body.data ?? [];

        const found = items.find((it: any) => it[field] === value);
        return found?.id ?? null;
    } catch {
        return null;
    }
}

// ==========================================
// GLOBAL SETUP
// ==========================================
export default async function globalSetup() {
    console.log('\n[E2E] ============================================');
    console.log('[E2E] Global Setup — Seed Master Data');
    console.log(`[E2E] Backend URL: ${BACKEND_URL}`);
    console.log(`[E2E] Shard Index: ${SHARD_INDEX || 'local'}`);
    console.log(`[E2E] CI: ${isCI}`);
    console.log('[E2E] ============================================\n');

    const api = await request.newContext({ baseURL: BACKEND_URL });

    try {
        // -----------------------------------------
        // 0. PASTIKAN ADMIN ADA (auto-seed kalau belum)
        // -----------------------------------------
        await ensureAdminExists(api);

        // -----------------------------------------
        // 1. LOGIN — pakai admin dari seeder
        // Cookie jwt otomatis disimpan oleh APIRequestContext
        // -----------------------------------------
        const loginRes = await api.post(`${API_PREFIX}/auth/login`, {
            data: { nip: E2E_NIP, password: E2E_PASSWORD },
        });

        if (!loginRes.ok()) {
            const text = await loginRes.text();
            throw new Error(
                `[E2E Seed] ❌ Login gagal (${loginRes.status()}): ${text}\n` +
                `       Admin sudah di-seed tapi login tetap gagal. ` +
                `Cek kredensial atau DB state.`
            );
        }

        console.log('[E2E Seed] ✅ Login berhasil (cookie jwt tersimpan)');

        // -----------------------------------------
        // 2. SEED JENIS
        // -----------------------------------------
        console.log('[E2E Seed] --- Jenis ---');
        for (const nama of SEED_JENIS) {
            await seedOne(
                api,
                `${API_PREFIX}/jenis`,
                { nama_jenis: nama },
                `jenis: ${nama}`
            );
        }

        // -----------------------------------------
        // 3. SEED ESELON
        // -----------------------------------------
        console.log('[E2E Seed] --- Eselon ---');
        for (const e of SEED_ESELON) {
            await seedOne(
                api,
                `${API_PREFIX}/eselon`,
                { nama_eselon: e.nama_eselon, tingkat: e.tingkat },
                `eselon: ${e.nama_eselon} (tingkat ${e.tingkat})`
            );
        }

        // -----------------------------------------
        // 4. SEED GOLONGAN
        // -----------------------------------------
        console.log('[E2E Seed] --- Golongan ---');
        for (const g of SEED_GOLONGAN) {
            await seedOne(
                api,
                `${API_PREFIX}/golongan`,
                {
                    kategori: g.kategori,
                    kode_ruang: g.kode_ruang,
                    nama_pangkat: g.nama_pangkat,
                    keterangan: '',
                },
                `golongan: ${g.kode_ruang}`
            );
        }

                // -----------------------------------------
        // 5. SEED SATUAN KERJA (HIERARKI + ALIAS)
        // -----------------------------------------
        console.log('[E2E Seed] --- Satuan Kerja ---');

        // Map nama → ID, untuk lookup parent
        const satkerIds = new Map<string, number>();

        for (const s of SEED_SATKER) {
            // Cari parent ID (kalau ada)
            const parentId = s.parent ? satkerIds.get(s.parent) ?? null : null;

            // Kalau parent di-specify tapi tidak ketemu → warn & skip
            if (s.parent && !parentId) {
                console.warn(
                    `[E2E Seed] ⚠️  Skip satker "${s.nama}" — ` +
                    `parent "${s.parent}" tidak ditemukan`
                );
                continue;
            }

            const payload: Record<string, unknown> = {
                nama_satuan_kerja: s.nama,
            };

            if (s.alias) payload.alias = s.alias;
            if (parentId) payload.parent_id = parentId;

            const id = await seedOne(
                api,
                `${API_PREFIX}/satker`,
                payload,
                `satker: ${s.nama}` + (s.parent ? ` (parent: ${s.parent})` : '')
            );

            if (id) {
                satkerIds.set(s.nama, id);
            } else {
                // Kalau 409 (sudah ada), fetch ID-nya
                const existingId = await fetchIdByName(
                    api,
                    `${API_PREFIX}/satker`,
                    'nama_satuan_kerja',
                    s.nama
                );
                if (existingId) {
                    satkerIds.set(s.nama, existingId);
                }
            }
        }   

        // -----------------------------------------
        // 6. SEED STATUS PEGAWAI
        // -----------------------------------------
        console.log('[E2E Seed] --- Status Pegawai ---');
        for (const nama of SEED_STATUS_PEGAWAI) {
            await seedOne(
                api,
                `${API_PREFIX}/status-pegawai`,
                { nama_status: nama },
                `status: ${nama}`
            );
        }

        // -----------------------------------------
        // 7. SEED JABATAN (butuh jenis_id & eselon_id)
        // -----------------------------------------
        console.log('[E2E Seed] --- Jabatan ---');

        // Ambil ID Jenis
        const jenisIds = new Map<string, number>();
        for (const nama of SEED_JENIS) {
            const id = await fetchIdByName(
                api,
                `${API_PREFIX}/jenis`,
                'nama_jenis',
                nama
            );
            if (id) jenisIds.set(nama, id);
        }

        // Ambil ID Eselon
        const eselonIds = new Map<string, number>();
        for (const e of SEED_ESELON) {
            const id = await fetchIdByName(
                api,
                `${API_PREFIX}/eselon`,
                'nama_eselon',
                e.nama_eselon
            );
            if (id) eselonIds.set(e.nama_eselon, id);
        }

        // Seed Jabatan
        for (const j of SEED_JABATAN) {
            const jenisId = jenisIds.get(j.jenis);
            const eselonId = eselonIds.get(j.eselon);

            if (!jenisId || !eselonId) {
                console.warn(
                    `[E2E Seed] ⚠️  Skip jabatan "${j.nama_jabatan}" — ` +
                    `jenis_id=${jenisId ?? 'null'}, eselon_id=${eselonId ?? 'null'}`
                );
                continue;
            }

            await seedOne(
                api,
                `${API_PREFIX}/jabatan`,
                {
                    nama_jabatan: j.nama_jabatan,
                    jenis_id: jenisId,
                    eselon_id: eselonId,
                },
                `jabatan: ${j.nama_jabatan}`
            );
        }

        console.log('\n[E2E] ============================================');
        console.log('[E2E] Global Setup — Selesai');
        console.log('[E2E] ============================================\n');
    } catch (err) {
        console.error('[E2E Seed] ❌ Error global:', err);
        throw err;   // ← PENTING: throw, biar Playwright fail global setup
    } finally {
        await api.dispose();
    }
}
import { request, type APIRequestContext } from '@playwright/test';

// ==========================================
// KONFIGURASI
// ==========================================
const BACKEND_URL = 'http://localhost:8080';
const API_PREFIX = '/api/v1';
const E2E_NIP = 'e2eadmin001';
const E2E_PASSWORD = 'e2eadmin12345';

// ==========================================
// DATA MASTER — diambil dari Excel Data Pegawai
// ==========================================

// Kolom K — Jenis Jabatan
const SEED_JENIS = ['Struktural', 'JFT', 'JFU'];

// Kolom E — Eselon (buang '-')
// ← UPDATE: tambah tingkat (1-4)
const SEED_ESELON = [
    { nama_eselon: 'JPT Pratama', tingkat: 1 },
    { nama_eselon: 'Administrator', tingkat: 2 },
    { nama_eselon: 'Pengawas', tingkat: 3 },
];

// Kolom H — Golongan
const SEED_GOLONGAN = [
    { kategori: 'PNS', kode_ruang: 'III/a', nama_pangkat: 'Penata Muda' },
    { kategori: 'PNS', kode_ruang: 'III/b', nama_pangkat: 'Penata Muda Tk. I' },
    { kategori: 'PNS', kode_ruang: 'IV/a', nama_pangkat: 'Pembina' },
];

// Kolom B — Satuan Kerja (buang prefix '- ')
const SEED_SATKER = [
    'Dinas Pariwisata',
    'Sekretariat',
    'Sub Bagian Umum dan Kepegawaian',
    'Sub Bagian Perencanaan, Keuangan dan Aset',
    'Bidang Pemasaran Pariwisata',
    'Bidang Pengembangan Destinasi',
];

// Bukan dari Excel — status kepegawaian
const SEED_STATUS_PEGAWAI = ['Aktif', 'Cuti', 'Pensiun'];

// Kolom C — Jabatan Struktural (butuh eselon_id)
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
// HELPER — SEED ONE (IDEMPOTENT)
// ==========================================
async function seedOne(
    api: APIRequestContext,
    endpoint: string,
    data: Record<string, unknown>,
    headers: Record<string, string>,
    label: string
): Promise<number | null> {
    try {
        const res = await api.post(endpoint, { data, headers });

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
    value: string,
    headers: Record<string, string>
): Promise<number | null> {
    try {
        const res = await api.get(endpoint, { headers });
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
    console.log('[E2E] ============================================\n');

    const api = await request.newContext({ baseURL: BACKEND_URL });

    try {
        // -----------------------------------------
        // 0. REGISTER ADMIN (idempotent)
        // -----------------------------------------
        const registerRes = await api.post(`${API_PREFIX}/auth/register`, {
            data: {
                nip: E2E_NIP,
                password: E2E_PASSWORD,
                role: 'admin',
            },
        });

        if (registerRes.status() === 201) {
            console.log('[E2E Seed] ✅ Admin dibuat');
        } else if (registerRes.status() === 409) {
            console.log('[E2E Seed] ⏭️  Admin sudah ada');
        } else {
            const text = await registerRes.text();
            console.warn(
                `[E2E Seed] ⚠️  Register admin — HTTP ${registerRes.status()}: ${text}`
            );
        }

        // -----------------------------------------
        // 1. LOGIN
        // -----------------------------------------
        const loginRes = await api.post(`${API_PREFIX}/auth/login`, {
            data: { nip: E2E_NIP, password: E2E_PASSWORD },
        });

        if (!loginRes.ok()) {
            const text = await loginRes.text();
            console.error(`[E2E Seed] ❌ Login gagal (${loginRes.status()}): ${text}`);
            return;
        }

        const loginBody = await loginRes.json();
        const token = loginBody.data?.token ?? loginBody.token;

        if (!token) {
            console.error('[E2E Seed] ❌ Token tidak ditemukan di response login');
            console.error('[E2E Seed] Response:', JSON.stringify(loginBody));
            return;
        }

        const headers = {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
        };

        // -----------------------------------------
        // 2. SEED JENIS
        // -----------------------------------------
        console.log('[E2E Seed] --- Jenis ---');
        for (const nama of SEED_JENIS) {
            await seedOne(
                api,
                `${API_PREFIX}/jenis`,
                { nama_jenis: nama },
                headers,
                `jenis: ${nama}`
            );
        }

        // -----------------------------------------
        // 3. SEED ESELON
        // ← UPDATE: kirim tingkat
        // -----------------------------------------
        console.log('[E2E Seed] --- Eselon ---');
        for (const e of SEED_ESELON) {
            await seedOne(
                api,
                `${API_PREFIX}/eselon`,
                { nama_eselon: e.nama_eselon, tingkat: e.tingkat },
                headers,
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
                headers,
                `golongan: ${g.kode_ruang}`
            );
        }

        // -----------------------------------------
        // 5. SEED SATUAN KERJA
        // -----------------------------------------
        console.log('[E2E Seed] --- Satuan Kerja ---');
        for (const nama of SEED_SATKER) {
            await seedOne(
                api,
                `${API_PREFIX}/satker`,
                { nama_satuan_kerja: nama },
                headers,
                `satker: ${nama}`
            );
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
                headers,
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
                nama,
                headers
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
                e.nama_eselon,
                headers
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
                headers,
                `jabatan: ${j.nama_jabatan}`
            );
        }

        console.log('\n[E2E] ============================================');
        console.log('[E2E] Global Setup — Selesai');
        console.log('[E2E] ============================================\n');
    } catch (err) {
        console.error('[E2E Seed] ❌ Error global:', err);
    } finally {
        await api.dispose();
    }
}
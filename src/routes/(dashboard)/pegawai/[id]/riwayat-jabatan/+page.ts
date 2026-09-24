import { pegawaiService } from '$lib/services/pegawaiService';
import { riwayatJabatanService } from '$lib/services/riwayatJabatanService';
import { jabatanService } from '$lib/services/jabatanService';
import { satkerService } from '$lib/services/satkerService';
import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
    const pegawaiID = Number(params.id);

    if (!pegawaiID || pegawaiID <= 0) {
        throw error(400, 'ID pegawai tidak valid');
    }

    try {
        // Fetch info pegawai dulu — kalau gagal, baru 404
        const pegawai = await pegawaiService.getById(pegawaiID, fetch);

        // Fetch parallel untuk data lain
        const [listRiwayat, listJabatan, listSatker] = await Promise.all([
            riwayatJabatanService.getByPegawaiID(pegawaiID, fetch).catch(() => []),
            jabatanService.getAll(fetch).catch(() => []),
            satkerService.getAll(fetch).catch(() => [])
        ]);

        return {
            pegawai,
            listRiwayat,
            listJabatan,
            listSatker,
            error: null
        };
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : 'Gagal memuat data';

        console.error('[load riwayat-jabatan]', err);

        if (message.toLowerCase().includes('not found') || message.includes('404')) {
            throw error(404, 'Pegawai tidak ditemukan');
        }

        return {
            pegawai: null,
            listRiwayat: [],
            listJabatan: [],
            listSatker: [],
            error: message
        };
    }
};
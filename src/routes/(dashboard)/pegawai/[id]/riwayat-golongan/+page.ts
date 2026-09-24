import { pegawaiService } from '$lib/services/pegawaiService';
import { riwayatGolonganService } from '$lib/services/riwayatGolonganService';
import { golonganService } from '$lib/services/golonganService';
import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
    const pegawaiID = Number(params.id);

    // Validasi ID
    if (!pegawaiID || pegawaiID <= 0) {
        throw error(400, 'ID pegawai tidak valid');
    }

    try {
        // Parallel fetch:
        // 1. Info pegawai (untuk header)
        // 2. List riwayat golongan pegawai ini
        // 3. Master golongan (untuk dropdown di modal)
        const [pegawai, listRiwayat, listGolongan] = await Promise.all([
            pegawaiService.getById(pegawaiID, fetch),
            riwayatGolonganService.getByPegawaiID(pegawaiID, fetch),
            golonganService.getAll(fetch)
        ]);

        return {
            pegawai,
            listRiwayat,
            listGolongan,
            error: null
        };
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : 'Gagal memuat data riwayat golongan';

        // Kalau pegawai tidak ditemukan → throw 404
        if (message.toLowerCase().includes('not found')) {
            throw error(404, 'Pegawai tidak ditemukan');
        }

        // Error lain → return dengan error message
        return {
            pegawai: null,
            listRiwayat: [],
            listGolongan: [],
            error: message
        };
    }
};
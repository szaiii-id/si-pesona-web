import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';
import { pengajuanCutiService } from '$lib/services/pengajuanCutiService';

export const load: PageLoad = async ({ params, fetch }) => {
    const id = Number(params.id);

    if (!id || isNaN(id)) {
        throw error(400, 'ID pengajuan cuti tidak valid');
    }

    try {
        const cuti = await pengajuanCutiService.getById(id, fetch);

        if (!cuti) {
            throw error(404, 'Pengajuan cuti tidak ditemukan');
        }

        return {
            cuti
        };
    } catch (err: any) {
        if (err?.status) throw err;
        throw error(500, err?.message || 'Gagal memuat data cuti');
    }
};
import { pengajuanCutiService } from '$lib/services/pengajuanCutiService';
import { jenisCutiService } from '$lib/services/jenisCutiService';
import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch }) => {
    try {
        const [cuti, jenisCutiList] = await Promise.all([
            pengajuanCutiService.getById(Number(params.id), fetch),
            jenisCutiService.getAll(fetch)
        ]);

        return { cuti, jenisCutiList, error: null };
    } catch (err: any) {
        throw error(404, err.message || 'Pengajuan cuti tidak ditemukan');
    }
};
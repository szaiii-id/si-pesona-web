import { golonganService } from '$lib/services/golonganService';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
    try {
        const listGolongan = await golonganService.getAll(fetch);

        return {
            listGolongan,
            error: null
        };
    } catch (error: any) {
        return {
            listGolongan: [],
            error: error.message || 'Gagal memuat data master golongan'
        };
    }
};
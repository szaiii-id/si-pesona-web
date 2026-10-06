import { jenisCutiService } from '$lib/services/jenisCutiService';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
    try {
        const listJenisCuti = await jenisCutiService.getAll(fetch);

        return {
            listJenisCuti,
            error: null
        };
    } catch (error: any) {
        return {
            listJenisCuti: [],
            error: error.message || 'Gagal memuat data jenis cuti'
        };
    }
};
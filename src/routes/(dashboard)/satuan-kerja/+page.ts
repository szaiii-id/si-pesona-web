import { satkerService } from '$lib/services/satkerService';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
    try {
        // Fetch paralel: tree (untuk tampilan) + flat (untuk dropdown parent)
        const [satkersTree, satkersFlat] = await Promise.all([
            satkerService.getTree(fetch),
            satkerService.getAll(fetch)
        ]);

        return {
            satkersTree,
            satkersFlat,
            error: null
        };
    } catch (error: unknown) {
        const message =
            error instanceof Error
                ? error.message
                : 'Gagal memuat data satuan kerja';

        return {
            satkersTree: [],
            satkersFlat: [],
            error: message
        };
    }
};
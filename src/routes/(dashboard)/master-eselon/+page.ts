import { eselonService } from '$lib/services/eselonService';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
    try {
        const listEselon = await eselonService.getAll(fetch);
        
        return {
            listEselon,
            error: null
        };
    } catch (error: any) {
        return {
            listEselon: [],
            error: error.message || 'Gagal memuat data eselon'
        };
    }
};
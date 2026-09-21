import { jenisService } from '$lib/services/jenisService';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
    try {
        const listJenis = await jenisService.getAll(fetch);
        
        return {
            listJenis,
            error: null
        };
    } catch (error: any) {
        return {
            listJenis: [],
            error: error.message || 'Gagal memuat data jenis'
        };
    }
};
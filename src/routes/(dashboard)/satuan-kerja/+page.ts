import { satkerService } from '$lib/services/satkerService';
import type { PageLoad } from './$types';

// Tangkap object { fetch } bawaan SvelteKit
export const load: PageLoad = async ({ fetch }) => {
    try {
        // Oper fetch tersebut ke dalam service
        const satkers = await satkerService.getAll(fetch);
        
        return {
            satkers,
            error: null
        };
    } catch (error: any) {
        return {
            satkers: [],
            error: error.message || 'Gagal memuat data satuan kerja'
        };
    }
};
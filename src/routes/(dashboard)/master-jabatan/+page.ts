import { jabatanService } from '$lib/services/jabatanService';
import { jenisService } from '$lib/services/jenisService';
import { eselonService } from '$lib/services/eselonService';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
    try {
        // Tarik ketiga data secara bersamaan agar lebih cepat (Paralel)
        const [listJabatan, listJenis, listEselon] = await Promise.all([
            jabatanService.getAll(fetch),
            jenisService.getAll(fetch),
            eselonService.getAll(fetch)
        ]);
        
        return {
            listJabatan,
            listJenis,
            listEselon,
            error: null
        };
    } catch (error: any) {
        return {
            listJabatan: [],
            listJenis: [],
            listEselon: [],
            error: error.message || 'Gagal memuat data master jabatan'
        };
    }
};
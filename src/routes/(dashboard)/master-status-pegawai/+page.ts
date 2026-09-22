import { statusPegawaiService } from '$lib/services/statusPegawaiService';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
    try {
        const listStatusPegawai = await statusPegawaiService.getAll(fetch);

        return {
            listStatusPegawai,
            error: null
        };
    } catch (error: any) {
        return {
            listStatusPegawai: [],
            error: error.message || 'Gagal memuat data master status pegawai'
        };
    }
};
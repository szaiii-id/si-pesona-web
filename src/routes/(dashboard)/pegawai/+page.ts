import { pegawaiService } from '$lib/services/pegawaiService';
import { statusPegawaiService } from '$lib/services/statusPegawaiService';
import { golonganService } from '$lib/services/golonganService';
import { jabatanService } from '$lib/services/jabatanService';
import { satkerService } from '$lib/services/satkerService';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url }) => {
    const search = url.searchParams.get('search') ?? '';
    const page = Number(url.searchParams.get('page') ?? '1');
    const limit = Number(url.searchParams.get('limit') ?? '10');

    try {
        // Parallel fetch: data utama + dropdown referensi
        const [pegawaiList, statusList, golonganList, jabatanList, satkerList] =
            await Promise.all([
                pegawaiService.getAll(search, page, limit, fetch),
                statusPegawaiService.getAll(fetch),
                golonganService.getAll(fetch),
                jabatanService.getAll(fetch),
                satkerService.getAll(fetch)
            ]);

        return {
            pegawaiList,
            statusList,
            golonganList,
            jabatanList,
            satkerList,
            search,
            error: null
        };
    } catch (error: unknown) {
        const message =
            error instanceof Error ? error.message : 'Gagal memuat data pegawai';

        return {
            pegawaiList: {
                data: [],
                pagination: { page: 1, limit: 10, total: 0, total_pages: 0 }
            },
            statusList: [],
            golonganList: [],
            jabatanList: [],
            satkerList: [],
            search,
            error: message
        };
    }
};
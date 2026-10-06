import { kuotaCutiService } from '$lib/services/kuotaCutiService';
import { jenisCutiService } from '$lib/services/jenisCutiService';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url }) => {
    const tahun = Number(url.searchParams.get('tahun') ?? new Date().getFullYear());
    const jenisCutiId = Number(url.searchParams.get('jenis_cuti_id') ?? '0');
    const search = url.searchParams.get('search') ?? '';
    const page = Number(url.searchParams.get('page') ?? '1');
    const limit = Number(url.searchParams.get('limit') ?? '10');

    try {
        const [kuotaList, jenisCutiList] = await Promise.all([
            kuotaCutiService.getAll(
                {
                    tahun,
                    jenis_cuti_id: jenisCutiId || undefined,
                    search: search || undefined,
                    page,
                    limit
                },
                fetch
            ),
            jenisCutiService.getAll(fetch)
        ]);

        return {
            kuotaList,
            jenisCutiList,
            filter: { tahun, jenisCutiId, search, page, limit },
            error: null
        };
    } catch (error: any) {
        return {
            kuotaList: {
                data: [],
                pagination: { page: 1, limit: 10, total: 0, total_pages: 0 }
            },
            jenisCutiList: [],
            filter: { tahun, jenisCutiId, search, page, limit },
            error: error.message || 'Gagal memuat data kuota cuti'
        };
    }
};
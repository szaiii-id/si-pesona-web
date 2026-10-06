import { pengajuanCutiService } from '$lib/services/pengajuanCutiService';
import { jenisCutiService } from '$lib/services/jenisCutiService';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url }) => {
    const search = url.searchParams.get('search') ?? '';
    const jenisCutiId = Number(url.searchParams.get('jenis_cuti_id') ?? '0');
    const status = url.searchParams.get('status') ?? '';
    const page = Number(url.searchParams.get('page') ?? '1');
    const limit = Number(url.searchParams.get('limit') ?? '10');

    try {
        const [cutiList, jenisCutiList] = await Promise.all([
            pengajuanCutiService.getAll(
                {
                    search: search || undefined,
                    jenis_cuti_id: jenisCutiId || undefined,
                    status: status || undefined,
                    page,
                    limit
                },
                fetch
            ),
            jenisCutiService.getAll(fetch)
        ]);

        return {
            cutiList,
            jenisCutiList,
            filter: { search, jenisCutiId, status, page, limit },
            error: null
        };
    } catch (error: any) {
        return {
            cutiList: {
                data: [],
                pagination: { page: 1, limit: 10, total: 0, total_pages: 0 }
            },
            jenisCutiList: [],
            filter: { search, jenisCutiId, status, page, limit },
            error: error.message || 'Gagal memuat data cuti'
        };
    }
};
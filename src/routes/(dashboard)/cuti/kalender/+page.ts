import { satkerService } from '$lib/services/satkerService';
import { jenisCutiService } from '$lib/services/jenisCutiService';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
	try {
		const [satuanKerjaList, jenisCutiList] = await Promise.all([
			satkerService.getAll(fetch),
			jenisCutiService.getAll(fetch)
		]);
		return { satuanKerjaList, jenisCutiList, error: null as string | null };
	} catch (error) {
		return {
			satuanKerjaList: [],
			jenisCutiList: [],
			error: error instanceof Error ? error.message : 'Gagal memuat data kalender cuti'
		};
	}
};

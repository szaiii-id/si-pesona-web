import { pengajuanCutiService } from '$lib/services/pengajuanCutiService';
import { jenisCutiService } from '$lib/services/jenisCutiService';
import { instansiService } from '$lib/services/instansiService';
import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch }) => {
	try {
		const [cuti, jenisCutiList, instansi] = await Promise.all([
			pengajuanCutiService.getById(Number(params.id), fetch),
			jenisCutiService.getAll(fetch),
			instansiService.get(fetch).catch(() => null)
		]);

		return { cuti, jenisCutiList, instansi, error: null };
	} catch (err: any) {
		throw error(404, err.message || 'Pengajuan cuti tidak ditemukan');
	}
};

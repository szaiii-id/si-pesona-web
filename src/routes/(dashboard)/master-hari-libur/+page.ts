import { hariLiburService } from '$lib/services/hariLiburService';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
	try {
		const [list, status] = await Promise.all([
			hariLiburService.list({}, fetch),
			hariLiburService.status(fetch)
		]);
		return { list, status, error: null as string | null };
	} catch (error) {
		return {
			list: [],
			status: null,
			error: error instanceof Error ? error.message : 'Gagal memuat data hari libur'
		};
	}
};

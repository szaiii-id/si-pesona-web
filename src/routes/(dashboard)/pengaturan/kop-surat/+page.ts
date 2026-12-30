import { instansiService } from '$lib/services/instansiService';
import type { Instansi } from '$lib/types/instansi';
import type { PageLoad } from './$types';

export const ssr = false;
export const prerender = false;

export const load: PageLoad = async () => {
	try {
		const instansi = await instansiService.get();
		return { instansi, error: null as string | null };
	} catch (error) {
		return {
			instansi: null as Instansi | null,
			error: error instanceof Error ? error.message : 'Gagal memuat pengaturan instansi'
		};
	}
};

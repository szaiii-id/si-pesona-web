import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';
import { kwitansiService } from '$lib/services/kwitansiService';

export const load: PageLoad = async ({ params, fetch }) => {
	const id = Number(params.id);
	if (!Number.isInteger(id) || id <= 0) throw error(400, 'ID kwitansi tidak valid');
	try {
		const kwitansi = await kwitansiService.getById(id, fetch);
		return { kwitansi };
	} catch (err: unknown) {
		if (err && typeof err === 'object' && 'status' in err) throw err;
		const message = err instanceof Error ? err.message : 'Gagal memuat kwitansi';
		if (message.toLowerCase().includes('tidak ditemukan')) throw error(404, message);
		if (message.toLowerCase().includes('akses')) throw error(403, message);
		throw error(500, message);
	}
};

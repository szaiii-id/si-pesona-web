import { apiClient } from '../api/client';
import type { CutiKalenderFilter, CutiKalenderResponse } from '../types/cuti_kalender';

const ENDPOINT = '/cuti/kalender';

export const cutiKalenderService = {
	getKalender: async (
		filter: CutiKalenderFilter,
		customFetch?: typeof fetch
	): Promise<CutiKalenderResponse> => {
		const params = new URLSearchParams();
		params.set('mulai', filter.mulai);
		params.set('selesai', filter.selesai);
		if (filter.bulan) params.set('bulan', filter.bulan);
		if (filter.ringkasan_mulai) params.set('ringkasan_mulai', filter.ringkasan_mulai);
		if (filter.ringkasan_selesai) params.set('ringkasan_selesai', filter.ringkasan_selesai);
		if (filter.satuan_kerja_id) params.set('satuan_kerja_id', String(filter.satuan_kerja_id));
		if (filter.jenis_cuti_id) params.set('jenis_cuti_id', String(filter.jenis_cuti_id));
		if (filter.q) params.set('q', filter.q);
		return apiClient.get<CutiKalenderResponse>(`${ENDPOINT}?${params.toString()}`, {
			customFetch
		});
	}
};

import { apiClient, BASE_URL } from '$lib/api/client';
import type { Instansi, UpdateInstansiRequest } from '$lib/types/instansi';
import type { KopBackfillResponse, KopSnapshotListResponse } from '$lib/types/kopSnapshot';

const ENDPOINT = '/pengaturan/instansi';

function logoVersion(instansi: Instansi | null): string {
	if (!instansi) return '';
	return encodeURIComponent(instansi.logo_updated_at || instansi.updated_at || '');
}

export function instansiLogoUrl(instansi: Instansi | null): string {
	if (!instansi?.has_logo) return '';
	return `${BASE_URL}${ENDPOINT}/logo?v=${logoVersion(instansi)}`;
}

export const instansiService = {
	get: async (customFetch?: typeof fetch): Promise<Instansi> => {
		if (customFetch) {
			return apiClient.get<Instansi>(ENDPOINT, { customFetch });
		}
		return apiClient.get<Instansi>(ENDPOINT);
	},

	update: async (data: UpdateInstansiRequest): Promise<Instansi> => {
		return apiClient.put<Instansi>(ENDPOINT, data);
	},

	uploadLogo: async (file: File): Promise<Instansi> => {
		const form = new FormData();
		form.append('logo', file);
		return apiClient.upload<Instansi>(`${ENDPOINT}/logo`, form);
	},

	deleteLogo: async (): Promise<Instansi> => {
		return apiClient.delete<Instansi>(`${ENDPOINT}/logo`);
	},

	listKopSnapshots: async (): Promise<KopSnapshotListResponse> => {
		return apiClient.get<KopSnapshotListResponse>('/pengaturan-instansi/kop-snapshots');
	},

	backfillKopSnapshots: async (): Promise<KopBackfillResponse> => {
		return apiClient.post<KopBackfillResponse>('/pengaturan-instansi/kop-snapshots/backfill');
	}
};

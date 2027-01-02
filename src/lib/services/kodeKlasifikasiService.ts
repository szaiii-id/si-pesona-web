import { apiClient, triggerDownload } from '../api/client';
import type {
	CreateKodeKlasifikasiRequest,
	KodeKlasifikasi,
	KodeKlasifikasiFilter,
	KodeKlasifikasiImportPreview,
	KodeKlasifikasiListResponse,
	KodeKlasifikasiTreeResponse,
	PatchKodeKlasifikasiRequest,
	UpdateKodeKlasifikasiRequest
} from '../types/kodeKlasifikasi';

const ENDPOINT = '/kode-klasifikasi';

function buildQuery(filter: KodeKlasifikasiFilter): string {
	const params = new URLSearchParams();
	if (filter.q?.trim()) params.set('q', filter.q.trim());
	if (filter.rumpun?.trim()) params.set('rumpun', filter.rumpun.trim());
	if (filter.fungsi?.trim()) params.set('fungsi', filter.fungsi.trim());
	if (filter.favorit !== undefined && filter.favorit !== '') {
		params.set('favorit', String(filter.favorit));
	}
	if (filter.selectable !== undefined && filter.selectable !== '') {
		params.set('selectable', String(filter.selectable));
	}
	if (filter.aktif !== undefined && filter.aktif !== '') {
		params.set('aktif', String(filter.aktif));
	}
	if (filter.page) params.set('page', String(filter.page));
	if (filter.limit) params.set('limit', String(filter.limit));
	return params.toString();
}

export const kodeKlasifikasiService = {
	list: async (
		filter: KodeKlasifikasiFilter = {},
		customFetch?: typeof fetch
	): Promise<KodeKlasifikasiListResponse> => {
		const query = buildQuery(filter);
		return apiClient.get<KodeKlasifikasiListResponse>(query ? `${ENDPOINT}?${query}` : ENDPOINT, {
			customFetch
		});
	},

	getByKode: async (kode: string, customFetch?: typeof fetch): Promise<KodeKlasifikasi> => {
		return apiClient.get<KodeKlasifikasi>(`${ENDPOINT}/${encodeURIComponent(kode)}`, {
			customFetch
		});
	},

	tree: async (
		root?: string,
		includeInactive = false,
		customFetch?: typeof fetch
	): Promise<KodeKlasifikasiTreeResponse> => {
		const params = new URLSearchParams();
		if (root?.trim()) params.set('root', root.trim());
		if (includeInactive) params.set('include_inactive', 'true');
		const query = params.toString();
		return apiClient.get<KodeKlasifikasiTreeResponse>(
			query ? `${ENDPOINT}/tree?${query}` : `${ENDPOINT}/tree`,
			{ customFetch }
		);
	},

	create: async (payload: CreateKodeKlasifikasiRequest): Promise<KodeKlasifikasi> => {
		return apiClient.post<KodeKlasifikasi>(ENDPOINT, payload);
	},

	update: async (kode: string, payload: UpdateKodeKlasifikasiRequest): Promise<KodeKlasifikasi> => {
		return apiClient.put<KodeKlasifikasi>(`${ENDPOINT}/${encodeURIComponent(kode)}`, payload);
	},

	patch: async (kode: string, payload: PatchKodeKlasifikasiRequest): Promise<KodeKlasifikasi> => {
		return apiClient.patch<KodeKlasifikasi>(`${ENDPOINT}/${encodeURIComponent(kode)}`, payload);
	},

	delete: async (kode: string): Promise<void> => {
		return apiClient.delete<void>(`${ENDPOINT}/${encodeURIComponent(kode)}`);
	},

	previewImport: async (file: File): Promise<KodeKlasifikasiImportPreview> => {
		const form = new FormData();
		form.append('file', file, file.name);
		return apiClient.upload<KodeKlasifikasiImportPreview>(`${ENDPOINT}/import/preview`, form);
	},

	import: async (file: File): Promise<KodeKlasifikasiImportPreview> => {
		const form = new FormData();
		form.append('file', file, file.name);
		return apiClient.upload<KodeKlasifikasiImportPreview>(`${ENDPOINT}/import`, form);
	},

	exportCSV: async (): Promise<void> => {
		const { blob, filename } = await apiClient.download(`${ENDPOINT}/export`);
		triggerDownload(blob, filename || 'kode_klasifikasi_arsip.csv');
	}
};

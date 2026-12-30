import { apiClient, triggerDownload } from '$lib/api/client';

const ENDPOINT = '/pegawai';

export async function exportPegawai(search: string = ''): Promise<void> {
	const params = new URLSearchParams({ search });
	const { blob, filename } = await apiClient.download(`${ENDPOINT}/export?${params}`);
	triggerDownload(blob, filename || 'pegawai-export.xlsx');
}

export async function downloadTemplate(): Promise<void> {
	const { blob, filename } = await apiClient.download(`${ENDPOINT}/import/template`);
	triggerDownload(blob, filename || 'pegawai-template.xlsx');
}

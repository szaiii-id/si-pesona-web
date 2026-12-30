import { apiClient, triggerDownload } from '$lib/api/client';

const ENDPOINT = '/kuota-cuti';

export async function exportKuotaCuti(): Promise<void> {
	const { blob, filename } = await apiClient.download(`${ENDPOINT}/export`);
	triggerDownload(blob, filename || 'kuota-cuti-export.xlsx');
}

export async function downloadTemplateKuotaCuti(): Promise<void> {
	const { blob, filename } = await apiClient.download(`${ENDPOINT}/import/template`);
	triggerDownload(blob, filename || 'kuota-cuti-template.xlsx');
}

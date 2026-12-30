import { apiClient } from '$lib/api/client';
import type { ImportPreviewResponse, ImportCommitResponse } from '$lib/types/kuota_cuti_import';

const ENDPOINT = '/kuota-cuti';

function buildForm(file: File): FormData {
	const formData = new FormData();
	formData.append('file', file);
	return formData;
}

export async function previewImportKuotaCuti(file: File): Promise<ImportPreviewResponse> {
	return apiClient.upload<ImportPreviewResponse>(`${ENDPOINT}/import/preview`, buildForm(file));
}

export async function commitImportKuotaCuti(file: File): Promise<ImportCommitResponse> {
	return apiClient.upload<ImportCommitResponse>(`${ENDPOINT}/import`, buildForm(file));
}

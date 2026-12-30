import { apiClient } from '$lib/api/client';
import type { ImportPreviewResponse, ImportCommitResponse } from '$lib/types/pegawai_import';

const ENDPOINT = '/pegawai';

function buildForm(file: File): FormData {
	const formData = new FormData();
	formData.append('file', file);
	return formData;
}

export async function previewImport(file: File): Promise<ImportPreviewResponse> {
	return apiClient.upload<ImportPreviewResponse>(`${ENDPOINT}/import/preview`, buildForm(file));
}

export async function commitImport(file: File): Promise<ImportCommitResponse> {
	return apiClient.upload<ImportCommitResponse>(`${ENDPOINT}/import`, buildForm(file));
}

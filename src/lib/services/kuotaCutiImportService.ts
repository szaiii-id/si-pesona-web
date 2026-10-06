import { BASE_URL } from '$lib/api/client';
import type {
    ImportPreviewResponse,
    ImportCommitResponse
} from '$lib/types/kuota_cuti_import';

const ENDPOINT = '/kuota-cuti';

/**
 * Helper: POST multipart form-data dengan file.
 */
async function postFile<T>(url: string, file: File): Promise<T> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(url, {
        method: 'POST',
        credentials: 'include',
        body: formData,
    });

    // Response JSON
    let result: { message?: string; data?: T };
    try {
        result = await response.json();
    } catch {
        throw new Error(`Response bukan JSON (Status ${response.status})`);
    }

    if (!response.ok) {
        throw new Error(result.message || `HTTP Error: ${response.status}`);
    }

    return result.data as T;
}

/**
 * Preview import — dry-run, tidak commit.
 */
export async function previewImportKuotaCuti(
    file: File
): Promise<ImportPreviewResponse> {
    return postFile<ImportPreviewResponse>(
        `${BASE_URL}${ENDPOINT}/import/preview`,
        file
    );
}

/**
 * Commit import — insert ke DB.
 */
export async function commitImportKuotaCuti(
    file: File
): Promise<ImportCommitResponse> {
    return postFile<ImportCommitResponse>(
        `${BASE_URL}${ENDPOINT}/import`,
        file
    );
}
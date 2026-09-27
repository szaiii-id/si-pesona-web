import { BASE_URL } from '$lib/api/client'; 

const ENDPOINT = '/pegawai';

/**
 * Trigger download file Excel dari response Blob.
 */
function triggerDownload(blob: Blob, filename: string) {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
}

/**
 * Ambil filename dari header Content-Disposition.
 * Fallback ke default kalau tidak ada.
 */
function getFilenameFromResponse(response: Response, fallback: string): string {
    const cd = response.headers.get('Content-Disposition');
    if (!cd) return fallback;

    const match = cd.match(/filename="?([^"]+)"?/);
    return match?.[1] ?? fallback;
}

/**
 * Export Excel — download semua pegawai.
 */
export async function exportPegawai(search: string = ''): Promise<void> {
    const params = new URLSearchParams({ search });

    const response = await fetch(`${BASE_URL}${ENDPOINT}/export?${params}`, {
        method: 'GET',
        credentials: 'include',
    });

    if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(text || `HTTP Error: ${response.status}`);
    }

    const blob = await response.blob();
    const filename = getFilenameFromResponse(response, 'pegawai-export.xlsx');
    triggerDownload(blob, filename);
}

/**
 * Download template import — file Excel kosong + dropdown.
 */
export async function downloadTemplate(): Promise<void> {
    const response = await fetch(`${BASE_URL}${ENDPOINT}/import/template`, {
        method: 'GET',
        credentials: 'include',
    });

    if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(text || `HTTP Error: ${response.status}`);
    }

    const blob = await response.blob();
    const filename = getFilenameFromResponse(response, 'pegawai-template.xlsx');
    triggerDownload(blob, filename);
}
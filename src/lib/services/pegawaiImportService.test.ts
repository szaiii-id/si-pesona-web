import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { previewImport, commitImport } from './pegawaiImportService';
import type {
    ImportPreviewResponse,
    ImportCommitResponse
} from '$lib/types/pegawai_import';

// ==========================================
// MOCK — fetch
// ==========================================
const mockFetch = vi.fn();

beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', mockFetch);
});

afterEach(() => {
    vi.unstubAllGlobals();
});

// ==========================================
// HELPER — bikin mock File
// ==========================================
function buildFile(name = 'test.xlsx'): File {
    return new File(['dummy excel content'], name, {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
}

// Helper — bikin mock Response JSON
function jsonResponse<T>(ok: boolean, status: number, data?: T, message?: string) {
    return {
        ok,
        status,
        json: async () => ({
            message: message ?? (ok ? 'Sukses' : 'Error'),
            data: data ?? null
        })
    };
}

describe('Pegawai Import Service Unit Tests', () => {
    // =========================================
    // 1. PREVIEW IMPORT
    // =========================================
    describe('previewImport', () => {
        it('harus POST multipart ke /pegawai/import/preview (Happy Path)', async () => {
            const mockData: ImportPreviewResponse = {
                total: 10,
                inserted: 8,
                skipped: 2,
                errors: []
            };

            mockFetch.mockResolvedValueOnce(jsonResponse(true, 200, mockData));

            const file = buildFile();
            const result = await previewImport(file);

            expect(mockFetch).toHaveBeenCalledTimes(1);
            const [url, config] = mockFetch.mock.calls[0];
            expect(url).toContain('/pegawai/import/preview');
            expect(config.method).toBe('POST');
            expect(config.credentials).toBe('include');
            expect(config.body).toBeInstanceOf(FormData);

            const formData = config.body as FormData;
            expect(formData.get('file')).toBe(file);

            expect(result).toEqual(mockData);
        });

        it('harus kirim file dengan field name "file"', async () => {
            mockFetch.mockResolvedValueOnce(
                jsonResponse(true, 200, { total: 0, inserted: 0, skipped: 0, errors: [] })
            );

            const file = buildFile('import.xlsx');
            await previewImport(file);

            const config = mockFetch.mock.calls[0][1];
            const formData = config.body as FormData;
            const uploadedFile = formData.get('file') as File;

            expect(uploadedFile).toBe(file);
            expect(uploadedFile.name).toBe('import.xlsx');
        });

        it('harus return response dengan errors (Negative Path)', async () => {
            const mockData: ImportPreviewResponse = {
                total: 3,
                inserted: 1,
                skipped: 0,
                errors: [
                    { row: 3, nip: '123', error: 'NIP tidak valid' },
                    { row: 4, nip: '', error: 'NIP wajib diisi' }
                ]
            };

            mockFetch.mockResolvedValueOnce(jsonResponse(true, 200, mockData));

            const result = await previewImport(buildFile());

            expect(result.errors).toHaveLength(2);
            expect(result.errors[0].row).toBe(3);
            expect(result.errors[0].error).toBe('NIP tidak valid');
        });

        it('harus return empty array jika response data kosong', async () => {
            mockFetch.mockResolvedValueOnce(
                jsonResponse(true, 200, { total: 0, inserted: 0, skipped: 0, errors: [] })
            );

            const result = await previewImport(buildFile());

            expect(result.total).toBe(0);
            expect(result.errors).toEqual([]);
        });

        it('harus throw error jika response !ok (400)', async () => {
            mockFetch.mockResolvedValueOnce(
                jsonResponse(false, 400, null, 'File Excel wajib diupload')
            );

            await expect(previewImport(buildFile())).rejects.toThrow('File Excel wajib diupload');
        });

        it('harus throw error jika response !ok (500)', async () => {
            mockFetch.mockResolvedValueOnce(
                jsonResponse(false, 500, null, 'Internal Server Error')
            );

            await expect(previewImport(buildFile())).rejects.toThrow('Internal Server Error');
        });

        it('harus throw error HTTP status jika message kosong', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: false,
                status: 500,
                json: async () => ({ data: null })
            });

            await expect(previewImport(buildFile())).rejects.toThrow('HTTP Error: 500');
        });

        it('harus throw error jika response bukan JSON', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: true,
                status: 200,
                json: async () => {
                    throw new Error('Unexpected token');
                }
            });

            await expect(previewImport(buildFile())).rejects.toThrow('Response bukan JSON');
        });

        it('harus throw error jika fetch network failure', async () => {
            mockFetch.mockRejectedValueOnce(new Error('Network Error'));

            await expect(previewImport(buildFile())).rejects.toThrow('Network Error');
        });
    });

    // =========================================
    // 2. COMMIT IMPORT
    // =========================================
    describe('commitImport', () => {
        it('harus POST multipart ke /pegawai/import (Happy Path)', async () => {
            const mockData: ImportCommitResponse = {
                total: 10,
                inserted: 8,
                skipped: 2,
                errors: []
            };

            mockFetch.mockResolvedValueOnce(jsonResponse(true, 200, mockData));

            const file = buildFile();
            const result = await commitImport(file);

            expect(mockFetch).toHaveBeenCalledTimes(1);
            const [url, config] = mockFetch.mock.calls[0];
            expect(url).toContain('/pegawai/import');
            expect(url).not.toContain('/preview');
            expect(config.method).toBe('POST');
            expect(config.credentials).toBe('include');

            const formData = config.body as FormData;
            expect(formData.get('file')).toBe(file);

            expect(result).toEqual(mockData);
        });

        it('harus return commit response dengan inserted count', async () => {
            const mockData: ImportCommitResponse = {
                total: 5,
                inserted: 5,
                skipped: 0,
                errors: []
            };

            mockFetch.mockResolvedValueOnce(jsonResponse(true, 200, mockData));

            const result = await commitImport(buildFile());

            expect(result.inserted).toBe(5);
            expect(result.skipped).toBe(0);
        });

        it('harus return commit response dengan skip count', async () => {
            const mockData: ImportCommitResponse = {
                total: 10,
                inserted: 3,
                skipped: 7,
                errors: []
            };

            mockFetch.mockResolvedValueOnce(jsonResponse(true, 200, mockData));

            const result = await commitImport(buildFile());

            expect(result.inserted).toBe(3);
            expect(result.skipped).toBe(7);
        });

        it('harus throw error jika response !ok (400 — strict validation)', async () => {
            mockFetch.mockResolvedValueOnce(
                jsonResponse(false, 400, null, 'Ada error validasi, import dibatalkan')
            );

            await expect(commitImport(buildFile())).rejects.toThrow('Ada error validasi');
        });

        it('harus throw error jika response !ok (500)', async () => {
            mockFetch.mockResolvedValueOnce(
                jsonResponse(false, 500, null, 'Internal Server Error')
            );

            await expect(commitImport(buildFile())).rejects.toThrow('Internal Server Error');
        });

        it('harus throw error HTTP status jika message kosong', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: false,
                status: 500,
                json: async () => ({ data: null })
            });

            await expect(commitImport(buildFile())).rejects.toThrow('HTTP Error: 500');
        });

        it('harus throw error jika response bukan JSON', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: true,
                status: 200,
                json: async () => {
                    throw new Error('Unexpected token');
                }
            });

            await expect(commitImport(buildFile())).rejects.toThrow('Response bukan JSON');
        });

        it('harus throw error jika fetch network failure', async () => {
            mockFetch.mockRejectedValueOnce(new Error('Network Error'));

            await expect(commitImport(buildFile())).rejects.toThrow('Network Error');
        });

        it('harus TIDAK panggil endpoint /preview', async () => {
            mockFetch.mockResolvedValueOnce(
                jsonResponse(true, 200, { total: 0, inserted: 0, skipped: 0, errors: [] })
            );

            await commitImport(buildFile());

            const [url] = mockFetch.mock.calls[0];
            expect(url).not.toContain('/preview');
        });
    });
});
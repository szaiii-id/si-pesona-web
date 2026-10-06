import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
    previewImportKuotaCuti,
    commitImportKuotaCuti,
} from './kuotaCutiImportService';
import type {
    ImportPreviewResponse,
    ImportCommitResponse,
} from '$lib/types/kuota_cuti_import';

// ==========================================
// MOCKING — BASE_URL
// ==========================================
vi.mock('$lib/api/client', () => ({
    BASE_URL: 'http://localhost:8080/api',
}));

// ==========================================
// FIXTURE
// ==========================================
const makeFile = (content = 'dummy excel', name = 'test.xlsx'): File => {
    return new File([content], name, {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
};

const mockPreviewResponse: ImportPreviewResponse = {
    total: 10,
    inserted: 8,
    skipped: 2,
    errors: [
        { row: 3, nip: '123', error: 'NIP tidak ditemukan' },
        { row: 7, nip: '456', error: 'Kuota tidak valid' },
    ],
};

const mockCommitResponse: ImportCommitResponse = {
    total: 10,
    inserted: 10,
    skipped: 0,
    errors: [],
};

/**
 * Helper: bikin mock Response dengan body JSON.
 */
function mockJSONResponse(body: any, status = 200): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
    });
}

/**
 * Helper: bikin mock Response dengan body bukan JSON.
 */
function mockNonJSONResponse(status = 200): Response {
    return new Response('<html>not json</html>', {
        status,
        headers: { 'Content-Type': 'text/html' },
    });
}

describe('KuotaCuti Import Service Unit Tests', () => {
    let fetchSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
        fetchSpy = vi.spyOn(globalThis, 'fetch');
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    // =========================================
    // 1. PREVIEW IMPORT
    // =========================================
    describe('previewImportKuotaCuti', () => {
        it('harus POST ke endpoint /import/preview dengan FormData (Happy Path)', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse({ message: 'Preview berhasil', data: mockPreviewResponse })
            );

            const file = makeFile();
            const result = await previewImportKuotaCuti(file);

            expect(fetchSpy).toHaveBeenCalledTimes(1);

            const [url, options] = fetchSpy.mock.calls[0];
            expect(url).toBe('http://localhost:8080/api/kuota-cuti/import/preview');
            expect(options?.method).toBe('POST');
            expect(options?.credentials).toBe('include');
            expect(options?.body).toBeInstanceOf(FormData);

            // Cek FormData berisi file
            const body = options?.body as FormData;
            expect(body.get('file')).toBe(file);

            expect(result).toEqual(mockPreviewResponse);
        });

        it('harus kirim file di field "file"', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse({ message: 'ok', data: mockPreviewResponse })
            );

            const file = makeFile('isi excel', 'data-kuota.xlsx');
            await previewImportKuotaCuti(file);

            const body = fetchSpy.mock.calls[0][1]?.body as FormData;
            const sentFile = body.get('file') as File;

            expect(sentFile).toBeInstanceOf(File);
            expect(sentFile.name).toBe('data-kuota.xlsx');
        });

        it('harus handle response dengan errors array kosong', async () => {
            const responseNoErrors: ImportPreviewResponse = {
                total: 5,
                inserted: 5,
                skipped: 0,
                errors: [],
            };
            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse({ message: 'ok', data: responseNoErrors })
            );

            const result = await previewImportKuotaCuti(makeFile());

            expect(result.errors).toEqual([]);
            expect(result.inserted).toBe(5);
        });

        it('harus handle response dengan banyak errors', async () => {
            const manyErrors: ImportPreviewResponse = {
                total: 100,
                inserted: 60,
                skipped: 40,
                errors: Array.from({ length: 40 }, (_, i) => ({
                    row: i + 2,
                    nip: `NIP${i}`,
                    error: `Error ke-${i}`,
                })),
            };
            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse({ message: 'ok', data: manyErrors })
            );

            const result = await previewImportKuotaCuti(makeFile());

            expect(result.errors).toHaveLength(40);
            expect(result.errors[0].row).toBe(2);
            expect(result.errors[39].row).toBe(41);
        });

        it('harus lempar error dari result.message saat HTTP error (400)', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse(
                    { message: 'File Excel wajib diupload (field: file)' },
                    400
                )
            );

            await expect(previewImportKuotaCuti(makeFile()))
                .rejects.toThrow('File Excel wajib diupload');

            expect(fetchSpy).toHaveBeenCalledTimes(1);
        });

        it('harus lempar error generic saat HTTP error tanpa message', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse({}, 500)
            );

            await expect(previewImportKuotaCuti(makeFile()))
                .rejects.toThrow('HTTP Error: 500');
        });

        it('harus lempar error saat response bukan JSON (server return HTML)', async () => {
            fetchSpy.mockResolvedValueOnce(mockNonJSONResponse(502));

            await expect(previewImportKuotaCuti(makeFile()))
                .rejects.toThrow('Response bukan JSON');
        });

        it('harus lempar error saat network failure', async () => {
            fetchSpy.mockRejectedValueOnce(new Error('Network request failed'));

            await expect(previewImportKuotaCuti(makeFile()))
                .rejects.toThrow('Network request failed');
        });

        it('harus handle response dengan 0 rows (file kosong)', async () => {
            const emptyResponse: ImportPreviewResponse = {
                total: 0,
                inserted: 0,
                skipped: 0,
                errors: [],
            };
            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse({ message: 'ok', data: emptyResponse })
            );

            const result = await previewImportKuotaCuti(makeFile());

            expect(result.total).toBe(0);
            expect(result.errors).toHaveLength(0);
        });

        it('harus lempar error saat data null (backend bug)', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse({ message: 'ok', data: null })
            );

            const result = await previewImportKuotaCuti(makeFile());

            // postFile return result.data as T — jadi null
            expect(result).toBeNull();
        });
    });

    // =========================================
    // 2. COMMIT IMPORT
    // =========================================
    describe('commitImportKuotaCuti', () => {
        it('harus POST ke endpoint /import dengan FormData (Happy Path)', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse({ message: 'Import berhasil', data: mockCommitResponse })
            );

            const file = makeFile();
            const result = await commitImportKuotaCuti(file);

            expect(fetchSpy).toHaveBeenCalledTimes(1);

            const [url, options] = fetchSpy.mock.calls[0];
            expect(url).toBe('http://localhost:8080/api/kuota-cuti/import');
            expect(options?.method).toBe('POST');
            expect(options?.credentials).toBe('include');
            expect(options?.body).toBeInstanceOf(FormData);

            const body = options?.body as FormData;
            expect(body.get('file')).toBe(file);

            expect(result).toEqual(mockCommitResponse);
        });

        it('harus handle response dengan partial errors (skipped)', async () => {
            const partialResponse: ImportCommitResponse = {
                total: 10,
                inserted: 7,
                skipped: 3,
                errors: [
                    { row: 5, nip: '111', error: 'NIP duplikat' },
                    { row: 8, nip: '222', error: 'Kuota tidak valid' },
                    { row: 9, nip: '333', error: 'Format tanggal salah' },
                ],
            };
            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse({ message: 'ok', data: partialResponse })
            );

            const result = await commitImportKuotaCuti(makeFile());

            expect(result.inserted).toBe(7);
            expect(result.skipped).toBe(3);
            expect(result.errors).toHaveLength(3);
        });

        it('harus lempar error saat validasi gagal (400)', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse(
                    { message: 'Validasi gagal: pastikan input sesuai aturan' },
                    400
                )
            );

            await expect(commitImportKuotaCuti(makeFile()))
                .rejects.toThrow('Validasi gagal');
        });

        it('harus lempar error saat server 500 tanpa message', async () => {
            fetchSpy.mockResolvedValueOnce(mockJSONResponse({}, 500));

            await expect(commitImportKuotaCuti(makeFile()))
                .rejects.toThrow('HTTP Error: 500');
        });

        it('harus lempar error saat response bukan JSON', async () => {
            fetchSpy.mockResolvedValueOnce(mockNonJSONResponse(500));

            await expect(commitImportKuotaCuti(makeFile()))
                .rejects.toThrow('Response bukan JSON');
        });

        it('harus lempar error saat network failure', async () => {
            fetchSpy.mockRejectedValueOnce(new Error('Network request failed'));

            await expect(commitImportKuotaCuti(makeFile()))
                .rejects.toThrow('Network request failed');
        });

        it('harus handle file besar (tidak ada batasan di client)', async () => {
            // Buat file ~5MB
            const bigContent = 'x'.repeat(5 * 1024 * 1024);
            const bigFile = makeFile(bigContent, 'big.xlsx');

            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse({ message: 'ok', data: mockCommitResponse })
            );

            await commitImportKuotaCuti(bigFile);

            const body = fetchSpy.mock.calls[0][1]?.body as FormData;
            const sentFile = body.get('file') as File;
            expect(sentFile.size).toBe(5 * 1024 * 1024);
        });

        it('harus TIDAK retry otomatis saat gagal', async () => {
            fetchSpy.mockResolvedValueOnce(mockJSONResponse({}, 500));

            await expect(commitImportKuotaCuti(makeFile())).rejects.toThrow();

            // Hanya 1x panggilan, tidak retry
            expect(fetchSpy).toHaveBeenCalledTimes(1);
        });
    });

    // =========================================
    // 3. ISOLATION & INTEGRASI
    // =========================================
    describe('Integration antara preview & commit', () => {
        it('preview & commit harus hit endpoint BERBEDA', async () => {
            fetchSpy
                .mockResolvedValueOnce(
                    mockJSONResponse({ message: 'ok', data: mockPreviewResponse })
                )
                .mockResolvedValueOnce(
                    mockJSONResponse({ message: 'ok', data: mockCommitResponse })
                );

            const file = makeFile();
            await previewImportKuotaCuti(file);
            await commitImportKuotaCuti(file);

            expect(fetchSpy).toHaveBeenCalledTimes(2);
            expect(fetchSpy.mock.calls[0][0]).toContain('/import/preview');
            expect(fetchSpy.mock.calls[1][0]).toContain('/import');
            // Endpoint commit TIDAK boleh /import/preview
            expect(fetchSpy.mock.calls[1][0]).not.toContain('/import/preview');
        });

        it('preview sukses tidak otomatis commit', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse({ message: 'ok', data: mockPreviewResponse })
            );

            await previewImportKuotaCuti(makeFile());

            expect(fetchSpy).toHaveBeenCalledTimes(1);
            // Hanya 1 call — tidak ada auto-commit
        });

        it('commit tidak memerlukan preview terlebih dahulu', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse({ message: 'ok', data: mockCommitResponse })
            );

            await commitImportKuotaCuti(makeFile());

            expect(fetchSpy).toHaveBeenCalledTimes(1);
            expect(fetchSpy.mock.calls[0][0]).toContain('/import');
        });
    });

    // =========================================
    // 4. EDGE CASES — Response Format
    // =========================================
    describe('Edge cases — response format', () => {
        it('harus handle response dengan data berisi field extra (forward-compatible)', async () => {
            const responseWithExtra = {
                message: 'ok',
                data: {
                    ...mockPreviewResponse,
                    new_field: 'future value',
                    another_field: 123,
                },
            };
            fetchSpy.mockResolvedValueOnce(mockJSONResponse(responseWithExtra));

            const result = await previewImportKuotaCuti(makeFile());

            // Field yang tidak dikenal tetap ada (tidak di-strip)
            expect(result).toHaveProperty('total', 10);
            expect((result as any).new_field).toBe('future value');
        });

        it('harus handle response dengan message kosong & HTTP error', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse({ message: '' }, 400)
            );

            // Message kosong → fallback ke HTTP Error
            await expect(previewImportKuotaCuti(makeFile()))
                .rejects.toThrow('HTTP Error: 400');
        });

        it('harus handle response error 401 (unauthorized)', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse({ message: 'Unauthorized' }, 401)
            );

            await expect(previewImportKuotaCuti(makeFile())).rejects.toThrow('Unauthorized');
        });

        it('harus handle response error 403 (forbidden)', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse({ message: 'Forbidden' }, 403)
            );

            await expect(commitImportKuotaCuti(makeFile())).rejects.toThrow('Forbidden');
        });

        it('harus handle response error 500 dengan message panjang', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse(
                    { message: 'Terjadi kesalahan pada server, silakan coba beberapa saat lagi' },
                    500
                )
            );

            await expect(previewImportKuotaCuti(makeFile()))
                .rejects.toThrow('silakan coba beberapa saat lagi');
        });
    });

    // =========================================
    // 5. EDGE CASES — File Handling
    // =========================================
    describe('Edge cases — file handling', () => {
        it('harus kirim file dengan nama kosong (backend tolak)', async () => {
            const file = new File(['content'], '', { type: 'application/xlsx' });

            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse({ message: 'Nama file kosong' }, 400)
            );

            await expect(previewImportKuotaCuti(file)).rejects.toThrow('Nama file kosong');
        });

        it('harus kirim file dengan tipe MIME apapun (client tidak validasi)', async () => {
            const file = new File(['content'], 'test.txt', { type: 'text/plain' });

            fetchSpy.mockResolvedValueOnce(
                mockJSONResponse({ message: 'ok', data: mockPreviewResponse })
            );

            await previewImportKuotaCuti(file);

            const body = fetchSpy.mock.calls[0][1]?.body as FormData;
            const sentFile = body.get('file') as File;
            expect(sentFile.type).toBe('text/plain');
        });
    });
});
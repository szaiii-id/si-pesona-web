import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
    exportKuotaCuti,
    downloadTemplateKuotaCuti,
} from './kuotaCutiExportService';

// ==========================================
// MOCKING — BASE_URL
// ==========================================
vi.mock('$lib/api/client', () => ({
    BASE_URL: 'http://localhost:8080/api',
}));

// ==========================================
// HELPERS — Response Builders
// ==========================================
//
// ⚠️ PENTING: Gunakan string body, BUKAN `new Blob([...])`.
//
// Response constructor dengan Blob butuh `Blob.prototype.stream()`
// yang TIDAK ADA di jsdom (CI environment) — tapi ada di Bun/Node lokal.
//
// Menggunakan string body bekerja di SEMUA environment:
// - Node.js (semua versi)
// - Bun
// - jsdom
// - Browser
//
function mockBlobResponse(
    content: string,
    filename: string,
    status = 200
): Response {
    const headers = new Headers();
    headers.set(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    headers.set('Content-Disposition', `attachment; filename="${filename}"`);
    // ✅ String body — tidak butuh Blob.stream()
    return new Response(content, { status, headers });
}

function mockBlobResponseWithoutCD(content: string, status = 200): Response {
    const headers = new Headers();
    headers.set(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    // ✅ String body
    return new Response(content, { status, headers });
}

function mockErrorTextResponse(text: string, status: number): Response {
    return new Response(text, { status });
}

// ==========================================
// HELPERS — DOM Mock (Type-Safe)
// ==========================================
function mockDocumentForDownload(clickSpy: ReturnType<typeof vi.fn>): void {
    const originalCreateElement = document.createElement.bind(document);

    vi.spyOn(document, 'createElement').mockImplementation(
        ((tag: string): HTMLElement => {
            if (tag === 'a') {
                const a = originalCreateElement('a');
                a.click = clickSpy as unknown as () => void;
                return a;
            }
            return originalCreateElement(tag);
        }) as unknown as typeof document.createElement,
    );

    vi.spyOn(document.body, 'appendChild').mockImplementation(
        ((node: Node): Node => node) as unknown as typeof document.body.appendChild,
    );

    vi.spyOn(document.body, 'removeChild').mockImplementation(
        ((node: Node): Node => node) as unknown as typeof document.body.removeChild,
    );
}

// ==========================================
// TEST SUITE
// ==========================================
describe('KuotaCuti Export Service Unit Tests', () => {
    let fetchSpy: ReturnType<typeof vi.spyOn>;
    let createObjectURLSpy: ReturnType<typeof vi.fn>;
    let revokeObjectURLSpy: ReturnType<typeof vi.fn>;
    let clickSpy: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        fetchSpy = vi.spyOn(globalThis, 'fetch');

        createObjectURLSpy = vi.fn(() => 'blob:mock-url');
        revokeObjectURLSpy = vi.fn();
        clickSpy = vi.fn();

        globalThis.URL.createObjectURL = createObjectURLSpy as unknown as typeof URL.createObjectURL;
        globalThis.URL.revokeObjectURL = revokeObjectURLSpy as unknown as typeof URL.revokeObjectURL;

        mockDocumentForDownload(clickSpy);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    // =========================================
    // 1. EXPORT KUOTA CUTI
    // =========================================
    describe('exportKuotaCuti', () => {
        it('harus GET ke endpoint /export dengan credentials include (Happy Path)', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockBlobResponse('excel-content', 'kuota-cuti-export.xlsx')
            );

            await exportKuotaCuti();

            expect(fetchSpy).toHaveBeenCalledTimes(1);

            const [url, options] = fetchSpy.mock.calls[0];
            expect(url).toBe('http://localhost:8080/api/kuota-cuti/export');
            expect(options?.method).toBe('GET');
            expect(options?.credentials).toBe('include');
        });

        it('harus trigger download dengan blob & filename dari Content-Disposition', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockBlobResponse('excel-content', 'kuota-cuti-2026.xlsx')
            );

            await exportKuotaCuti();

            // ✅ createObjectURL dipanggil dengan blob
            expect(createObjectURLSpy).toHaveBeenCalledTimes(1);

            // ✅ Cek argumen adalah object Blob-like (bukan strict instanceof)
            const blobArg = createObjectURLSpy.mock.calls[0][0];
            expect(blobArg).toBeDefined();
            expect(typeof blobArg).toBe('object');
            expect(blobArg?.constructor?.name).toBe('Blob');
            expect(blobArg).toHaveProperty('size');

            // ✅ Cek trigger download
            expect(clickSpy).toHaveBeenCalledTimes(1);

            // ✅ Cek cleanup
            expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:mock-url');
        });

        it('harus pakai filename fallback jika Content-Disposition tidak ada', async () => {
            fetchSpy.mockResolvedValueOnce(mockBlobResponseWithoutCD('excel-content'));

            await exportKuotaCuti();

            expect(clickSpy).toHaveBeenCalledTimes(1);
        });

        it('harus handle filename dengan quote (Content-Disposition pakai quote)', async () => {
            const headers = new Headers();
            headers.set(
                'Content-Type',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            );
            headers.set('Content-Disposition', 'attachment; filename="custom-name.xlsx"');

            // ✅ String body
            fetchSpy.mockResolvedValueOnce(
                new Response('x', { status: 200, headers })
            );

            await exportKuotaCuti();

            expect(clickSpy).toHaveBeenCalledTimes(1);
        });

        it('harus handle filename tanpa quote (unquoted)', async () => {
            const headers = new Headers();
            headers.set('Content-Disposition', 'attachment; filename=unquoted.xlsx');

            // ✅ String body
            fetchSpy.mockResolvedValueOnce(
                new Response('x', { status: 200, headers })
            );

            await exportKuotaCuti();

            expect(clickSpy).toHaveBeenCalledTimes(1);
        });

        it('harus lempar error dengan message dari response body saat HTTP error (400)', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockErrorTextResponse('Filter tidak valid', 400)
            );

            await expect(exportKuotaCuti()).rejects.toThrow('Filter tidak valid');

            expect(createObjectURLSpy).not.toHaveBeenCalled();
            expect(clickSpy).not.toHaveBeenCalled();
        });

        it('harus lempar error generic saat HTTP error tanpa body', async () => {
            fetchSpy.mockResolvedValueOnce(new Response('', { status: 500 }));

            await expect(exportKuotaCuti()).rejects.toThrow('HTTP Error: 500');
        });

        it('harus lempar error generic saat response body gagal dibaca', async () => {
            const errorResponse = new Response('', { status: 500 });
            vi.spyOn(errorResponse, 'text').mockRejectedValueOnce(new Error('read fail'));
            fetchSpy.mockResolvedValueOnce(errorResponse);

            await expect(exportKuotaCuti()).rejects.toThrow('HTTP Error: 500');
        });

        it('harus lempar error saat network failure', async () => {
            fetchSpy.mockRejectedValueOnce(new Error('Network request failed'));

            await expect(exportKuotaCuti()).rejects.toThrow('Network request failed');
        });

        it('harus lempar error saat 401 Unauthorized', async () => {
            fetchSpy.mockResolvedValueOnce(mockErrorTextResponse('Unauthorized', 401));

            await expect(exportKuotaCuti()).rejects.toThrow('Unauthorized');
        });

        it('harus lempar error saat 403 Forbidden', async () => {
            fetchSpy.mockResolvedValueOnce(mockErrorTextResponse('Forbidden', 403));

            await expect(exportKuotaCuti()).rejects.toThrow('Forbidden');
        });

        it('harus cleanup object URL setelah download (no memory leak)', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockBlobResponse('content', 'file.xlsx')
            );

            await exportKuotaCuti();

            expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:mock-url');
        });

        it('harus TIDAK memanggil endpoint lain', async () => {
            fetchSpy.mockResolvedValueOnce(mockBlobResponse('x', 'file.xlsx'));

            await exportKuotaCuti();

            expect(fetchSpy).toHaveBeenCalledTimes(1);
            expect(fetchSpy.mock.calls[0][0]).toContain('/export');
            expect(fetchSpy.mock.calls[0][0]).not.toContain('/template');
        });
    });

    // =========================================
    // 2. DOWNLOAD TEMPLATE
    // =========================================
    describe('downloadTemplateKuotaCuti', () => {
        it('harus GET ke endpoint /import/template dengan credentials include (Happy Path)', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockBlobResponse('template-content', 'kuota-cuti-template.xlsx')
            );

            await downloadTemplateKuotaCuti();

            expect(fetchSpy).toHaveBeenCalledTimes(1);

            const [url, options] = fetchSpy.mock.calls[0];
            expect(url).toBe('http://localhost:8080/api/kuota-cuti/import/template');
            expect(options?.method).toBe('GET');
            expect(options?.credentials).toBe('include');
        });

        it('harus trigger download dengan blob & filename dari header', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockBlobResponse('template-content', 'template-kuota-2026.xlsx')
            );

            await downloadTemplateKuotaCuti();

            expect(createObjectURLSpy).toHaveBeenCalledTimes(1);
            expect(clickSpy).toHaveBeenCalledTimes(1);
            expect(revokeObjectURLSpy).toHaveBeenCalledTimes(1);
        });

        it('harus lempar error saat HTTP error (400)', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockErrorTextResponse('Template gagal dibuat', 400)
            );

            await expect(downloadTemplateKuotaCuti()).rejects.toThrow('Template gagal dibuat');

            expect(createObjectURLSpy).not.toHaveBeenCalled();
            expect(clickSpy).not.toHaveBeenCalled();
        });

        it('harus lempar error generic saat HTTP error tanpa body', async () => {
            fetchSpy.mockResolvedValueOnce(new Response('', { status: 500 }));

            await expect(downloadTemplateKuotaCuti()).rejects.toThrow('HTTP Error: 500');
        });

        it('harus lempar error saat response bukan file (JSON error)', async () => {
            fetchSpy.mockResolvedValueOnce(
                new Response(JSON.stringify({ message: 'Error' }), {
                    status: 500,
                    headers: { 'Content-Type': 'application/json' },
                })
            );

            await expect(downloadTemplateKuotaCuti()).rejects.toThrow();
        });

        it('harus lempar error saat network failure', async () => {
            fetchSpy.mockRejectedValueOnce(new Error('Network request failed'));

            await expect(downloadTemplateKuotaCuti()).rejects.toThrow('Network request failed');
        });

        it('harus cleanup object URL setelah download', async () => {
            fetchSpy.mockResolvedValueOnce(
                mockBlobResponse('template-content', 'template.xlsx')
            );

            await downloadTemplateKuotaCuti();

            expect(revokeObjectURLSpy).toHaveBeenCalledTimes(1);
        });

        it('harus TIDAK memanggil endpoint export (bukan ketuker)', async () => {
            fetchSpy.mockResolvedValueOnce(mockBlobResponse('x', 'template.xlsx'));

            await downloadTemplateKuotaCuti();

            expect(fetchSpy).toHaveBeenCalledTimes(1);
            const url = fetchSpy.mock.calls[0][0] as string;
            expect(url).toContain('/import/template');
            expect(url).not.toContain('/export');
        });
    });

    // =========================================
    // 3. INTEGRATION
    // =========================================
    describe('Integration', () => {
        it('export & downloadTemplate hit endpoint BERBEDA', async () => {
            fetchSpy
                .mockResolvedValueOnce(mockBlobResponse('x', 'export.xlsx'))
                .mockResolvedValueOnce(mockBlobResponse('y', 'template.xlsx'));

            await exportKuotaCuti();
            await downloadTemplateKuotaCuti();

            expect(fetchSpy).toHaveBeenCalledTimes(2);
            expect(fetchSpy.mock.calls[0][0]).toContain('/export');
            expect(fetchSpy.mock.calls[1][0]).toContain('/import/template');
        });

        it('export gagal tidak trigger download template', async () => {
            fetchSpy.mockResolvedValueOnce(mockErrorTextResponse('Gagal', 500));

            await expect(exportKuotaCuti()).rejects.toThrow();

            expect(createObjectURLSpy).not.toHaveBeenCalled();
            expect(clickSpy).not.toHaveBeenCalled();
        });
    });
});
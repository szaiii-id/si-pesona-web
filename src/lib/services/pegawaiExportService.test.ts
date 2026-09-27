import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { exportPegawai, downloadTemplate } from './pegawaiExportService';

// ==========================================
// MOCK — fetch & DOM
// ==========================================
const mockFetch = vi.fn();
const mockCreateObjectURL = vi.fn(() => 'blob:mock-url');
const mockRevokeObjectURL = vi.fn();

// Mock document.createElement untuk <a> tag
const mockAnchor = {
    href: '',
    download: '',
    click: vi.fn()
};

beforeEach(() => {
    vi.clearAllMocks();

    // Stub global fetch
    vi.stubGlobal('fetch', mockFetch);

    // Stub URL.createObjectURL / revokeObjectURL
    vi.stubGlobal('URL', {
        createObjectURL: mockCreateObjectURL,
        revokeObjectURL: mockRevokeObjectURL
    });

    // Stub document.createElement — hanya untuk <a>
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
        if (tag === 'a') return mockAnchor as any;
        return document.createElement(tag);
    });

    // Stub document.body.appendChild / removeChild
    vi.spyOn(document.body, 'appendChild').mockImplementation(() => mockAnchor as any);
    vi.spyOn(document.body, 'removeChild').mockImplementation(() => mockAnchor as any);
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

// Helper — bikin mock Response
function mockResponse(
    ok: boolean,
    status: number,
    options?: {
        blob?: Blob;
        contentDisposition?: string;
        text?: string;
    }
) {
    return {
        ok,
        status,
        headers: {
            get: (key: string) => {
                if (key === 'Content-Disposition') {
                    return options?.contentDisposition ?? null;
                }
                return null;
            }
        },
        blob: async () => options?.blob ?? new Blob(['dummy']),
        text: async () => options?.text ?? ''
    };
}

describe('Pegawai Export Service Unit Tests', () => {
    // =========================================
    // 1. EXPORT PEGAWAI
    // =========================================
    describe('exportPegawai', () => {
        it('harus memanggil fetch dengan URL /pegawai/export + credentials (Happy Path)', async () => {
            mockFetch.mockResolvedValueOnce(
                mockResponse(true, 200, {
                    contentDisposition: 'attachment; filename="pegawai-export.xlsx"'
                })
            );

            await exportPegawai();

            expect(mockFetch).toHaveBeenCalledTimes(1);
            const [url, config] = mockFetch.mock.calls[0];
            expect(url).toContain('/pegawai/export');
            expect(url).toContain('search=');
            expect(config.method).toBe('GET');
            expect(config.credentials).toBe('include');
        });

        it('harus kirim query search jika diisi', async () => {
            mockFetch.mockResolvedValueOnce(
                mockResponse(true, 200, {
                    contentDisposition: 'attachment; filename="pegawai-export.xlsx"'
                })
            );

            await exportPegawai('budi');

            const [url] = mockFetch.mock.calls[0];
            expect(url).toContain('search=budi');
        });

        it('harus URL-encode search dengan spasi', async () => {
            mockFetch.mockResolvedValueOnce(
                mockResponse(true, 200, {
                    contentDisposition: 'attachment; filename="pegawai-export.xlsx"'
                })
            );

            await exportPegawai('Budi Santoso');

            const [url] = mockFetch.mock.calls[0];
            expect(url).toContain('search=Budi+Santoso');
        });

        it('harus trigger download dengan filename dari Content-Disposition', async () => {
            mockFetch.mockResolvedValueOnce(
                mockResponse(true, 200, {
                    contentDisposition: 'attachment; filename="custom-name.xlsx"'
                })
            );

            await exportPegawai();

            expect(mockCreateObjectURL).toHaveBeenCalledTimes(1);
            expect(mockAnchor.download).toBe('custom-name.xlsx');
            expect(mockAnchor.click).toHaveBeenCalledTimes(1);
            expect(mockRevokeObjectURL).toHaveBeenCalledTimes(1);
        });

        it('harus fallback ke nama default jika Content-Disposition tidak ada', async () => {
            mockFetch.mockResolvedValueOnce(
                mockResponse(true, 200, {
                    contentDisposition: undefined
                })
            );

            await exportPegawai();

            expect(mockAnchor.download).toBe('pegawai-export.xlsx');
        });

        it('harus handle Content-Disposition tanpa quotes', async () => {
            mockFetch.mockResolvedValueOnce(
                mockResponse(true, 200, {
                    contentDisposition: 'attachment; filename=no-quotes.xlsx'
                })
            );

            await exportPegawai();

            expect(mockAnchor.download).toBe('no-quotes.xlsx');
        });

        it('harus throw error jika response !ok (400)', async () => {
            mockFetch.mockResolvedValueOnce(
                mockResponse(false, 400, { text: 'Bad Request' })
            );

            await expect(exportPegawai()).rejects.toThrow('Bad Request');
        });

        it('harus throw error HTTP status jika body kosong', async () => {
            mockFetch.mockResolvedValueOnce(
                mockResponse(false, 500, { text: '' })
            );

            await expect(exportPegawai()).rejects.toThrow('HTTP Error: 500');
        });

        it('harus throw error jika fetch network failure', async () => {
            mockFetch.mockRejectedValueOnce(new Error('Network Error'));

            await expect(exportPegawai()).rejects.toThrow('Network Error');
        });

        it('harus TIDAK download file jika response error', async () => {
            mockFetch.mockResolvedValueOnce(
                mockResponse(false, 400, { text: 'Bad' })
            );

            await expect(exportPegawai()).rejects.toThrow();
            expect(mockCreateObjectURL).not.toHaveBeenCalled();
            expect(mockAnchor.click).not.toHaveBeenCalled();
        });
    });

    // =========================================
    // 2. DOWNLOAD TEMPLATE
    // =========================================
    describe('downloadTemplate', () => {
        it('harus memanggil fetch dengan URL /pegawai/import/template (Happy Path)', async () => {
            mockFetch.mockResolvedValueOnce(
                mockResponse(true, 200, {
                    contentDisposition: 'attachment; filename="pegawai-template.xlsx"'
                })
            );

            await downloadTemplate();

            expect(mockFetch).toHaveBeenCalledTimes(1);
            const [url, config] = mockFetch.mock.calls[0];
            expect(url).toContain('/pegawai/import/template');
            expect(config.method).toBe('GET');
            expect(config.credentials).toBe('include');
        });

        it('harus trigger download dengan filename dari Content-Disposition', async () => {
            mockFetch.mockResolvedValueOnce(
                mockResponse(true, 200, {
                    contentDisposition: 'attachment; filename="template.xlsx"'
                })
            );

            await downloadTemplate();

            expect(mockAnchor.download).toBe('template.xlsx');
            expect(mockAnchor.click).toHaveBeenCalledTimes(1);
        });

        it('harus fallback ke nama default jika Content-Disposition tidak ada', async () => {
            mockFetch.mockResolvedValueOnce(
                mockResponse(true, 200, {})
            );

            await downloadTemplate();

            expect(mockAnchor.download).toBe('pegawai-template.xlsx');
        });

        it('harus throw error jika response !ok (500)', async () => {
            mockFetch.mockResolvedValueOnce(
                mockResponse(false, 500, { text: 'Internal Server Error' })
            );

            await expect(downloadTemplate()).rejects.toThrow('Internal Server Error');
        });

        it('harus throw error HTTP status jika body kosong', async () => {
            mockFetch.mockResolvedValueOnce(
                mockResponse(false, 404, { text: '' })
            );

            await expect(downloadTemplate()).rejects.toThrow('HTTP Error: 404');
        });

        it('harus throw error jika fetch network failure', async () => {
            mockFetch.mockRejectedValueOnce(new Error('Network Error'));

            await expect(downloadTemplate()).rejects.toThrow('Network Error');
        });

        it('harus TIDAK download jika response error', async () => {
            mockFetch.mockResolvedValueOnce(
                mockResponse(false, 400, { text: 'Bad' })
            );

            await expect(downloadTemplate()).rejects.toThrow();
            expect(mockCreateObjectURL).not.toHaveBeenCalled();
        });
    });
});
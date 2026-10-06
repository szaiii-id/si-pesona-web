import { describe, it, expect, vi, beforeEach } from 'vitest';
import { jenisCutiService } from './jenisCutiService';
import { apiClient } from '../api/client';
import type {
    JenisCuti,
    CreateJenisCutiRequest,
    UpdateJenisCutiRequest,
} from '../types/jenis_cuti';

// ==========================================
// MOCKING DEPENDENCIES
// ==========================================
vi.mock('../api/client', () => ({
    apiClient: {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        patch: vi.fn(),
        delete: vi.fn(),
    },
}));

// ==========================================
// FIXTURE — Data Dasar (semua field terisi)
// ==========================================
const baseJenisCutiResponse: JenisCuti = {
    id: 1,
    kode: 'TAHUNAN',
    nama: 'Cuti Tahunan',
    keterangan: 'Cuti tahunan pegawai',
    is_active: true,
    kuota: [
        {
            id: 100,
            kategori_pegawai: 'PNS',
            kuota_default: 12,
            butuh_masa_kerja_min: 0,
            menghanguskan_cuti_tahunan: false,
        },
        {
            id: 101,
            kategori_pegawai: 'PPPK',
            kuota_default: 12,
            butuh_masa_kerja_min: 0,
            menghanguskan_cuti_tahunan: false,
        },
    ],
    created_at: '2026-01-01 08:00:00',
    updated_at: '2026-01-01 08:00:00',
};

const baseCreatePayload: CreateJenisCutiRequest = {
    kode: 'TAHUNAN',
    nama: 'Cuti Tahunan',
    keterangan: 'Cuti tahunan pegawai',
    is_active: true,
    kuota: [
        {
            kategori_pegawai: 'PNS',
            kuota_default: 12,
            butuh_masa_kerja_min: 0,
            menghanguskan_cuti_tahunan: false,
        },
        {
            kategori_pegawai: 'PPPK',
            kuota_default: 12,
            butuh_masa_kerja_min: 0,
            menghanguskan_cuti_tahunan: false,
        },
    ],
};

const baseUpdatePayload: UpdateJenisCutiRequest = {
    kode: 'TAHUNAN',
    nama: 'Cuti Tahunan Updated',
    keterangan: 'Updated',
    is_active: true,
    kuota: [
        {
            kategori_pegawai: 'PNS',
            kuota_default: 15,
            butuh_masa_kerja_min: 0,
            menghanguskan_cuti_tahunan: false,
        },
    ],
};

describe('JenisCuti Service Unit Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    // =========================================
    // 1. GET ALL
    // =========================================
    describe('getAll', () => {
        it('harus memanggil apiClient.get dengan endpoint /jenis-cuti (Happy Path)', async () => {
            const mockData: JenisCuti[] = [baseJenisCutiResponse];
            vi.mocked(apiClient.get).mockResolvedValueOnce(mockData);

            const result = await jenisCutiService.getAll();

            expect(apiClient.get).toHaveBeenCalledTimes(1);
            expect(apiClient.get).toHaveBeenCalledWith('/jenis-cuti', { customFetch: undefined });
            expect(result).toEqual(mockData);
        });

        it('harus teruskan customFetch jika disisipkan (SSR)', async () => {
            vi.mocked(apiClient.get).mockResolvedValueOnce([]);

            const dummyFetch = vi.fn();
            await jenisCutiService.getAll(dummyFetch);

            expect(apiClient.get).toHaveBeenCalledWith('/jenis-cuti', { customFetch: dummyFetch });
        });

        it('harus handle response array kosong', async () => {
            vi.mocked(apiClient.get).mockResolvedValueOnce([]);

            const result = await jenisCutiService.getAll();

            expect(result).toEqual([]);
            expect(result).toHaveLength(0);
        });

        it('harus handle response dengan banyak items', async () => {
            const manyData: JenisCuti[] = [
                { ...baseJenisCutiResponse, id: 1, kode: 'TAHUNAN' },
                { ...baseJenisCutiResponse, id: 2, kode: 'SAKIT' },
                { ...baseJenisCutiResponse, id: 3, kode: 'BESAR' },
            ];
            vi.mocked(apiClient.get).mockResolvedValueOnce(manyData);

            const result = await jenisCutiService.getAll();

            expect(result).toHaveLength(3);
            expect(result[0].kode).toBe('TAHUNAN');
            expect(result[1].kode).toBe('SAKIT');
            expect(result[2].kode).toBe('BESAR');
        });

        it('harus handle response dengan nested kuota', async () => {
            vi.mocked(apiClient.get).mockResolvedValueOnce([baseJenisCutiResponse]);

            const result = await jenisCutiService.getAll();

            expect(result[0].kuota).toHaveLength(2);
            expect(result[0].kuota[0].kategori_pegawai).toBe('PNS');
            expect(result[0].kuota[0].kuota_default).toBe(12);
        });

        it('harus meneruskan error jika apiClient.get gagal (Negative Path)', async () => {
            const mockError = new Error('Server error');
            vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

            await expect(jenisCutiService.getAll()).rejects.toThrow('Server error');
            expect(apiClient.get).toHaveBeenCalledTimes(1);
        });

        it('harus TIDAK memanggil method lain', async () => {
            vi.mocked(apiClient.get).mockResolvedValueOnce([]);

            await jenisCutiService.getAll();

            expect(apiClient.get).toHaveBeenCalledTimes(1);
            expect(apiClient.post).not.toHaveBeenCalled();
            expect(apiClient.put).not.toHaveBeenCalled();
            expect(apiClient.patch).not.toHaveBeenCalled();
            expect(apiClient.delete).not.toHaveBeenCalled();
        });
    });

    // =========================================
    // 2. GET BY ID
    // =========================================
    describe('getById', () => {
        it('harus memanggil apiClient.get dengan ID di URL', async () => {
            vi.mocked(apiClient.get).mockResolvedValueOnce(baseJenisCutiResponse);

            const result = await jenisCutiService.getById(1);

            expect(apiClient.get).toHaveBeenCalledTimes(1);
            expect(apiClient.get).toHaveBeenCalledWith('/jenis-cuti/1', { customFetch: undefined });
            expect(result).toEqual(baseJenisCutiResponse);
        });

        it('harus teruskan customFetch jika disisipkan (SSR)', async () => {
            vi.mocked(apiClient.get).mockResolvedValueOnce(baseJenisCutiResponse);

            const dummyFetch = vi.fn();
            await jenisCutiService.getById(1, dummyFetch);

            expect(apiClient.get).toHaveBeenCalledWith('/jenis-cuti/1', { customFetch: dummyFetch });
        });

        it('harus meneruskan error Not Found (Negative Path)', async () => {
            const mockError = new Error('Data tidak ditemukan');
            vi.mocked(apiClient.get).mockRejectedValueOnce(mockError);

            await expect(jenisCutiService.getById(9999)).rejects.toThrow('Data tidak ditemukan');
            expect(apiClient.get).toHaveBeenCalledWith('/jenis-cuti/9999', { customFetch: undefined });
        });

        it('ID besar tetap terkirim dengan benar', async () => {
            vi.mocked(apiClient.get).mockResolvedValueOnce(baseJenisCutiResponse);

            await jenisCutiService.getById(999999);

            expect(apiClient.get).toHaveBeenCalledWith('/jenis-cuti/999999', { customFetch: undefined });
        });

        it('harus TIDAK memanggil method lain', async () => {
            vi.mocked(apiClient.get).mockResolvedValueOnce(baseJenisCutiResponse);

            await jenisCutiService.getById(1);

            expect(apiClient.get).toHaveBeenCalledTimes(1);
            expect(apiClient.post).not.toHaveBeenCalled();
            expect(apiClient.put).not.toHaveBeenCalled();
            expect(apiClient.patch).not.toHaveBeenCalled();
            expect(apiClient.delete).not.toHaveBeenCalled();
        });
    });

    // =========================================
    // 3. CREATE
    // =========================================
    describe('create', () => {
        it('harus memanggil apiClient.post dengan endpoint + payload lengkap', async () => {
            const mockResponse = { ...baseJenisCutiResponse, id: 1 };
            vi.mocked(apiClient.post).mockResolvedValueOnce(mockResponse);

            const result = await jenisCutiService.create(baseCreatePayload);

            expect(apiClient.post).toHaveBeenCalledTimes(1);
            expect(apiClient.post).toHaveBeenCalledWith('/jenis-cuti', baseCreatePayload);
            expect(result).toEqual(mockResponse);
        });

        it('harus kirim payload persis (tanpa transformasi)', async () => {
            vi.mocked(apiClient.post).mockResolvedValueOnce(baseJenisCutiResponse);

            await jenisCutiService.create(baseCreatePayload);

            const calledPayload = vi.mocked(apiClient.post).mock.calls[0][1];
            expect(calledPayload).toEqual(baseCreatePayload);
        });

        it('harus kirim kuota sebagai array nested', async () => {
            vi.mocked(apiClient.post).mockResolvedValueOnce(baseJenisCutiResponse);

            await jenisCutiService.create(baseCreatePayload);

            const calledPayload = vi.mocked(apiClient.post).mock.calls[0][1] as CreateJenisCutiRequest;
            expect(calledPayload.kuota).toHaveLength(2);
            expect(calledPayload.kuota[0].kategori_pegawai).toBe('PNS');
            expect(calledPayload.kuota[1].kategori_pegawai).toBe('PPPK');
        });

        it('harus handle kuota kosong (create tanpa kuota)', async () => {
            const payloadNoKuota: CreateJenisCutiRequest = {
                ...baseCreatePayload,
                kuota: [],
            };
            vi.mocked(apiClient.post).mockResolvedValueOnce(baseJenisCutiResponse);

            await jenisCutiService.create(payloadNoKuota);

            const calledPayload = vi.mocked(apiClient.post).mock.calls[0][1] as CreateJenisCutiRequest;
            expect(calledPayload.kuota).toEqual([]);
        });

        it('harus handle is_active = undefined (default true)', async () => {
            const payloadNoActive: CreateJenisCutiRequest = {
                kode: baseCreatePayload.kode,
                nama: baseCreatePayload.nama,
                keterangan: baseCreatePayload.keterangan,
                kuota: baseCreatePayload.kuota,
                // is_active sengaja tidak di-set
            };
            vi.mocked(apiClient.post).mockResolvedValueOnce(baseJenisCutiResponse);

            await jenisCutiService.create(payloadNoActive);

            const calledPayload = vi.mocked(apiClient.post).mock.calls[0][1] as CreateJenisCutiRequest;
            expect(calledPayload.is_active).toBeUndefined();
        });

        it('harus handle is_active = false', async () => {
            const payloadInactive: CreateJenisCutiRequest = {
                ...baseCreatePayload,
                is_active: false,
            };
            vi.mocked(apiClient.post).mockResolvedValueOnce(baseJenisCutiResponse);

            await jenisCutiService.create(payloadInactive);

            const calledPayload = vi.mocked(apiClient.post).mock.calls[0][1] as CreateJenisCutiRequest;
            expect(calledPayload.is_active).toBe(false);
        });

        it('harus TIDAK memanggil method lain', async () => {
            vi.mocked(apiClient.post).mockResolvedValueOnce(baseJenisCutiResponse);

            await jenisCutiService.create(baseCreatePayload);

            expect(apiClient.post).toHaveBeenCalledTimes(1);
            expect(apiClient.get).not.toHaveBeenCalled();
            expect(apiClient.put).not.toHaveBeenCalled();
            expect(apiClient.patch).not.toHaveBeenCalled();
            expect(apiClient.delete).not.toHaveBeenCalled();
        });

        it('harus meneruskan error Validasi (Negative Path)', async () => {
            const invalidPayload: CreateJenisCutiRequest = {
                ...baseCreatePayload,
                kode: '',
            };
            const mockError = new Error('Validasi gagal: pastikan input sesuai aturan');
            vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

            await expect(jenisCutiService.create(invalidPayload)).rejects.toThrow('Validasi gagal');
            expect(apiClient.post).toHaveBeenCalledTimes(1);
        });

        it('harus meneruskan error Duplicate Kode (23505)', async () => {
            const mockError = new Error('Data sudah terdaftar');
            vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

            await expect(jenisCutiService.create(baseCreatePayload)).rejects.toThrow('sudah terdaftar');
        });

        it('harus meneruskan error saat butuh_masa_kerja_min negatif (backend reject)', async () => {
            // ✅ Pakai kategori VALID, nilai field invalid (negatif)
            // Backend akan reject via validasi DTO / check constraint
            const invalidValuePayload: CreateJenisCutiRequest = {
                ...baseCreatePayload,
                kuota: [
                    {
                        kategori_pegawai: 'PNS',
                        kuota_default: 12,
                        butuh_masa_kerja_min: -5, // ← nilai invalid
                        menghanguskan_cuti_tahunan: false,
                    },
                ],
            };

            const mockError = new Error('Format input tidak valid');
            vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

            await expect(jenisCutiService.create(invalidValuePayload)).rejects.toThrow('tidak valid');
        });

        it('harus meneruskan error saat kuota_default di luar range (backend reject)', async () => {
            // ✅ Pakai kategori VALID, kuota_default > 24 (backend reject)
            const invalidValuePayload: CreateJenisCutiRequest = {
                ...baseCreatePayload,
                kuota: [
                    {
                        kategori_pegawai: 'PNS',
                        kuota_default: 999, // ← di luar range
                        butuh_masa_kerja_min: 0,
                        menghanguskan_cuti_tahunan: false,
                    },
                ],
            };

            const mockError = new Error('Kuota default tidak valid');
            vi.mocked(apiClient.post).mockRejectedValueOnce(mockError);

            await expect(jenisCutiService.create(invalidValuePayload)).rejects.toThrow('tidak valid');
        });
    });

    // =========================================
    // 4. UPDATE
    // =========================================
    describe('update', () => {
        it('harus memanggil apiClient.put dengan ID di URL + payload', async () => {
            const mockResponse = { ...baseJenisCutiResponse, nama: 'Cuti Tahunan Updated' };
            vi.mocked(apiClient.put).mockResolvedValueOnce(mockResponse);

            const result = await jenisCutiService.update(1, baseUpdatePayload);

            expect(apiClient.put).toHaveBeenCalledTimes(1);
            expect(apiClient.put).toHaveBeenCalledWith('/jenis-cuti/1', baseUpdatePayload);
            expect(result).toEqual(mockResponse);
        });

        it('harus kirim payload persis (tanpa transformasi)', async () => {
            vi.mocked(apiClient.put).mockResolvedValueOnce(baseJenisCutiResponse);

            await jenisCutiService.update(1, baseUpdatePayload);

            const calledPayload = vi.mocked(apiClient.put).mock.calls[0][1];
            expect(calledPayload).toEqual(baseUpdatePayload);
        });

        it('harus handle kuota replace (array baru)', async () => {
            const replacePayload: UpdateJenisCutiRequest = {
                ...baseUpdatePayload,
                kuota: [
                    {
                        kategori_pegawai: 'PJLP',
                        kuota_default: 10,
                        butuh_masa_kerja_min: 0,
                        menghanguskan_cuti_tahunan: false,
                    },
                ],
            };
            vi.mocked(apiClient.put).mockResolvedValueOnce(baseJenisCutiResponse);

            await jenisCutiService.update(1, replacePayload);

            const calledPayload = vi.mocked(apiClient.put).mock.calls[0][1] as UpdateJenisCutiRequest;
            expect(calledPayload.kuota).toHaveLength(1);
            expect(calledPayload.kuota[0].kategori_pegawai).toBe('PJLP');
        });

        it('harus handle kuota kosong (delete semua kuota)', async () => {
            const emptyKuota: UpdateJenisCutiRequest = {
                ...baseUpdatePayload,
                kuota: [],
            };
            vi.mocked(apiClient.put).mockResolvedValueOnce(baseJenisCutiResponse);

            await jenisCutiService.update(1, emptyKuota);

            const calledPayload = vi.mocked(apiClient.put).mock.calls[0][1] as UpdateJenisCutiRequest;
            expect(calledPayload.kuota).toEqual([]);
        });

        it('harus TIDAK memanggil method lain', async () => {
            vi.mocked(apiClient.put).mockResolvedValueOnce(baseJenisCutiResponse);

            await jenisCutiService.update(1, baseUpdatePayload);

            expect(apiClient.put).toHaveBeenCalledTimes(1);
            expect(apiClient.get).not.toHaveBeenCalled();
            expect(apiClient.post).not.toHaveBeenCalled();
            expect(apiClient.patch).not.toHaveBeenCalled();
            expect(apiClient.delete).not.toHaveBeenCalled();
        });

        it('harus meneruskan error Not Found (Negative Path)', async () => {
            const mockError = new Error('Data tidak ditemukan');
            vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

            await expect(jenisCutiService.update(9999, baseUpdatePayload))
                .rejects.toThrow('Data tidak ditemukan');

            expect(apiClient.put).toHaveBeenCalledWith('/jenis-cuti/9999', baseUpdatePayload);
        });

        it('harus meneruskan error Duplicate Kode saat update (Negative Path)', async () => {
            const mockError = new Error('Data sudah terdaftar');
            vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

            await expect(jenisCutiService.update(1, baseUpdatePayload)).rejects.toThrow('sudah terdaftar');
        });

        it('harus meneruskan error Validasi (Negative Path)', async () => {
            const invalidPayload: UpdateJenisCutiRequest = {
                ...baseUpdatePayload,
                kode: '',
            };
            const mockError = new Error('Validasi gagal');
            vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

            await expect(jenisCutiService.update(1, invalidPayload)).rejects.toThrow('Validasi gagal');
        });

        it('harus meneruskan error saat butuh_masa_kerja_min negatif (backend reject)', async () => {
            const invalidValuePayload: UpdateJenisCutiRequest = {
                ...baseUpdatePayload,
                kuota: [
                    {
                        kategori_pegawai: 'PNS',
                        kuota_default: 12,
                        butuh_masa_kerja_min: -3, // ← nilai invalid
                        menghanguskan_cuti_tahunan: false,
                    },
                ],
            };

            const mockError = new Error('Format input tidak valid');
            vi.mocked(apiClient.put).mockRejectedValueOnce(mockError);

            await expect(jenisCutiService.update(1, invalidValuePayload)).rejects.toThrow('tidak valid');
        });

        it('ID besar tetap terkirim dengan benar', async () => {
            vi.mocked(apiClient.put).mockResolvedValueOnce(baseJenisCutiResponse);

            await jenisCutiService.update(999999, baseUpdatePayload);

            expect(apiClient.put).toHaveBeenCalledWith('/jenis-cuti/999999', baseUpdatePayload);
        });
    });

    // =========================================
    // 5. DELETE
    // =========================================
    describe('delete', () => {
        it('harus memanggil apiClient.delete dengan endpoint yang benar', async () => {
            const mockResponse = { ...baseJenisCutiResponse, id: 1 };
            vi.mocked(apiClient.delete).mockResolvedValueOnce(mockResponse);

            const result = await jenisCutiService.delete(1);

            expect(apiClient.delete).toHaveBeenCalledTimes(1);
            expect(apiClient.delete).toHaveBeenCalledWith('/jenis-cuti/1');
            expect(result).toEqual(mockResponse);
        });

        it('harus TIDAK memanggil method lain', async () => {
            vi.mocked(apiClient.delete).mockResolvedValueOnce(baseJenisCutiResponse);

            await jenisCutiService.delete(1);

            expect(apiClient.delete).toHaveBeenCalledTimes(1);
            expect(apiClient.get).not.toHaveBeenCalled();
            expect(apiClient.post).not.toHaveBeenCalled();
            expect(apiClient.put).not.toHaveBeenCalled();
            expect(apiClient.patch).not.toHaveBeenCalled();
        });

        it('harus meneruskan error Not Found (Negative Path)', async () => {
            const mockError = new Error('Data tidak ditemukan');
            vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

            await expect(jenisCutiService.delete(9999)).rejects.toThrow('Data tidak ditemukan');
            expect(apiClient.delete).toHaveBeenCalledWith('/jenis-cuti/9999');
        });

        it('harus meneruskan error FK Restrict (dipakai pengajuan cuti) (Negative Path)', async () => {
            const mockError = new Error('Jenis cuti tidak bisa dihapus karena masih dipakai');
            vi.mocked(apiClient.delete).mockRejectedValueOnce(mockError);

            await expect(jenisCutiService.delete(1)).rejects.toThrow('tidak bisa dihapus');
        });

        it('ID besar tetap terkirim dengan benar', async () => {
            vi.mocked(apiClient.delete).mockResolvedValueOnce(baseJenisCutiResponse);

            await jenisCutiService.delete(999999);

            expect(apiClient.delete).toHaveBeenCalledWith('/jenis-cuti/999999');
        });
    });

    // =========================================
    // 6. INTEGRATION
    // =========================================
    describe('Integration', () => {
        it('CRUD flow: create → getById → update → delete', async () => {
            vi.mocked(apiClient.post).mockResolvedValueOnce(baseJenisCutiResponse);
            vi.mocked(apiClient.get).mockResolvedValueOnce(baseJenisCutiResponse);
            vi.mocked(apiClient.put).mockResolvedValueOnce({
                ...baseJenisCutiResponse,
                nama: 'Updated',
            });
            vi.mocked(apiClient.delete).mockResolvedValueOnce(baseJenisCutiResponse);

            // Create
            const created = await jenisCutiService.create(baseCreatePayload);
            expect(created.id).toBe(1);

            // GetById
            const fetched = await jenisCutiService.getById(1);
            expect(fetched.id).toBe(1);

            // Update
            const updated = await jenisCutiService.update(1, baseUpdatePayload);
            expect(updated.nama).toBe('Updated');

            // Delete
            const deleted = await jenisCutiService.delete(1);
            expect(deleted.id).toBe(1);

            // Verify semua method terpanggil 1x
            expect(apiClient.post).toHaveBeenCalledTimes(1);
            expect(apiClient.get).toHaveBeenCalledTimes(1);
            expect(apiClient.put).toHaveBeenCalledTimes(1);
            expect(apiClient.delete).toHaveBeenCalledTimes(1);
        });

        it('semua endpoint pakai prefix /jenis-cuti', async () => {
            vi.mocked(apiClient.get).mockResolvedValue([]);
            vi.mocked(apiClient.post).mockResolvedValue(baseJenisCutiResponse);
            vi.mocked(apiClient.put).mockResolvedValue(baseJenisCutiResponse);
            vi.mocked(apiClient.delete).mockResolvedValue(baseJenisCutiResponse);

            await jenisCutiService.getAll();
            await jenisCutiService.getById(1);
            await jenisCutiService.create(baseCreatePayload);
            await jenisCutiService.update(1, baseUpdatePayload);
            await jenisCutiService.delete(1);

            // Verify semua URL punya prefix /jenis-cuti
            const getUrls = vi.mocked(apiClient.get).mock.calls.map((c) => c[0]);
            const postUrl = vi.mocked(apiClient.post).mock.calls[0][0];
            const putUrl = vi.mocked(apiClient.put).mock.calls[0][0];
            const deleteUrl = vi.mocked(apiClient.delete).mock.calls[0][0];

            expect(getUrls[0]).toBe('/jenis-cuti');
            expect(getUrls[1]).toBe('/jenis-cuti/1');
            expect(postUrl).toBe('/jenis-cuti');
            expect(putUrl).toBe('/jenis-cuti/1');
            expect(deleteUrl).toBe('/jenis-cuti/1');
        });
    });
});
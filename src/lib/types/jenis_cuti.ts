/**
 * Kategori pegawai untuk kuota cuti.
 */
export type KategoriPegawai = 'PNS' | 'PPPK' | 'PJLP';

/**
 * Kuota cuti per kategori pegawai.
 */
export interface JenisCutiKuota {
    id: number;
    kategori_pegawai: KategoriPegawai;
    kuota_default: number;
    butuh_masa_kerja_min: number;
    menghanguskan_cuti_tahunan: boolean;
}

/**
 * Master jenis cuti.
 */
export interface JenisCuti {
    id: number;
    kode: string;
    nama: string;
    keterangan: string;
    is_active: boolean;
    kuota: JenisCutiKuota[];
    created_at: string;
    updated_at: string;
}

/**
 * Payload kuota per kategori (untuk create & update).
 */
export interface JenisCutiKuotaRequest {
    kategori_pegawai: KategoriPegawai;
    kuota_default: number;
    butuh_masa_kerja_min: number;
    menghanguskan_cuti_tahunan: boolean;
}

/**
 * Payload untuk POST (Create).
 */
export interface CreateJenisCutiRequest {
    kode: string;
    nama: string;
    keterangan: string;
    is_active?: boolean;
    kuota: JenisCutiKuotaRequest[];
}

/**
 * Payload untuk PUT (Update).
 */
export interface UpdateJenisCutiRequest {
    kode: string;
    nama: string;
    keterangan: string;
    is_active?: boolean;
    kuota: JenisCutiKuotaRequest[];
}
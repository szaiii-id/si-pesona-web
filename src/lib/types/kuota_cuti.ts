/**
 * Representasi kuota cuti per pegawai per tahun per jenis cuti.
 */
export interface KuotaCuti {
    id: number;
    pegawai_id: number;
    nama_pegawai: string;
    nip: string;
    satuan_kerja: string;
    kategori_pegawai: string;

    jenis_cuti_id: number;
    kode_jenis_cuti: string;
    nama_jenis_cuti: string;
    tahun: number;

    // Kuota
    kuota_awal: number;
    carry_over_n1: number;
    carry_over_n2: number;
    terpakai: number;
    sisa: number;

    // Flag
    is_manual_override: boolean;

    // Audit
    created_at: string;
    updated_at: string;
}

/**
 * Payload untuk PUT (override manual).
 */
export interface UpdateKuotaCutiRequest {
    kuota_awal: number;
    carry_over_n1: number;
    carry_over_n2: number;
    terpakai: number;
}

/**
 * Payload untuk POST trigger carry over.
 */
export interface TriggerCarryOverRequest {
    tahun: number;
}

/**
 * Response list kuota cuti (dengan pagination).
 */
export interface KuotaCutiListResponse {
    data: KuotaCuti[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        total_pages: number;
    };
}

/**
 * Filter untuk list kuota cuti.
 */
export interface KuotaCutiFilter {
    tahun?: number;
    pegawai_id?: number;
    jenis_cuti_id?: number;
    search?: string;
    page?: number;
    limit?: number;
}
// ==========================================
// SATUAN KERJA TYPES
// ==========================================

// ==========================================
// RESPONSE
// ==========================================

/**
 * Representasi data Satuan Kerja (flat) dari API
 */
export interface Satker {
    id: number;
    nama_satuan_kerja: string;
    alias: string | null;
    parent_id: number | null;
    parent_nama: string | null;
    parent_alias: string | null;
    child_count: number;
    pegawai_count: number;
    created_at: string;
    updated_at: string;
}

/**
 * Representasi data Satuan Kerja (tree) dari API — dengan children
 */
export interface SatkerTree {
    id: number;
    nama_satuan_kerja: string;
    alias: string | null;
    parent_id: number | null;
    child_count: number;
    pegawai_count: number;
    children: SatkerTree[];
}

// ==========================================
// REQUEST
// ==========================================

/**
 * DTO untuk request pembuatan Satuan Kerja baru (POST)
 */
export interface CreateSatkerRequest {
    nama_satuan_kerja: string;
    alias?: string;
    parent_id?: number | null;
}

/**
 * DTO untuk request pembaruan data Satuan Kerja (PUT)
 */
export interface UpdateSatkerRequest {
    nama_satuan_kerja: string;
    alias?: string;
    parent_id?: number | null;
}
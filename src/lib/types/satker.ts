/**
 * Representasi data Satuan Kerja yang dikembalikan oleh API (SatkerResponse)
 */
export interface Satker {
    id: number;
    nama_satuan_kerja: string;
    alias: string;
}

/**
 * DTO untuk request pembuatan Satuan Kerja baru (POST)
 */
export interface CreateSatkerRequest {
    nama_satuan_kerja: string;
    alias?: string;
}

/**
 * DTO untuk request pembaruan data Satuan Kerja (PUT)
 * Saat ini strukturnya sama dengan Create, tapi dipisah (Best Practice)
 * agar ke depannya mudah jika ada field yang hanya boleh di-update (bukan di-create).
 */
export interface UpdateSatkerRequest {
    nama_satuan_kerja: string;
    alias?: string;
}
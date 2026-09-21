/**
 * Representasi data Jenis yang dikembalikan oleh API (JenisResponse)
 */
export interface Jenis {
    id: number;
    nama_jenis: string;
}

/**
 * DTO untuk request pembuatan Jenis baru (POST)
 */
export interface CreateJenisRequest {
    nama_jenis: string;
}

/**
 * DTO untuk request pembaruan data Jenis (PUT)
 * Saat ini strukturnya sama dengan Create, tapi dipisah (Best Practice)
 * agar ke depannya mudah jika ada field yang hanya boleh di-update (bukan di-create).
 */
export interface UpdateJenisRequest {
    nama_jenis: string;
}
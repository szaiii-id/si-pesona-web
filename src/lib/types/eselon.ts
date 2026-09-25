/**
 * Representasi data Eselon yang dikembalikan oleh API (EselonResponse)
 */
export interface Eselon {
    id: number;
    nama_eselon: string;
    tingkat: number;
}

/**
 * DTO untuk request pembuatan Eselon baru (POST)
 */
export interface CreateEselonRequest {
    nama_eselon: string;
    tingkat: number;
}

/**
 * DTO untuk request pembaruan data Eselon (PUT)
 * Saat ini strukturnya sama dengan Create, tapi dipisah (Best Practice)
 * agar ke depannya mudah jika ada field yang hanya boleh di-update (bukan di-create).
 */
export interface UpdateEselonRequest {
    nama_eselon: string;
    tingkat: number;
}
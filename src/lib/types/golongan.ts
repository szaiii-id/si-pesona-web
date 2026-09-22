/**
 * Representasi murni dari entity/DTO Golongan dari backend.
 */
export interface Golongan {
    id: number;
    kategori: string;
    kode_ruang: string;
    nama_pangkat: string;
    keterangan: string;
}

/**
 * Payload untuk POST (Create).
 */
export interface CreateGolonganRequest {
    kategori: string;
    kode_ruang: string;
    nama_pangkat: string;
    keterangan: string;
}

/**
 * Payload untuk PUT (Update).
 */
export interface UpdateGolonganRequest {
    kategori: string;
    kode_ruang: string;
    nama_pangkat: string;
    keterangan: string;
}
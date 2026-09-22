/**
 * Representasi murni dari entity/DTO StatusPegawai dari backend.
 */
export interface StatusPegawai {
    id: number;
    nama_status: string;
}

/**
 * Payload untuk POST (Create).
 */
export interface CreateStatusPegawaiRequest {
    nama_status: string;
}

/**
 * Payload untuk PUT (Update).
 */
export interface UpdateStatusPegawaiRequest {
    nama_status: string;
}
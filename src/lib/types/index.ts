/**
 * Standar balasan (response) dari Backend Golang.
 * Sesuai dengan format di utils/response/response.go
 * 
 * @template T - Tipe data payload spesifik (misal: SatkerResponse, UserResponse)
 */
export interface ApiResponse<T = unknown> {
    /** HTTP Status Code (contoh: 200, 201, 400, 500) */
    status: number;
    
    /** Pesan deskriptif dari backend */
    message: string;
    
    /** 
     * Payload data utama.
     * Bisa berupa object tunggal, array of objects, atau null jika error.
     */
    data: T | null;
}

/**
 * (Opsional) Persiapan jika nanti ada fitur Pagination di Backend
 */
export interface PaginatedData<T> {
    items: T[];
    total: number;
    page: number;
    limit: number;
    total_pages: number;
}
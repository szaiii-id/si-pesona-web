/**
 * Representasi murni dari entity/DTO Jabatan dari backend.
 */
export interface Jabatan {
    id: number;
    nama_jabatan: string;
    jenis_id: number;
    eselon_id: number;
}

/**
 * Payload yang dikirim saat melakukan POST (Create).
 * ID tidak disertakan karena di-generate oleh database (SERIAL).
 */
export interface CreateJabatanRequest {
    nama_jabatan: string;
    jenis_id: number;
    eselon_id: number;
}

/**
 * Payload yang dikirim saat melakukan PUT (Update).
 * (Bisa sama persis dengan Create, dipisah agar semantic dan 
 * mudah dimodifikasi jika aturan update berbeda di masa depan).
 */
export interface UpdateJabatanRequest {
    nama_jabatan: string;
    jenis_id: number;
    eselon_id: number;
}

/**
 * Tipe data khusus untuk kebutuhan UI (Antarmuka).
 * Saat menampilkan data di tabel (Datatable), kita butuh nama dari Jenis dan Eselon,
 * bukan sekadar ID-nya. Field ini opsional (?) karena dirender manual di frontend.
 */
export interface JabatanTableRow extends Jabatan {
    nama_jenis?: string;
    nama_eselon?: string;
}
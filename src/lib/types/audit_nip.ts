/**
 * DTO untuk request perbaikan NIP (PATCH /pegawai/{id}/nip)
 */
export interface UpdateNIPRequest {
    nip: string;
    alasan: string;
}

/**
 * Representasi data audit log perubahan NIP
 * (response dari GET /pegawai/{id}/audit-nip)
 */
export interface AuditNIP {
    id: number;
    pegawai_id: number;
    nip_lama: string;
    nip_baru: string;
    alasan: string;
    diubah_oleh: number;
    nama_pengubah: string;
    created_at: string;
}
export interface RiwayatJabatan {
    id: number;
    pegawai_id: number;
    jabatan_id: number;
    jabatan_nama: string;
    satuan_kerja_id: number;
    satuan_kerja_nama: string;
    tmt_jabatan: string;
    nomor_sk: string;
    is_active: boolean;
    created_at: string;
}

export interface CreateRiwayatJabatanRequest {
    jabatan_id: number;
    satuan_kerja_id: number;
    tmt_jabatan: string;
    nomor_sk?: string;
    is_active: boolean;
}

export interface UpdateRiwayatJabatanRequest {
    jabatan_id: number;
    satuan_kerja_id: number;
    tmt_jabatan: string;
    nomor_sk?: string;
    is_active: boolean;
}
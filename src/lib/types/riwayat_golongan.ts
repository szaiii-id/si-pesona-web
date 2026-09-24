export interface RiwayatGolongan {
    id: number;
    pegawai_id: number;
    golongan_id: number;
    golongan_kategori: string;
    golongan_kode_ruang: string;
    golongan_pangkat: string;
    tmt_golongan: string;
    nomor_sk: string;
    is_active: boolean;
    created_at: string;
}

export interface CreateRiwayatGolonganRequest {
    golongan_id: number;
    tmt_golongan: string;
    nomor_sk?: string;
    is_active: boolean;
}

export interface UpdateRiwayatGolonganRequest {
    golongan_id: number;
    tmt_golongan: string;
    nomor_sk?: string;
    is_active: boolean;
}
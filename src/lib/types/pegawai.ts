export interface Pegawai {
    id: number;
    user_id: number | null;
    nip: string;
    status_pegawai_id: number;
    status_pegawai: string;
    gelar_depan: string;
    nama: string;
    gelar_belakang: string;
    nama_panggilan: string;
    pendidikan_akhir: string;
    avatar_url: string;
    tgl_berhenti: string | null;
    created_at: string;
    updated_at: string;
}

export interface CreatePegawaiRequest {
    nip?: string;
    password?: string;
    role?: 'admin' | 'pegawai' | 'pimpinan';

    status_pegawai_id: number;
    gelar_depan?: string;
    nama: string;
    gelar_belakang?: string;
    nama_panggilan?: string;
    pendidikan_akhir?: string;
    avatar_url?: string;
    tgl_berhenti?: string | null;

    // Golongan (riwayat awal)
    golongan_id: number;
    tmt_golongan: string;
    nomor_sk_golongan?: string;

    // Jabatan (riwayat awal)
    jabatan_id: number;
    satuan_kerja_id: number;
    tmt_jabatan: string;
    nomor_sk_jabatan?: string;
}

export interface UpdatePegawaiRequest {
    status_pegawai_id: number;
    gelar_depan?: string;
    nama: string;
    gelar_belakang?: string;
    nama_panggilan?: string;
    pendidikan_akhir?: string;
    avatar_url?: string;
    tgl_berhenti?: string | null;
}

export interface PegawaiListResponse {
    data: Pegawai[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        total_pages: number;
    };
}
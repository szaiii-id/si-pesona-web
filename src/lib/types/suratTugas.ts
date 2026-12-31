export interface SuratTugasPeserta {
	id: number;
	pegawai_id: number | null;
	nama: string;
	nip: string;
	jabatan: string;
	pangkat_golongan: string | null;
	urutan: number;
}

export interface SuratTugas {
	id: number;
	tahun_surat: number;
	nomor_urut: number | null;
	nomor_surat: string;
	tanggal_surat: string;
	perihal: string;
	dasar: string[];
	untuk: string;
	tujuan_daerah: string;
	tempat_tujuan: string;
	tanggal_mulai: string;
	tanggal_selesai: string;
	pengaju_nama: string;
	ditetapkan_di: string;
	penandatangan_label: string;
	penandatangan_nama: string;
	penandatangan_pangkat: string;
	penandatangan_nip: string;
	paraf_hierarki: string[];
	peserta: SuratTugasPeserta[];
	created_by?: number | null;
	updated_by?: number | null;
	created_at: string;
	updated_at: string;
}

export interface SuratTugasListResponse {
	data: SuratTugas[];
	pagination: {
		page: number;
		limit: number;
		total: number;
		total_pages: number;
	};
}

export interface SuratTugasFilter {
	tahun?: number | string;
	q?: string;
	page?: number;
	limit?: number;
}

export interface SuratTugasPesertaPayload {
	pegawai_id: number;
}

export interface SuratTugasPayload {
	tanggal_surat: string;
	tahun_surat: number;
	nomor_urut?: number | null;
	nomor_surat?: string | null;
	auto_nomor?: boolean;
	perihal: string;
	dasar: string[];
	untuk: string;
	tujuan_daerah: string;
	tempat_tujuan: string;
	tanggal_mulai: string;
	tanggal_selesai: string;
	pengaju_nama: string;
	ditetapkan_di: string;
	penandatangan_label: string;
	penandatangan_nama: string;
	penandatangan_pangkat: string;
	penandatangan_nip: string;
	paraf_hierarki: string[] | null;
	peserta: SuratTugasPesertaPayload[];
}

export interface NextNomorSuratTugas {
	tahun: number;
	nomor_urut: number;
	nomor_surat: string;
}

export interface SuratTugasDefaults {
	ditetapkan_di: string;
	penandatangan_label: string;
	penandatangan_nama: string;
	penandatangan_pangkat: string;
	penandatangan_nip: string;
	paraf_hierarki: string[];
}

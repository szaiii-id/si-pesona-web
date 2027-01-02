export interface SuratTugasPeserta {
	id: number;
	pegawai_id: number | null;
	nama: string;
	nama_panggilan?: string;
	satuan_kerja_alias?: string;
	satuan_kerja_nama?: string;
	nip: string;
	jabatan: string;
	pangkat_golongan: string | null;
	urutan: number;
}

export interface SuratTugas {
	id: number;
	tahun_surat: number;
	kode_klasifikasi_spt: string;
	nomor_urut: number | null;
	nomor_urut_formatted?: string;
	status?: 'draft' | 'terbit' | 'batal';
	alasan_batal?: string;
	alasan_audit?: string;
	submitted_at?: string | null;
	submitted_by?: number | null;
	catatan_revisi?: string;
	published_at?: string | null;
	published_by?: number | null;
	nomor_surat: string;
	tanggal_surat: string;
	perihal: string;
	dasar: string[];
	untuk: string;
	untuk_items: string[];
	tujuan_daerah: string;
	tempat_tujuan: string;
	tanggal_mulai: string;
	tanggal_selesai: string;
	pengaju_pegawai_id: number | null;
	pengaju_nama: string;
	pengaju_nip: string;
	ditetapkan_di: string;
	penandatangan_label: string;
	penandatangan_nama: string;
	penandatangan_pangkat: string;
	penandatangan_nip: string;
	paraf_hierarki: string[];
	tanpa_paraf_hierarki?: boolean;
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
	kode_klasifikasi_spt?: string;
	perihal: string;
	dasar: string[];
	untuk: string;
	untuk_items: string[];
	tujuan_daerah: string;
	tempat_tujuan: string;
	tanggal_mulai: string;
	tanggal_selesai: string;
	pengaju_pegawai_id: number | null;
	pengaju_nama?: string;
	peserta: SuratTugasPesertaPayload[];
	alasan_audit?: string;
	tanpa_paraf_hierarki?: boolean;
}

export interface NextNomorSuratTugas {
	tahun: number;
	nomor_urut: number;
	nomor_urut_formatted?: string;
	nomor_surat: string;
}

export interface SuratTugasDefaults {
	ditetapkan_di: string;
	penandatangan_label: string;
	penandatangan_nama: string;
	penandatangan_pangkat: string;
	penandatangan_nip: string;
	paraf_hierarki: string[];
	tanpa_paraf_hierarki?: boolean;
}

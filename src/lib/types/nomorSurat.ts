export type JenisBukuMandiri = 'nota_dinas' | 'surat_keluar' | 'sk' | 'order';
export type JenisBukuPenomoran = JenisBukuMandiri | 'spt' | 'sppd';

export interface JenisSurat {
	id: number;
	kode: string;
	nama_label: string;
	mode_penomoran: 'auto' | 'manual';
	nomor_awal: number;
	kode_klasifikasi_default: string;
	kode_instansi_override: string | null;
	format_template: string;
	aktif: boolean;
	created_at: string;
	updated_at: string;
}

export interface NomorSurat {
	id: number;
	jenis_id: number;
	jenis_kode: string;
	jenis_nama: string;
	tahun: number;
	nomor_urut: number | null;
	nomor_sisipan: string | null;
	kode_klasifikasi: string;
	kode_instansi: string;
	nomor_lengkap: string;
	tanggal_surat: string;
	perihal: string;
	bidang_nama: string;
	pengaju_pegawai_id: number | null;
	pengaju_nama: string;
	keterangan: string;
	source_type: string;
	source_id: number | null;
	status: 'draft' | 'terbit' | 'batal';
	alasan_batal: string;
	lampiran_nama_asli: string | null;
	lampiran_mime: string | null;
	lampiran_ukuran: number | null;
	lampiran_ada: boolean;
	created_by: number | null;
	updated_by: number | null;
	created_at: string;
	updated_at: string;
}

export interface NomorSuratListResponse {
	data: NomorSurat[];
	pagination: {
		page: number;
		limit: number;
		total: number;
		total_pages: number;
	};
}

export interface NomorSuratFilter {
	tahun?: number | string;
	bulan?: number | string;
	status?: string;
	q?: string;
	page?: number;
	limit?: number;
}

export interface NomorSuratPayload {
	tahun?: number;
	nomor_urut?: number | null;
	nomor_sisipan: string;
	kode_klasifikasi: string;
	tanggal_surat: string;
	perihal: string;
	bidang_nama: string;
	pengaju_nama: string;
	keterangan: string;
	status?: 'draft' | 'terbit';
}

export interface NextNomorSurat {
	jenis_kode: string;
	tahun: number;
	mode_penomoran: 'auto' | 'manual';
	nomor_urut: number | null;
	nomor_lengkap: string;
	kode_klasifikasi: string;
	kode_instansi: string;
}

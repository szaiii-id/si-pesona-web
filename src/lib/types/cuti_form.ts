export type SatuanDurasi = 'hari_kerja' | 'hari_kalender' | 'bulan' | 'tahun';

export interface FieldOption {
	value: string;
	label: string;
}

export interface CutiFormField {
	key: string;
	label: string;
	type: 'text' | 'textarea' | 'date' | 'select';
	required: boolean;
	options?: FieldOption[];
	placeholder?: string;
	help?: string;
}

export interface CutiAttachmentRule {
	kategori: string;
	label: string;
	required: boolean;
	accept: string[];
	max_size_mb: number;
}

export interface CutiFormSchema {
	jenis_cuti_id: number;
	kode: string;
	nama: string;
	schema_version: number;
	satuan_durasi: SatuanDurasi;
	fields: CutiFormField[];
	attachments: CutiAttachmentRule[];
}

export interface PreviewDurasiRequest {
	jenis_cuti_id: number;
	tanggal_mulai: string;
	tanggal_selesai: string;
}

export interface PreviewDurasiResponse {
	jumlah_hari_kerja: number;
	durasi_nilai: number;
	satuan_durasi: SatuanDurasi;
	label: string;
	valid: boolean;
	error?: string;
	libur_belum_tersedia?: boolean;
	tahun_tanpa_libur?: number[];
}

export interface LampiranCuti {
	id: number;
	pengajuan_cuti_id: number;
	kategori: string;
	nama_asli: string;
	mime_type: string;
	ukuran: number;
	created_at: string;
}

export interface LampiranFileInput {
	kategori: string;
	file: File;
}

export type DataTambahan = Record<string, string>;

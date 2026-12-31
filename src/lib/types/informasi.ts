export type InformasiKategori = 'pengumuman' | 'perpustakaan';

export interface InformasiLampiran {
	id: number;
	informasi_id: number;
	nama_asli: string;
	mime_type: string;
	ukuran: number;
	created_at: string;
}

export interface Informasi {
	id: number;
	kategori: InformasiKategori;
	judul: string;
	deskripsi: string;
	catatan: string;
	created_by?: number | null;
	updated_by?: number | null;
	pembuat: string;
	created_at: string;
	updated_at: string;
	lampiran: InformasiLampiran[];
}

export interface InformasiFilter {
	kategori?: InformasiKategori;
	search?: string;
	page?: number;
	limit?: number;
}

export interface InformasiPagination {
	page: number;
	limit: number;
	total: number;
	total_pages: number;
}

export interface InformasiListResponse {
	data: Informasi[];
	pagination: InformasiPagination;
}

export interface CreateInformasiRequest {
	kategori: InformasiKategori;
	judul: string;
	deskripsi?: string;
	catatan?: string;
}

export type UpdateInformasiRequest = CreateInformasiRequest;

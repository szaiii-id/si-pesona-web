export interface KodeKlasifikasi {
	id: number;
	kode: string;
	parent_kode: string;
	uraian: string;
	level: number;
	rumpun: string;
	fungsi: 'fasilitatif' | 'substantif' | string;
	kata_kunci: string;
	is_selectable: boolean;
	is_favorit: boolean;
	is_active: boolean;
	sumber_regulasi: string;
	catatan: string;
	parent_uraian?: string;
	nama_path?: string;
	jumlah_anak?: number;
	created_at: string;
	updated_at: string;
}

export interface KodeKlasifikasiListResponse {
	data: KodeKlasifikasi[];
	pagination: {
		page: number;
		limit: number;
		total: number;
		total_pages: number;
	};
}

export interface KodeKlasifikasiTreeNode {
	kode: string;
	parent_kode: string;
	uraian: string;
	level: number;
	rumpun: string;
	fungsi: string;
	kata_kunci: string;
	is_selectable: boolean;
	is_favorit: boolean;
	is_active: boolean;
	sumber_regulasi: string;
	catatan: string;
	children: KodeKlasifikasiTreeNode[];
}

export interface KodeKlasifikasiTreeResponse {
	data: KodeKlasifikasiTreeNode[];
	total: number;
}

export interface KodeKlasifikasiFilter {
	q?: string;
	rumpun?: string;
	fungsi?: string;
	favorit?: boolean | string;
	selectable?: boolean | string;
	aktif?: boolean | string;
	page?: number;
	limit?: number;
}

export interface CreateKodeKlasifikasiRequest {
	kode: string;
	parent_kode?: string;
	uraian: string;
	rumpun?: string;
	fungsi?: string;
	kata_kunci?: string;
	is_selectable?: boolean;
	is_favorit?: boolean;
	is_active?: boolean;
	sumber_regulasi?: string;
	catatan?: string;
}

export interface UpdateKodeKlasifikasiRequest {
	parent_kode?: string;
	uraian: string;
	rumpun?: string;
	fungsi?: string;
	kata_kunci?: string;
	is_selectable?: boolean;
	is_favorit?: boolean;
	is_active?: boolean;
	sumber_regulasi?: string;
	catatan?: string;
}

export interface PatchKodeKlasifikasiRequest {
	is_selectable?: boolean;
	is_favorit?: boolean;
	is_active?: boolean;
	kata_kunci?: string;
	uraian?: string;
	catatan?: string;
}

export interface KodeKlasifikasiImportItem {
	baris: number;
	kode: string;
	uraian: string;
	action: 'create' | 'update' | 'unchanged' | 'error' | string;
	note: string;
}

export interface KodeKlasifikasiImportPreview {
	total: number;
	create: number;
	update: number;
	unchanged: number;
	error: number;
	applied: boolean;
	items: KodeKlasifikasiImportItem[];
}

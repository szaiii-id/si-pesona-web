export type HariLiburJenis = 'nasional' | 'cuti_bersama';
export type HariLiburSumber = 'sync' | 'manual';

export interface HariLibur {
	id: number;
	tanggal: string;
	nama: string;
	jenis: HariLiburJenis;
	sumber: HariLiburSumber;
	is_aktif: boolean;
	updated_by?: number | null;
	created_at: string;
	updated_at: string;
}

export interface HariLiburFilter {
	tahun?: number;
	jenis?: HariLiburJenis | '';
	sumber?: HariLiburSumber | '';
	is_aktif?: boolean | null;
	q?: string;
}

export interface CreateHariLiburRequest {
	tanggal: string;
	nama: string;
	jenis: HariLiburJenis;
}

export interface UpdateHariLiburRequest {
	tanggal: string;
	nama: string;
	jenis: HariLiburJenis;
	is_aktif?: boolean;
}

export interface HariLiburSyncLog {
	id: number;
	status: 'success' | 'failed' | 'disabled';
	sumber_url: string;
	tahun_target: number[];
	jumlah_baru: number;
	jumlah_diperbarui: number;
	jumlah_dinonaktifkan: number;
	jumlah_dilewati_manual: number;
	pesan_error: string;
	dijalankan_oleh?: number | null;
	started_at: string;
	finished_at: string;
}

export interface HariLiburStatus {
	sync_configured: boolean;
	tahun_berjalan: number;
	tahun_depan: number;
	jumlah_aktif_tahun_berjalan: number;
	jumlah_aktif_tahun_depan: number;
	status_sync: string;
	last_sync: HariLiburSyncLog | null;
}

export interface HariLiburImportResult {
	jumlah_baru: number;
	jumlah_diperbarui: number;
	jumlah_duplikat: number;
	jumlah_diproses: number;
	errors: string[];
}

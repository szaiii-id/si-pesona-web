export interface KopSnapshotSummary {
	id: number;
	captured_at: string;
	nama_instansi: string;
	dinas: string;
	pemprov: string;
	kota: string;
	has_logo: boolean;
	logo_sha256?: string;
	source_reason: string;
	document_count: number;
}

export interface KopSnapshotListResponse {
	data: KopSnapshotSummary[];
	legacy_unpinned_count: number;
}

export interface KopBackfillResponse {
	snapshot_id?: number;
	surat_tugas: number;
	sppd: number;
	pengajuan_cuti: number;
	sppd_rincian_biaya: number;
	total: number;
}

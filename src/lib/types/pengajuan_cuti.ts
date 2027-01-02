import type { DataTambahan, LampiranCuti } from './cuti_form';

/**
 * Representasi tanggal libur per pengajuan cuti.
 */
export interface ParafHierarkiItem {
	jabatan: string;
	nama: string;
	nip: string;
}

export interface PengajuanCutiLibur {
	id: number;
	tanggal: string;
	keterangan: string;
}

/**
 * Representasi pengajuan cuti (response).
 */
export interface PengajuanCuti {
	id: number;

	// Data pegawai
	pegawai_id: number;
	nama_pegawai: string;
	nip: string;
	jabatan: string;
	golongan: string;
	satuan_kerja: string;
	kategori_pegawai: string;
	masa_kerja: string;

	// Data jenis cuti
	jenis_cuti_id: number;
	kode_jenis_cuti: string;
	nama_jenis_cuti: string;

	// Detail cuti
	alasan: string;
	tanggal_mulai: string;
	tanggal_selesai: string;
	jumlah_hari_kerja: number;
	durasi_nilai?: number;
	satuan_durasi?: string;
	durasi_label?: string;
	form_schema_version?: number;
	data_tambahan?: DataTambahan;

	// Alamat selama cuti
	alamat_selama_cuti: string;
	telepon_selama_cuti: string;

	// Surat — komponen nomor terpisah + nomor lengkap hasil gabungan.
	// CATATAN SEMENTARA: penyimpanan komponen di cuti akan dikonsolidasikan ke
	// tabel pusat `surat_keluar` saat modul Surat Keluar dibuat.
	kode_klasifikasi_surat: string;
	nomor_surat_keluar: string;
	nama_instansi: string;
	tahun_surat: number;
	nomor_surat_lengkap: string;
	nomor_urut_formatted?: string;
	tanggal_surat: string;

	// Snapshot penandatangan & paraf hierarki
	penandatangan_label?: string;
	penandatangan_nama?: string;
	penandatangan_pangkat?: string;
	penandatangan_nip?: string;
	paraf_hierarki?: ParafHierarkiItem[];
	tanpa_paraf_hierarki?: boolean;

	// Snapshot sisa kuota
	sisa_n2: number;
	sisa_n1: number;
	sisa_n: number;

	// Carry over ke tahun N
	carry_n2: number;
	carry_n1: number;

	// Rumus total tersedia di N, mis: "12 + 6 + 6 - 4 = 20"
	sisa_n_rumus: string;

	// Status
	status: string;
	alasan_batal?: string;
	alasan_audit?: string;
	submitted_at?: string | null;
	submitted_by?: number | null;
	catatan_revisi?: string;
	published_at?: string | null;
	published_by?: number | null;

	// Tanggal libur
	tanggal_libur: PengajuanCutiLibur[];

	// Lampiran
	lampiran?: LampiranCuti[];

	// Audit
	created_at: string;
	updated_at: string;
}

/**
 * Payload tanggal libur (untuk create & update).
 */
export interface PengajuanCutiLiburRequest {
	tanggal: string;
	keterangan: string;
}

/**
 * Payload untuk POST (Create).
 */
export interface CreatePengajuanCutiRequest {
	pegawai_id: number;
	jenis_cuti_id: number;
	alasan: string;
	tanggal_mulai: string;
	tanggal_selesai: string;
	alamat_selama_cuti: string;
	telepon_selama_cuti: string;
	kode_klasifikasi_surat: string;
	nomor_surat_keluar: string;
	tahun_surat: number;
	tanggal_surat: string;
	tanggal_libur: PengajuanCutiLiburRequest[];
	data_tambahan?: DataTambahan;
	alasan_audit?: string;
	tanpa_paraf_hierarki?: boolean;
}

/**
 * Payload untuk PUT (Update).
 */
export interface UpdatePengajuanCutiRequest {
	jenis_cuti_id: number;
	alasan: string;
	tanggal_mulai: string;
	tanggal_selesai: string;
	alamat_selama_cuti: string;
	telepon_selama_cuti: string;
	kode_klasifikasi_surat: string;
	nomor_surat_keluar: string;
	tahun_surat: number;
	tanggal_surat: string;
	tanggal_libur: PengajuanCutiLiburRequest[];
	data_tambahan?: DataTambahan;
	alasan_audit?: string;
	tanpa_paraf_hierarki?: boolean;
}

/**
 * Response list pengajuan cuti (dengan pagination).
 */
export interface PengajuanCutiListResponse {
	data: PengajuanCuti[];
	pagination: {
		page: number;
		limit: number;
		total: number;
		total_pages: number;
	};
}

/**
 * Filter untuk list pengajuan cuti.
 */
export interface PengajuanCutiFilter {
	pegawai_id?: number;
	jenis_cuti_id?: number;
	status?: string;
	tanggal_dari?: string;
	tanggal_sampai?: string;
	search?: string;
	page?: number;
	limit?: number;
}

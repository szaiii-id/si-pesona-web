export type KwitansiStatus = 'draft' | 'verifikasi_ppk' | 'disetujui_pa' | 'lunas' | 'batal';

export interface Kwitansi {
	id: number;
	tahun_anggaran: number;
	kode_rekening: string;
	kode_sub_kegiatan: string;
	nama_sub_kegiatan: string;
	no_bku: string;
	tanggal_bku: string;
	sudah_terima_dari: string;
	keperluan: string;
	jumlah_uang: number;
	ppn: number;
	sisa: number;
	pph: number;
	jumlah_dibayarkan: number;
	kota_kwitansi: string;
	tanggal_kwitansi: string;
	tanggal_lunas: string;
	bendahara_pegawai_id: number | null;
	bendahara_nama: string;
	bendahara_nip: string;
	penerima_pegawai_id: number | null;
	penerima_nama: string;
	penerima_label_identitas: string;
	penerima_nomor_identitas: string;
	penerima_pangkat_golongan: string | null;
	pa_label: string;
	pa_nama: string;
	pa_pangkat_golongan: string | null;
	pa_nip: string;
	pptk_pegawai_id: number | null;
	pptk_nama: string;
	pptk_nip: string;
	/** @deprecated Dipertahankan untuk kompatibilitas respons API; dokumen tidak lagi merender kotak paraf PPK-SKPD. */
	tampilkan_kotak_paraf_ppk: boolean;
	status: KwitansiStatus;
	alasan_batal: string;
	rincian_biaya_ids: number[];
	created_by: number | null;
	updated_by: number | null;
	created_at: string;
	updated_at: string;
	warnings: string[];
}

export interface KwitansiListResponse {
	data: Kwitansi[];
	pagination: {
		page: number;
		limit: number;
		total: number;
		total_pages: number;
	};
}

export interface KwitansiFilter {
	tahun?: number | string;
	status?: string;
	q?: string;
	page?: number;
	limit?: number;
}

export interface KwitansiPayload {
	tahun_anggaran: number;
	kode_rekening: string;
	kode_sub_kegiatan: string;
	nama_sub_kegiatan: string;
	no_bku: string;
	tanggal_bku: string;
	sudah_terima_dari: string;
	keperluan: string;
	jumlah_uang: number;
	ppn: number;
	pph: number;
	kota_kwitansi: string;
	tanggal_kwitansi: string;
	tanggal_lunas: string;
	bendahara_pegawai_id?: number | null;
	bendahara_nama: string;
	bendahara_nip: string;
	penerima_pegawai_id?: number | null;
	penerima_nama: string;
	penerima_label_identitas: string;
	penerima_nomor_identitas: string;
	penerima_pangkat_golongan: string | null;
	pa_label: string;
	pa_nama: string;
	pa_pangkat_golongan: string | null;
	pa_nip: string;
	pptk_pegawai_id?: number | null;
	pptk_nama: string;
	pptk_nip: string;
	rincian_biaya_ids?: number[];
}

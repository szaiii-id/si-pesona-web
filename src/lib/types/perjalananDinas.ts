export interface RincianBiayaItem {
	id?: number;
	rincian_biaya_id?: number;
	urutan?: number;
	uraian_biaya: string;
	qty: number;
	satuan: string;
	tarif_satuan: number;
	jumlah?: number;
	nilai_bukti_riil: number | null;
	keterangan: string;
	is_pengeluaran_riil?: boolean;
}

export interface RincianBiayaResponse {
	id: number;
	sppd_id: number;
	kwitansi_id: number | null;
	tanggal_lampiran: string;
	total_biaya: number;
	uang_dibayar_semula: number;
	sisa_kurang_lebih: number;
	kota_tanda_terima: string;
	tanggal_tanda_terima: string;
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
	status: 'draft' | 'diajukan' | 'disetujui' | 'lunas';
	catatan_revisi: string;
	items: RincianBiayaItem[];
	jumlah_item_pengeluaran_riil?: number;
	created_by: number | null;
	updated_by: number | null;
	created_at: string;
	updated_at: string;
	warnings: string[];
}

export interface RincianBiayaPayload {
	tanggal_lampiran: string;
	uang_dibayar_semula: number;
	kota_tanda_terima: string;
	tanggal_tanda_terima: string;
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
	items: RincianBiayaItem[];
}

export interface BuktiPerjalanan {
	id: number;
	surat_tugas_id: number | null;
	keterangan_bukti: string;
	tanggal_bukti: string;
	nominal_bukti: number | null;
	nomor_referensi: string;
	nama_asli: string;
	mime_type: string;
	ukuran_bytes: number;
	uploaded_by: number | null;
	created_at: string;
	sppd_ids: number[];
	rincian_biaya_item_ids: number[];
	warnings: string[];
}

export interface BuktiUploadPayload {
	keterangan_bukti: string;
	tanggal_bukti?: string;
	nominal_bukti?: number | null;
	nomor_referensi?: string;
	surat_tugas_id?: number | null;
	rincian_biaya_item_id?: number | null;
	sppd_ids?: number[];
}

export interface LaporanPenandatangan {
	pegawai_id?: number | null;
	nama: string;
	nip: string;
	jabatan: string;
	urutan?: number;
}

export interface LaporanPDFoto {
	id: number;
	laporan_pd_id: number;
	urutan: number;
	keterangan_foto: string;
	mime_type: string;
	ukuran_bytes: number;
	created_at: string;
}

export interface LaporanPD {
	id: number;
	surat_tugas_id: number;
	dasar_items: string[];
	tanggal_tempat: string;
	keperluan: string;
	hasil_laporan: string;
	tindak_lanjut: string;
	penandatangan_peserta: LaporanPenandatangan[];
	foto: LaporanPDFoto[];
	created_by: number | null;
	updated_by: number | null;
	created_at: string;
	updated_at: string;
}

export interface LaporanPDPayload {
	dasar_items?: string[];
	tanggal_tempat?: string;
	keperluan?: string;
	hasil_laporan?: string;
	tindak_lanjut?: string;
	penandatangan_peserta?: LaporanPenandatangan[];
}

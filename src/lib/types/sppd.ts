export type SppdStatus = 'draft' | 'terbit' | 'selesai' | 'batal';
export type SppdLembar = '1' | '2' | 'all';

export interface SppdPengikut {
	nama: string;
	tanggal_lahir: string;
	keterangan: string;
}

export interface Sppd {
	id: number;
	nomor_surat_id: number | null;
	surat_tugas_id: number | null;
	pegawai_id: number;
	pengaju_pegawai_id: number | null;
	tahun_surat: number;
	lembar_ke: string;
	tanggal_dikeluarkan: string;
	tempat_dikeluarkan: string;
	pegawai_nama: string;
	pegawai_label_identitas: string;
	pegawai_nomor_identitas: string;
	pegawai_pangkat_golongan: string | null;
	pegawai_jabatan: string;
	pegawai_satuan_kerja: string;
	pengaju_nama: string;
	pa_label: string;
	pemberi_perintah: string;
	tingkat_biaya: string;
	perihal: string;
	maksud: string;
	alat_angkut: string;
	tempat_berangkat: string;
	tempat_tujuan: string;
	lokasi_tujuan_lengkap: string;
	tanggal_berangkat: string;
	tanggal_kembali: string;
	lama_hari: number;
	pengikut: SppdPengikut[];
	pembebanan_skpd: string;
	kode_sub_kegiatan: string;
	nama_sub_kegiatan: string;
	kode_rekening: string;
	keterangan_lain: string;
	penandatangan_label: string;
	penandatangan_nama: string;
	penandatangan_pangkat: string | null;
	penandatangan_nip: string;
	status: SppdStatus;
	alasan_batal: string;
	alasan_audit?: string;
	submitted_at?: string | null;
	submitted_by?: number | null;
	catatan_revisi?: string;
	published_at?: string | null;
	published_by?: number | null;
	kode_klasifikasi: string;
	kode_instansi?: string;
	tanggal_surat: string;
	nomor_urut: number | null;
	nomor_urut_formatted?: string;
	nomor_lengkap: string;
	nomor_status: string;
	created_by: number | null;
	updated_by: number | null;
	created_at: string;
	updated_at: string;
	warnings?: string[];
}

export interface SppdListResponse {
	data: Sppd[];
	pagination: {
		page: number;
		limit: number;
		total: number;
		total_pages: number;
	};
}

export interface SppdFilter {
	tahun?: number | string;
	bulan?: number | string;
	status?: string;
	q?: string;
	surat_tugas_id?: number;
	page?: number;
	limit?: number;
}

export interface SppdPayload {
	pegawai_id: number;
	surat_tugas_id?: number | null;
	tahun_surat?: number | null;
	kode_klasifikasi: string;
	perihal: string;
	lembar_ke: string;
	tanggal_surat?: string;
	tanggal_dikeluarkan: string;
	tempat_dikeluarkan: string;
	pegawai_label_identitas: string;
	pegawai_nomor_identitas?: string;
	pegawai_pangkat_golongan: string | null;
	pengaju_pegawai_id?: number | null;
	pengaju_nama: string;
	pa_label: string;
	pemberi_perintah: string;
	tingkat_biaya: string;
	maksud: string;
	alat_angkut: string;
	tempat_berangkat: string;
	tempat_tujuan: string;
	lokasi_tujuan_lengkap: string;
	tanggal_berangkat: string;
	tanggal_kembali: string;
	pengikut: SppdPengikut[];
	pembebanan_skpd: string;
	kode_sub_kegiatan: string;
	nama_sub_kegiatan: string;
	kode_rekening: string;
	keterangan_lain: string;
	penandatangan_label: string;
	penandatangan_nama: string;
	penandatangan_pangkat: string | null;
	penandatangan_nip: string;
	status?: 'draft' | 'terbit';
	alasan_audit?: string;
}

export interface GenerateSppdFromSptPayload {
	pegawai_ids?: number[];
	tahun_surat?: number | null;
	kode_klasifikasi?: string;
	perihal?: string;
	lembar_ke?: string;
	tanggal_dikeluarkan?: string;
	tanggal_surat?: string;
	tempat_dikeluarkan?: string;
	pengaju_pegawai_id?: number | null;
	pengaju_nama?: string;
	pa_label?: string;
	pemberi_perintah?: string;
	tingkat_biaya?: string;
	maksud?: string;
	alat_angkut?: string;
	tempat_berangkat?: string;
	tempat_tujuan?: string;
	lokasi_tujuan_lengkap?: string;
	tanggal_berangkat?: string;
	tanggal_kembali?: string;
	pengikut?: SppdPengikut[];
	pembebanan_skpd?: string;
	kode_sub_kegiatan?: string;
	nama_sub_kegiatan?: string;
	kode_rekening?: string;
	keterangan_lain?: string;
	pegawai_label_identitas?: string;
	penandatangan_label?: string;
	penandatangan_nama?: string;
	penandatangan_pangkat?: string | null;
	penandatangan_nip?: string;
}

export interface SppdBatchResponse {
	data: Sppd[];
	warnings: string[];
}

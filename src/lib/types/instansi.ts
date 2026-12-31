export interface Instansi {
	id: number;
	pemprov: string;
	dinas: string;
	alamat: string;
	telepon: string;
	website: string;
	email: string;
	kota: string;
	kode_klasifikasi_surat: string;
	kode_instansi_surat: string;
	pejabat_atas_jabatan: string;
	pejabat_atas_nama: string;
	pejabat_atas_nip: string;
	formulir_kepada: string;
	formulir_cq: string;
	formulir_kota_tujuan: string;
	has_logo: boolean;
	is_default_logo: boolean;
	logo_updated_at?: string | null;
	updated_at: string;
}

export interface UpdateInstansiRequest {
	pemprov: string;
	dinas: string;
	alamat: string;
	telepon: string;
	website: string;
	email: string;
	kota: string;
	kode_klasifikasi_surat: string;
	kode_instansi_surat: string;
	pejabat_atas_jabatan: string;
	pejabat_atas_nama: string;
	pejabat_atas_nip: string;
	formulir_kepada: string;
	formulir_cq: string;
	formulir_kota_tujuan: string;
}

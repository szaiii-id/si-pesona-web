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
	kode_klasifikasi_spt: string;
	spt_nomor_awal: number | null;
	spt_ditetapkan_di: string;
	spt_penandatangan_label: string;
	spt_penandatangan_nama: string;
	spt_penandatangan_pangkat: string;
	spt_penandatangan_nip: string;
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
	kode_klasifikasi_spt: string;
	spt_nomor_awal: number | null;
	spt_ditetapkan_di: string;
	spt_penandatangan_label: string;
	spt_penandatangan_nama: string;
	spt_penandatangan_pangkat: string;
	spt_penandatangan_nip: string;
}

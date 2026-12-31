export interface CutiKalenderSummaryJenis {
	jenis_cuti_id: number;
	kode: string;
	nama: string;
	jumlah: number;
}

export interface CutiKalenderSummary {
	total_pegawai: number;
	total_pengajuan: number;
	per_jenis?: CutiKalenderSummaryJenis[];
}

export interface CutiKalenderEvent {
	event_key: string;
	id?: number;
	pegawai_id?: number;
	nama: string;
	nip?: string;
	jabatan?: string;
	satuan_kerja: string;
	jenis_cuti_id?: number;
	jenis_cuti_kode: string;
	jenis_cuti_nama: string;
	tanggal_mulai: string;
	tanggal_selesai: string;
	durasi_nilai?: number;
	satuan_durasi?: string;
	status?: string;
	is_milik_sendiri: boolean;
}

export interface CutiKalenderResponse {
	mulai: string;
	selesai: string;
	summary: CutiKalenderSummary;
	events: CutiKalenderEvent[];
}

export interface CutiKalenderFilter {
	mulai: string;
	selesai: string;
	bulan?: string;
	ringkasan_mulai?: string;
	ringkasan_selesai?: string;
	satuan_kerja_id?: number;
	jenis_cuti_id?: number;
	q?: string;
}

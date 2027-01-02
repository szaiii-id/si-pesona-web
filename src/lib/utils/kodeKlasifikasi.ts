/** Pemetaan default kode klasifikasi arsip per jenis cuti (Pergub Kalsel 057/2023). */
export function cutiKodeKlasifikasiDefault(jenis: { kode?: string; nama?: string } | null): string {
	if (!jenis) return '';
	const kode = (jenis.kode ?? '').trim().toUpperCase();
	switch (kode) {
		case 'SAKIT':
			return '800.1.11.2';
		case 'MELAHIRKAN':
		case 'BERSALIN':
			return '800.1.11.3';
		case 'TAHUNAN':
			return '800.1.11.4';
		case 'ALASAN_PENTING':
			return '800.1.11.5';
		case 'BESAR':
			return '800.1.11.6';
		case 'LUAR_TANGGUNGAN':
			return '800.1.11.7';
	}
	const nama = (jenis.nama ?? '').toLowerCase();
	if (nama.includes('sakit')) return '800.1.11.2';
	if (nama.includes('melahirkan') || nama.includes('bersalin')) return '800.1.11.3';
	if (nama.includes('tahunan')) return '800.1.11.4';
	if (nama.includes('alasan penting')) return '800.1.11.5';
	if (nama.includes('besar')) return '800.1.11.6';
	if (nama.includes('luar tanggungan')) return '800.1.11.7';
	return '';
}

export const DEFAULT_KODE_KLASIFIKASI_SPT = '800.1.11.1';
export const DEFAULT_KODE_KLASIFIKASI_SPPD = '000.1.2.3';
export const DEFAULT_KODE_KLASIFIKASI_SPPD_LUAR_NEGERI = '000.1.3.3';

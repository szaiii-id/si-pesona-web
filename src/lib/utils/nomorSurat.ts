export interface KomponenNomorSuratCuti {
	kode_klasifikasi_surat: string;
	nomor_surat_keluar: string;
	nama_instansi: string;
	tahun_surat: string | number;
}

/** Susun nomor surat cuti dari komponen terpisah agar sama dengan format backend. */
export function formatNomorSuratCuti(parts: KomponenNomorSuratCuti): string {
	const nomor = String(parts.nomor_surat_keluar ?? '').trim() || '...........';
	const kode = String(parts.kode_klasifikasi_surat ?? '').trim();
	const instansi = String(parts.nama_instansi ?? '')
		.trim()
		.toUpperCase();
	const tahun = String(parts.tahun_surat ?? '').trim();

	const result: string[] = [];
	if (kode) result.push(kode);
	result.push(nomor);
	if (instansi) result.push(instansi);
	if (tahun) result.push(tahun);
	return result.join('/');
}

/** Parse tahun surat (1900-2200); mengembalikan null bila tidak valid. */
export function parseTahunSurat(value: string | number): number | null {
	const raw = String(value ?? '').trim();
	if (!raw) return null;
	const n = Number(raw);
	return Number.isInteger(n) && n >= 1900 && n <= 2200 ? n : null;
}

/** Format nomor urut minimal 4 digit, tanpa memotong nilai 5 digit ke atas. */
export function formatNomorUrut(n: number | string | null | undefined): string {
	if (n === null || n === undefined || n === '') return '';
	const raw = String(n).trim();
	if (!/^\d+$/.test(raw)) return raw;
	return raw.padStart(4, '0');
}

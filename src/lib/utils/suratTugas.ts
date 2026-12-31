import { BULAN_NAMA, parseLocalDate } from './tanggal';

function formatTanggalIndo(value: string): string {
	const date = parseLocalDate(value);
	if (!date) return '';
	return `${date.getDate()} ${BULAN_NAMA[date.getMonth()]} ${date.getFullYear()}`;
}

/** Format rentang tanggal sesuai gaya surat resmi Indonesia. */
export function formatRentangTanggalIndo(mulai: string, selesai: string): string {
	const start = parseLocalDate(mulai);
	const end = parseLocalDate(selesai) ?? start;
	if (!start && !end) return '';
	if (!start) return formatTanggalIndo(selesai);
	if (!end) return formatTanggalIndo(mulai);
	if (start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()) {
		if (start.getDate() === end.getDate()) {
			return `${start.getDate()} ${BULAN_NAMA[start.getMonth()]} ${start.getFullYear()}`;
		}
		return `${start.getDate()} s.d. ${end.getDate()} ${BULAN_NAMA[end.getMonth()]} ${end.getFullYear()}`;
	}
	if (start.getFullYear() === end.getFullYear()) {
		return `${start.getDate()} ${BULAN_NAMA[start.getMonth()]} s.d. ${end.getDate()} ${BULAN_NAMA[end.getMonth()]} ${end.getFullYear()}`;
	}
	return `${formatTanggalIndo(mulai)} s.d. ${formatTanggalIndo(selesai)}`;
}

export interface UntukPreviewInput {
	untuk?: string;
	untuk_items?: string[];
	tempat_tujuan: string;
	tanggal_mulai: string;
	tanggal_selesai: string;
}

function bersihkanPoinUntuk(value: string): string {
	return value.trim().replace(/[.\s]+$/, '');
}

/** Susun daftar poin "Untuk" dengan fallback ke field legacy satu uraian. */
export function susunDaftarUntuk(input: UntukPreviewInput): string[] {
	const items = (input.untuk_items ?? [])
		.map((item) => bersihkanPoinUntuk(item))
		.filter((item) => item !== '');
	if (items.length === 0) {
		items.push(bersihkanPoinUntuk(input.untuk ?? '') || 'Melaksanakan tugas');
	}
	const lowerAll = items.join(' ').toLowerCase();
	let suffix = '';
	const range = formatRentangTanggalIndo(input.tanggal_mulai, input.tanggal_selesai);
	if (range && !lowerAll.includes(range.toLowerCase())) {
		suffix += ` pada Tanggal ${range}`;
	}
	const tempat = input.tempat_tujuan.trim().replace(/[.\s]+$/, '');
	if (tempat && !lowerAll.includes(tempat.toLowerCase())) {
		suffix += ` di ${tempat}`;
	}
	items[items.length - 1] += suffix;
	return items.map((item) => (item.endsWith('.') ? item : `${item}.`));
}

/** Susun pratinjau paragraf "Untuk" (satu uraian) tanpa menggandakan tempat/tanggal. */
export function susunParagrafUntuk(input: UntukPreviewInput): string {
	const items = susunDaftarUntuk(input);
	return items.length === 1 ? items[0] : items.join(' ');
}

export interface InstansiNomorSPT {
	kode_klasifikasi_spt: string;
	kode_instansi_surat: string;
}

/** Format nomor SPT: {kode_klasifikasi_spt}/{nomor_urut}/{KODE_INSTANSI}/{tahun}. */
export function formatNomorSuratTugas(
	instansi: InstansiNomorSPT | null | undefined,
	nomorUrut: number | null | undefined,
	tanggalSurat: string,
	tahunInput?: number | null
): string {
	if (
		nomorUrut === null ||
		nomorUrut === undefined ||
		!Number.isFinite(nomorUrut) ||
		nomorUrut < 1
	) {
		return '';
	}
	const date = parseLocalDate(tanggalSurat);
	let tahun = date ? date.getFullYear() : Number(tanggalSurat.slice(0, 4));
	if (tahunInput !== null && tahunInput !== undefined && Number.isInteger(tahunInput)) {
		tahun = tahunInput;
	}
	const parts: string[] = [];
	if (instansi?.kode_klasifikasi_spt?.trim()) parts.push(instansi.kode_klasifikasi_spt.trim());
	parts.push(String(Math.trunc(nomorUrut)));
	if (instansi?.kode_instansi_surat?.trim()) {
		parts.push(instansi.kode_instansi_surat.trim().toUpperCase());
	}
	if (Number.isFinite(tahun)) parts.push(String(tahun));
	return parts.join('/');
}

/** Normalkan NIP 18 digit menjadi format 8-6-1-3; nilai lain dikembalikan apa adanya. */
export function formatNIPIndo(value: string | null | undefined): string {
	const raw = value?.trim() ?? '';
	const digits = raw.replace(/\D/g, '');
	if (digits.length === 18) {
		return `${digits.slice(0, 8)} ${digits.slice(8, 14)} ${digits.slice(14, 15)} ${digits.slice(15)}`;
	}
	return raw;
}

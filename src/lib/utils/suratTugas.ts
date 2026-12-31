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
	untuk: string;
	tempat_tujuan: string;
	tanggal_mulai: string;
	tanggal_selesai: string;
}

/** Susun pratinjau paragraf "Untuk" tanpa menggandakan tempat/tanggal. */
export function susunParagrafUntuk(input: UntukPreviewInput): string {
	const base = input.untuk.trim().replace(/[.\s]+$/, '');
	const baseText = base || 'Melaksanakan tugas';
	const lower = baseText.toLowerCase();
	let suffix = '';
	const range = formatRentangTanggalIndo(input.tanggal_mulai, input.tanggal_selesai);
	if (range && !lower.includes(range.toLowerCase())) {
		suffix += ` pada Tanggal ${range}`;
	}
	const tempat = input.tempat_tujuan.trim().replace(/[.\s]+$/, '');
	if (tempat && !lower.includes(tempat.toLowerCase())) {
		suffix += ` di ${tempat}`;
	}
	return `${baseText}${suffix}.`;
}

export interface InstansiNomorSPT {
	kode_klasifikasi_spt: string;
	kode_instansi_surat: string;
}

/** Format nomor SPT: {kode_klasifikasi_spt}/{nomor_urut}/{kode_instansi}/{tahun}. */
export function formatNomorSuratTugas(
	instansi: InstansiNomorSPT | null | undefined,
	nomorUrut: number | null | undefined,
	tanggalSurat: string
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
	const tahun = date ? date.getFullYear() : Number(tanggalSurat.slice(0, 4));
	const parts: string[] = [];
	if (instansi?.kode_klasifikasi_spt?.trim()) parts.push(instansi.kode_klasifikasi_spt.trim());
	parts.push(String(Math.trunc(nomorUrut)));
	if (instansi?.kode_instansi_surat?.trim()) parts.push(instansi.kode_instansi_surat.trim());
	if (Number.isFinite(tahun)) parts.push(String(tahun));
	return parts.join('/');
}

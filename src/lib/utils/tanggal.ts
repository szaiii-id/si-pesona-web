export const HARI_SINGKAT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;
export const HARI_PANJANG = [
	'Senin',
	'Selasa',
	'Rabu',
	'Kamis',
	'Jumat',
	'Sabtu',
	'Minggu'
] as const;
export const BULAN_NAMA = [
	'Januari',
	'Februari',
	'Maret',
	'April',
	'Mei',
	'Juni',
	'Juli',
	'Agustus',
	'September',
	'Oktober',
	'November',
	'Desember'
] as const;
export const BULAN_SINGKAT = [
	'Jan',
	'Feb',
	'Mar',
	'Apr',
	'Mei',
	'Jun',
	'Jul',
	'Agu',
	'Sep',
	'Okt',
	'Nov',
	'Des'
] as const;

export function pad2(value: number): string {
	return String(value).padStart(2, '0');
}

/** Format tanggal YYYY-MM-DD memakai komponen tanggal lokal browser (bukan UTC). */
export function formatLocalDate(date: Date): string {
	return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function tanggalHariIni(now: Date = new Date()): string {
	return formatLocalDate(now);
}

/** Parse YYYY-MM-DD sebagai tanggal lokal, mengembalikan null bila tidak valid. */
export function parseLocalDate(value: string | null | undefined): Date | null {
	if (!value) return null;
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
	if (!match) return null;
	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	const date = new Date(year, month - 1, day);
	if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
		return null;
	}
	return date;
}

/** Tambah bulan dengan pengamanan akhir bulan (31 Jan + 1 bulan -> 28/29 Feb). */
export function addMonthsClamped(value: string, months: number): string {
	const date = parseLocalDate(value);
	if (!date) return value;
	const targetMonthIndex = date.getMonth() + months;
	const targetYear = date.getFullYear();
	const lastDayOfTargetMonth = new Date(targetYear, targetMonthIndex + 1, 0).getDate();
	const day = Math.min(date.getDate(), lastDayOfTargetMonth);
	return formatLocalDate(new Date(targetYear, targetMonthIndex, day));
}

/** Geser tanggal YYYY-MM-DD sebanyak offset hari memakai kalender lokal. */
export function addDaysLocal(value: string, days: number): string {
	const date = parseLocalDate(value);
	if (!date) return value;
	return formatLocalDate(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days));
}

export function formatTanggalPendek(value: string): string {
	const date = parseLocalDate(value);
	if (!date) return value;
	return `${date.getDate()} ${BULAN_SINGKAT[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatTanggalPanjang(value: string): string {
	const date = parseLocalDate(value);
	if (!date) return value;
	const weekdayIndex = (date.getDay() + 6) % 7;
	return `${HARI_PANJANG[weekdayIndex]}, ${date.getDate()} ${BULAN_NAMA[date.getMonth()]} ${date.getFullYear()}`;
}

export interface CalendarGridCell {
	iso: string;
	day: number;
	year: number;
	monthIndex: number;
	weekdayIndex: number;
	inMonth: boolean;
	isToday: boolean;
}

/** Grid 6 minggu (42 hari), dimulai dari hari Senin. */
export function buildMonthGrid(year: number, monthIndex: number): CalendarGridCell[] {
	const firstDay = new Date(year, monthIndex, 1);
	const offsetFromMonday = (firstDay.getDay() + 6) % 7;
	const todayIso = tanggalHariIni();
	const cells: CalendarGridCell[] = [];
	for (let index = 0; index < 42; index++) {
		const date = new Date(year, monthIndex, 1 - offsetFromMonday + index);
		const iso = formatLocalDate(date);
		cells.push({
			iso,
			day: date.getDate(),
			year: date.getFullYear(),
			monthIndex: date.getMonth(),
			weekdayIndex: (date.getDay() + 6) % 7,
			inMonth: date.getFullYear() === year && date.getMonth() === monthIndex,
			isToday: iso === todayIso
		});
	}
	return cells;
}

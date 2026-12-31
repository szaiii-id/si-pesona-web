import { hariLiburService } from '$lib/services/hariLiburService';
import type { HariLibur } from '$lib/types/hari_libur';

/**
 * Cache hari libur per tahun yang reaktif dan dedupe request in-flight.
 * Dipakai oleh DateRangeCalendar dan halaman Kalender Cuti.
 */
export function createHolidayCache() {
	let holidaysByYear = $state<Record<number, HariLibur[]>>({});
	const inFlight: Record<number, Promise<void>> = {};
	let generation = 0;

	function invalidate() {
		generation += 1;
		holidaysByYear = {};
		for (const key of Object.keys(inFlight)) delete inFlight[Number(key)];
	}

	function load(years: number[]) {
		const currentGeneration = generation;
		for (const year of years) {
			if (year in holidaysByYear || year in inFlight) continue;
			const request = hariLiburService
				.list({ tahun: year, is_aktif: true })
				.then((list) => {
					if (currentGeneration !== generation) return;
					holidaysByYear = { ...holidaysByYear, [year]: Array.isArray(list) ? list : [] };
				})
				.catch(() => {
					if (currentGeneration !== generation) return;
					// Fetch gagal tidak boleh memblokir input tanggal.
					holidaysByYear = { ...holidaysByYear, [year]: [] };
				})
				.finally(() => {
					if (year in inFlight && inFlight[year] === request) delete inFlight[year];
				});
			inFlight[year] = request;
		}
	}

	return {
		get byYear() {
			return holidaysByYear;
		},
		load,
		invalidate
	};
}

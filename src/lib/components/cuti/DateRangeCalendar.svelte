<script lang="ts">
	import { hariLiburService } from '$lib/services/hariLiburService';
	import type { HariLibur } from '$lib/types/hari_libur';
	import type { SatuanDurasi } from '$lib/types/cuti_form';
	import {
		BULAN_NAMA,
		HARI_SINGKAT,
		addMonthsClamped,
		buildMonthGrid,
		formatLocalDate,
		formatTanggalPanjang,
		formatTanggalPendek,
		parseLocalDate,
		tanggalHariIni
	} from '$lib/utils/tanggal';

	interface Props {
		start?: string;
		end?: string;
		mode?: 'add' | 'edit';
		satuanDurasi?: SatuanDurasi | '';
		refreshKey?: number;
		startError?: string | null;
		endError?: string | null;
		onChange?: (start: string, end: string) => void;
	}

	let {
		start = $bindable(''),
		end = $bindable(''),
		mode = 'add',
		satuanDurasi = '',
		refreshKey = 0,
		startError = null,
		endError = null,
		onChange
	}: Props = $props();

	const BULAN_OPTIONS = BULAN_NAMA.map((nama, index) => ({ value: index, label: nama }));
	const HARI_OPTIONS = HARI_SINGKAT.map((nama, index) => ({
		value: index,
		label: nama,
		isWeekend: index >= 5
	}));

	let initialDate = parseLocalDate(start) ?? parseLocalDate(tanggalHariIni()) ?? new Date();
	let activeYear = $state(initialDate.getFullYear());
	let activeMonthIndex = $state(initialDate.getMonth());
	let selectingEnd = $state(Boolean(parseLocalDate(start) && !parseLocalDate(end)));
	let hoverDate = $state<string | null>(null);

	// Cache hari libur per tahun, hanya di state komponen ini.
	let holidaysByYear = $state<Record<number, HariLibur[]>>({});
	const inFlight: Record<number, Promise<void>> = {};
	let lastRefreshKey = -1;
	let cacheGeneration = 0;

	let defaultInitialized = false;
	$effect(() => {
		if (defaultInitialized) return;
		defaultInitialized = true;
		if (mode !== 'add') return;
		const today = tanggalHariIni();
		if (!parseLocalDate(start) && !parseLocalDate(end)) {
			start = today;
			end = today;
			selectingEnd = false;
		} else if (!parseLocalDate(start) && parseLocalDate(end)) {
			start = end;
			selectingEnd = false;
		} else if (parseLocalDate(start) && !parseLocalDate(end)) {
			end = start;
			selectingEnd = false;
		}
	});

	let gridCells = $derived(buildMonthGrid(activeYear, activeMonthIndex));
	let visibleYears = $derived(
		Array.from(new Set(gridCells.map((cell) => cell.year))).sort((a, b) => a - b)
	);

	$effect(() => {
		const years = visibleYears;
		const version = refreshKey;
		if (version !== lastRefreshKey) {
			lastRefreshKey = version;
			cacheGeneration += 1;
			holidaysByYear = {};
			for (const key of Object.keys(inFlight)) delete inFlight[Number(key)];
		}
		const generation = cacheGeneration;

		for (const year of years) {
			if (year in holidaysByYear || year in inFlight) continue;
			let request: Promise<void>;
			request = hariLiburService
				.list({ tahun: year, is_aktif: true })
				.then((list) => {
					if (generation !== cacheGeneration) return;
					holidaysByYear = { ...holidaysByYear, [year]: Array.isArray(list) ? list : [] };
				})
				.catch(() => {
					if (generation !== cacheGeneration) return;
					// Fetch gagal tidak boleh memblokir input tanggal.
					holidaysByYear = { ...holidaysByYear, [year]: [] };
				})
				.finally(() => {
					if (year in inFlight && inFlight[year] === request) delete inFlight[year];
				});
			inFlight[year] = request;
		}
	});

	let holidayByDate = $derived.by(() => {
		const map: Record<string, HariLibur> = {};
		for (const list of Object.values(holidaysByYear)) {
			for (const holiday of list) {
				if (holiday.is_aktif === false) continue;
				map[holiday.tanggal] = holiday;
			}
		}
		return map;
	});

	let activeMonthPrefix = $derived(
		`${activeYear}-${String(activeMonthIndex + 1).padStart(2, '0')}`
	);
	let monthHolidays = $derived(
		Object.values(holidayByDate)
			.filter((holiday) => holiday.tanggal.startsWith(activeMonthPrefix))
			.sort((a, b) => a.tanggal.localeCompare(b.tanggal))
	);

	let yearOptions = $derived.by(() => {
		const currentYear = new Date().getFullYear();
		const from = Math.min(currentYear, activeYear) - 10;
		const to = Math.max(currentYear, activeYear) + 10;
		const years: number[] = [];
		for (let year = from; year <= to; year++) years.push(year);
		return years;
	});

	let rangeSummary = $derived.by(() => {
		const startDate = parseLocalDate(start);
		if (!startDate) return 'Pilih tanggal mulai';
		const endDate = parseLocalDate(end) ?? startDate;
		const startIso = formatLocalDate(startDate);
		const endIso = formatLocalDate(endDate);
		if (startIso === endIso) return formatTanggalPendek(startIso);
		return `${formatTanggalPendek(startIso)} – ${formatTanggalPendek(endIso)}`;
	});

	let previewEnd = $derived.by(() => {
		if (!selectingEnd || !hoverDate || !parseLocalDate(start)) return null;
		return hoverDate >= start ? hoverDate : null;
	});

	let shortcuts = $derived.by(() => {
		if (satuanDurasi === 'bulan') {
			return [
				{ label: '+1 Bulan', months: 1 },
				{ label: '+3 Bulan', months: 3 },
				{ label: '+6 Bulan', months: 6 }
			];
		}
		if (satuanDurasi === 'tahun') {
			return [{ label: '+1 Tahun', months: 12 }];
		}
		return [];
	});

	type SelectionState = 'single' | 'start' | 'end' | 'middle' | 'hover-end' | 'hover-middle' | null;

	function getSelectionState(iso: string): SelectionState {
		const hover = previewEnd;
		if (hover && start) {
			if (iso === start) return hover === start ? 'single' : 'start';
			if (iso === hover) return 'hover-end';
			if (iso > start && iso < hover) return 'hover-middle';
		}
		if (!start || !end) return null;
		if (start === end) return iso === start ? 'single' : null;
		if (iso === start) return 'start';
		if (iso === end) return 'end';
		if (iso > start && iso < end) return 'middle';
		return null;
	}

	function isSelected(iso: string): boolean {
		if (!start || !end) return false;
		if (start === end) return iso === start;
		return iso >= start && iso <= end;
	}

	function dayButtonClass(
		cell: (typeof gridCells)[number],
		holiday: HariLibur | undefined
	): string {
		const base =
			'relative flex h-10 w-full items-center justify-center rounded-lg text-sm transition-colors focus:z-10 focus:ring-2 focus:ring-blue-500 focus:outline-none ';
		const isWeekend = cell.weekdayIndex >= 5;
		const solidSelectedText = isWeekend ? 'text-red-200' : 'text-white';
		const middleSelectedText = isWeekend ? 'text-red-600' : 'text-blue-800';
		const hoverEndText = isWeekend ? 'text-red-700' : 'text-blue-900';
		const state = getSelectionState(cell.iso);
		if (state === 'single') {
			return base + 'bg-blue-600 font-semibold shadow-sm ' + solidSelectedText;
		}
		if (state === 'start') {
			return (
				base +
				'rounded-l-lg rounded-r-none bg-blue-600 font-semibold shadow-sm ' +
				solidSelectedText
			);
		}
		if (state === 'end') {
			return (
				base +
				'rounded-l-none rounded-r-lg bg-blue-600 font-semibold shadow-sm ' +
				solidSelectedText
			);
		}
		if (state === 'middle') {
			return base + 'rounded-none bg-blue-100 font-medium ' + middleSelectedText;
		}
		if (state === 'hover-end') {
			return base + 'rounded-l-none rounded-r-lg bg-blue-200 font-medium ' + hoverEndText;
		}
		if (state === 'hover-middle') {
			return base + 'rounded-none bg-blue-50 font-medium ' + middleSelectedText;
		}

		const todayRing = cell.isToday ? ' ring-1 ring-blue-400 ring-inset' : '';
		if (holiday) {
			if (holiday.jenis === 'cuti_bersama') {
				return base + 'bg-amber-50 font-semibold text-amber-700 hover:bg-amber-100' + todayRing;
			}
			return base + 'bg-red-50 font-semibold text-red-600 hover:bg-red-100' + todayRing;
		}
		if (isWeekend) {
			return base + 'font-normal text-red-400 hover:bg-red-50/40' + todayRing;
		}
		if (!cell.inMonth) {
			return base + 'font-normal text-gray-300 hover:bg-gray-50' + todayRing;
		}
		return base + 'font-normal text-gray-700 hover:bg-gray-100' + todayRing;
	}

	function dayAriaLabel(cell: (typeof gridCells)[number], holiday: HariLibur | undefined): string {
		if (!holiday) return formatTanggalPanjang(cell.iso);
		const jenis = holiday.jenis === 'cuti_bersama' ? 'Cuti Bersama' : 'Hari Libur Nasional';
		return `${formatTanggalPanjang(cell.iso)}, ${jenis}: ${holiday.nama}`;
	}

	function dayTitle(holiday: HariLibur | undefined): string | undefined {
		if (!holiday) return undefined;
		const jenis = holiday.jenis === 'cuti_bersama' ? 'Cuti Bersama' : 'Hari Libur Nasional';
		return `${holiday.nama} (${jenis})`;
	}

	function emitChange() {
		onChange?.(start, end);
	}

	function handleDayClick(iso: string) {
		if (!selectingEnd) {
			start = iso;
			end = iso;
			selectingEnd = true;
		} else if (!start) {
			start = iso;
			end = iso;
			selectingEnd = true;
		} else if (iso >= start) {
			end = iso;
			selectingEnd = false;
		} else {
			start = iso;
			end = iso;
			selectingEnd = true;
		}
		hoverDate = null;
		emitChange();
	}

	function handleDayHover(iso: string) {
		if (selectingEnd) hoverDate = iso;
	}

	function clearHover(iso: string) {
		if (hoverDate === iso) hoverDate = null;
	}

	function previousMonth() {
		if (activeMonthIndex === 0) {
			activeMonthIndex = 11;
			activeYear -= 1;
		} else {
			activeMonthIndex -= 1;
		}
	}

	function nextMonth() {
		if (activeMonthIndex === 11) {
			activeMonthIndex = 0;
			activeYear += 1;
		} else {
			activeMonthIndex += 1;
		}
	}

	function goToToday() {
		const today = parseLocalDate(tanggalHariIni()) ?? new Date();
		activeYear = today.getFullYear();
		activeMonthIndex = today.getMonth();
	}

	function applyShortcut(months: number) {
		const baseIso = parseLocalDate(start) ? start : tanggalHariIni();
		const resultIso = addMonthsClamped(baseIso, months);
		start = baseIso;
		end = resultIso;
		selectingEnd = false;
		hoverDate = null;
		const resultDate = parseLocalDate(resultIso);
		if (resultDate) {
			activeYear = resultDate.getFullYear();
			activeMonthIndex = resultDate.getMonth();
		}
		emitChange();
	}
</script>

<div class="space-y-3" data-testid="date-range-calendar">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex flex-wrap items-center gap-1.5">
			<button
				type="button"
				onclick={previousMonth}
				aria-label="Bulan sebelumnya"
				class="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900"
			>
				‹
			</button>
			<select
				aria-label="Pilih bulan"
				bind:value={activeMonthIndex}
				class="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm text-gray-700 focus:ring-2 focus:ring-blue-500 focus:outline-none"
			>
				{#each BULAN_OPTIONS as option (option.value)}
					<option value={option.value}>{option.label}</option>
				{/each}
			</select>
			<select
				aria-label="Pilih tahun"
				bind:value={activeYear}
				class="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm text-gray-700 focus:ring-2 focus:ring-blue-500 focus:outline-none"
			>
				{#each yearOptions as year (year)}
					<option value={year}>{year}</option>
				{/each}
			</select>
			<button
				type="button"
				onclick={nextMonth}
				aria-label="Bulan berikutnya"
				class="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900"
			>
				›
			</button>
		</div>
		<button
			type="button"
			onclick={goToToday}
			class="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100"
		>
			Hari Ini
		</button>
	</div>

	<div
		class="flex flex-col gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-3 sm:flex-row sm:items-center sm:justify-between"
	>
		<div>
			<p class="text-[11px] font-semibold tracking-wider text-blue-500 uppercase">
				Rentang Tanggal Cuti
			</p>
			<p class="mt-0.5 text-sm font-semibold text-gray-800" data-testid="range-summary">
				{rangeSummary}
			</p>
			<p class="text-[11px] text-blue-700/80">
				{selectingEnd ? 'Pilih tanggal selesai.' : 'Klik tanggal untuk memilih rentang.'}
			</p>
		</div>
		{#if shortcuts.length > 0}
			<div class="flex flex-wrap items-center gap-1.5">
				<span class="text-[11px] text-gray-500">Atur selesai:</span>
				{#each shortcuts as shortcut (shortcut.label)}
					<button
						type="button"
						onclick={() => applyShortcut(shortcut.months)}
						class="rounded-md border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-50"
					>
						{shortcut.label}
					</button>
				{/each}
			</div>
		{/if}
	</div>

	{#if startError}
		<p id="tanggal_mulai_error" class="text-xs text-red-600" role="alert">{startError}</p>
	{/if}
	{#if endError}
		<p id="tanggal_selesai_error" class="text-xs text-red-600" role="alert">{endError}</p>
	{/if}

	<div class="rounded-xl border border-gray-100 bg-white p-2 sm:p-3">
		<div class="grid grid-cols-7">
			{#each HARI_OPTIONS as hari (hari.label)}
				<div
					class="py-1 text-center text-[11px] font-semibold uppercase {hari.isWeekend
						? 'text-red-400'
						: 'text-gray-400'}"
				>
					{hari.label}
				</div>
			{/each}
		</div>
		<div
			class="mt-1 grid grid-cols-7 gap-y-1"
			role="grid"
			aria-label={`Kalender ${BULAN_NAMA[activeMonthIndex]} ${activeYear}`}
		>
			{#each gridCells as cell (cell.iso)}
				{@const holiday = holidayByDate[cell.iso]}
				{@const state = getSelectionState(cell.iso)}
				{@const solidSelection = state === 'single' || state === 'start' || state === 'end'}
				<button
					type="button"
					data-date={cell.iso}
					data-holiday={holiday?.jenis ?? ''}
					aria-label={dayAriaLabel(cell, holiday)}
					aria-pressed={isSelected(cell.iso)}
					title={dayTitle(holiday)}
					onclick={() => handleDayClick(cell.iso)}
					onmouseenter={() => handleDayHover(cell.iso)}
					onmouseleave={() => clearHover(cell.iso)}
					class={dayButtonClass(cell, holiday)}
				>
					<span class="relative z-10">{cell.day}</span>
					{#if holiday}
						<span
							data-indicator={holiday.jenis}
							class="pointer-events-none absolute bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 {holiday.jenis ===
							'cuti_bersama'
								? 'rotate-45 rounded-[1px] bg-amber-500'
								: 'rounded-full bg-red-500'} {solidSelection ? 'ring-1 ring-white' : ''}"
						></span>
					{/if}
				</button>
			{/each}
		</div>
	</div>

	<div class="rounded-xl border border-gray-100 bg-gray-50/70 p-3">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<p class="text-[11px] font-semibold tracking-wider text-gray-500 uppercase">
				Hari Libur {BULAN_NAMA[activeMonthIndex]}
				{activeYear}
			</p>
			<div class="flex flex-wrap items-center gap-3 text-[10px] text-gray-500">
				<span class="inline-flex items-center gap-1">
					<span class="h-1.5 w-1.5 rounded-full bg-red-500"></span>
					Nasional
				</span>
				<span class="inline-flex items-center gap-1">
					<span class="h-1.5 w-1.5 rotate-45 rounded-[1px] bg-amber-500"></span>
					Cuti Bersama
				</span>
				<span class="inline-flex items-center gap-1">
					<span class="h-1.5 w-1.5 rounded-full border border-red-300"></span>
					Akhir Pekan
				</span>
			</div>
		</div>
		{#if monthHolidays.length > 0}
			<ul class="mt-2 space-y-1.5" data-testid="month-holidays">
				{#each monthHolidays as holiday (holiday.tanggal)}
					<li class="flex flex-wrap items-center gap-2 text-xs text-gray-700">
						<span
							class="inline-block h-2 w-2 shrink-0 {holiday.jenis === 'cuti_bersama'
								? 'rotate-45 rounded-[1px] bg-amber-500'
								: 'rounded-full bg-red-500'}"
						></span>
						<span class="font-medium">{formatTanggalPendek(holiday.tanggal)}</span>
						<span>{holiday.nama}</span>
						<span
							class="rounded-full px-1.5 py-0.5 text-[10px] font-medium {holiday.jenis ===
							'cuti_bersama'
								? 'bg-amber-100 text-amber-700'
								: 'bg-red-100 text-red-700'}"
						>
							{holiday.jenis === 'cuti_bersama' ? 'Cuti Bersama' : 'Nasional'}
						</span>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="mt-2 text-xs text-gray-400" data-testid="month-holidays-empty">
				Tidak ada hari libur pada bulan ini.
			</p>
		{/if}
	</div>
</div>

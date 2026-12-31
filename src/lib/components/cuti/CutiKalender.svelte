<script lang="ts">
	import { user } from '$lib/stores/authStore';
	import { cutiKalenderService } from '$lib/services/cutiKalenderService';
	import { createHolidayCache } from '$lib/utils/holidayCache.svelte';
	import {
		BULAN_NAMA,
		HARI_SINGKAT,
		buildMonthGrid,
		formatLocalDate,
		formatTanggalPanjang,
		formatTanggalPendek,
		parseLocalDate,
		tanggalHariIni
	} from '$lib/utils/tanggal';
	import type { Satker } from '$lib/types/satker';
	import type { JenisCuti } from '$lib/types/jenis_cuti';
	import type { HariLibur } from '$lib/types/hari_libur';
	import type { CutiKalenderEvent, CutiKalenderResponse } from '$lib/types/cuti_kalender';

	interface Props {
		satuanKerjaList?: Satker[];
		jenisCutiList?: JenisCuti[];
	}

	let { satuanKerjaList = [], jenisCutiList = [] }: Props = $props();

	const isOperator = $derived($user?.role === 'admin' || $user?.role === 'operator');
	const todayIso = tanggalHariIni();
	const initialDate = parseLocalDate(todayIso) ?? new Date();
	let activeYear = $state(initialDate.getFullYear());
	let activeMonthIndex = $state(initialDate.getMonth());
	let selectedDate = $state(todayIso);
	let viewMode = $state<'bulan' | 'agenda'>(
		typeof window !== 'undefined' && window.innerWidth < 768 ? 'agenda' : 'bulan'
	);

	let filterSatuanKerja = $state<number | ''>('');
	let filterJenisCuti = $state<number | ''>('');
	let searchInput = $state('');
	let searchQuery = $state('');
	let data = $state.raw<CutiKalenderResponse | null>(null);
	let loading = $state(false);
	let errorMessage = $state<string | null>(null);
	let requestSeq = 0;

	const holidayCache = createHolidayCache();

	let gridCells = $derived(buildMonthGrid(activeYear, activeMonthIndex));
	let visibleYears = $derived(
		Array.from(new Set(gridCells.map((cell) => cell.year))).sort((a, b) => a - b)
	);
	let gridStart = $derived(gridCells[0]?.iso ?? todayIso);
	let gridEnd = $derived(gridCells[gridCells.length - 1]?.iso ?? todayIso);
	let activeMonthKey = $derived(
		formatLocalDate(new Date(activeYear, activeMonthIndex, 1)).slice(0, 7)
	);

	let events = $derived(data?.events ?? []);
	let summary = $derived(data?.summary ?? null);

	let holidayByDate = $derived.by(() => {
		const map: Record<string, HariLibur> = {};
		for (const list of Object.values(holidayCache.byYear)) {
			for (const holiday of list) {
				if (holiday.is_aktif === false) continue;
				map[holiday.tanggal] = holiday;
			}
		}
		return map;
	});

	let monthHolidays = $derived(
		Object.values(holidayByDate)
			.filter((holiday) => holiday.tanggal.startsWith(activeMonthKey))
			.sort((a, b) => a.tanggal.localeCompare(b.tanggal))
	);

	let eventsByDate = $derived.by(() => {
		const map: Record<string, CutiKalenderEvent[]> = {};
		for (const event of events) {
			const startDate = parseLocalDate(event.tanggal_mulai);
			const endDate = parseLocalDate(event.tanggal_selesai);
			if (!startDate || !endDate) continue;
			const totalDays = Math.round((endDate.getTime() - startDate.getTime()) / 86400000) + 1;
			for (let offset = 0; offset < totalDays; offset++) {
				const date = new Date(
					startDate.getFullYear(),
					startDate.getMonth(),
					startDate.getDate() + offset
				);
				const iso = formatLocalDate(date);
				(map[iso] ??= []).push(event);
			}
		}
		return map;
	});

	let agendaGroups = $derived.by(() => {
		const groups: Array<{ iso: string; events: CutiKalenderEvent[] }> = [];
		const lastDay = new Date(activeYear, activeMonthIndex + 1, 0).getDate();
		for (let day = 1; day <= lastDay; day++) {
			const iso = formatLocalDate(new Date(activeYear, activeMonthIndex, day));
			const dayEvents = eventsByDate[iso];
			if (dayEvents && dayEvents.length > 0) {
				groups.push({ iso, events: dayEvents });
			}
		}
		return groups;
	});

	let selectedDateEvents = $derived(eventsByDate[selectedDate] ?? []);

	$effect(() => {
		const value = searchInput.trim();
		const timer = setTimeout(() => {
			searchQuery = value;
		}, 300);
		return () => clearTimeout(timer);
	});

	$effect(() => {
		if (!isOperator) filterJenisCuti = '';
	});

	$effect(() => {
		holidayCache.load(visibleYears);
	});

	$effect(() => {
		const mulai = gridStart;
		const selesai = gridEnd;
		const bulan = activeMonthKey;
		const satuanKerjaID = filterSatuanKerja || undefined;
		const jenisCutiID = isOperator && filterJenisCuti ? Number(filterJenisCuti) : undefined;
		const q = searchQuery || undefined;
		const seq = ++requestSeq;
		loading = true;
		errorMessage = null;

		cutiKalenderService
			.getKalender({
				mulai,
				selesai,
				bulan,
				satuan_kerja_id: satuanKerjaID,
				jenis_cuti_id: jenisCutiID,
				q
			})
			.then((res) => {
				if (seq !== requestSeq) return;
				data = res;
			})
			.catch((err: unknown) => {
				if (seq !== requestSeq) return;
				data = null;
				errorMessage = err instanceof Error ? err.message : 'Gagal memuat kalender cuti.';
			})
			.finally(() => {
				if (seq === requestSeq) loading = false;
			});
	});

	type EventStyle = {
		chip: string;
		dot: string;
		badge: string;
		panel: string;
	};

	function eventStyle(kode: string): EventStyle {
		switch (kode) {
			case 'TAHUNAN':
				return {
					chip: 'border-blue-200 bg-blue-100 text-blue-800',
					dot: 'bg-blue-500',
					badge: 'bg-blue-100 text-blue-700',
					panel: 'border-blue-100 bg-blue-50/50'
				};
			case 'BESAR':
				return {
					chip: 'border-indigo-200 bg-indigo-100 text-indigo-800',
					dot: 'bg-indigo-500',
					badge: 'bg-indigo-100 text-indigo-700',
					panel: 'border-indigo-100 bg-indigo-50/50'
				};
			case 'SAKIT':
				return {
					chip: 'border-rose-200 bg-rose-100 text-rose-800',
					dot: 'bg-rose-500',
					badge: 'bg-rose-100 text-rose-700',
					panel: 'border-rose-100 bg-rose-50/50'
				};
			case 'MELAHIRKAN':
				return {
					chip: 'border-fuchsia-200 bg-fuchsia-100 text-fuchsia-800',
					dot: 'bg-fuchsia-500',
					badge: 'bg-fuchsia-100 text-fuchsia-700',
					panel: 'border-fuchsia-100 bg-fuchsia-50/50'
				};
			case 'ALASAN_PENTING':
				return {
					chip: 'border-amber-200 bg-amber-100 text-amber-800',
					dot: 'bg-amber-500',
					badge: 'bg-amber-100 text-amber-700',
					panel: 'border-amber-100 bg-amber-50/50'
				};
			case 'LUAR_TANGGUNGAN':
				return {
					chip: 'border-teal-200 bg-teal-100 text-teal-800',
					dot: 'bg-teal-500',
					badge: 'bg-teal-100 text-teal-700',
					panel: 'border-teal-100 bg-teal-50/50'
				};
			default:
				return {
					chip: 'border-slate-200 bg-slate-100 text-slate-700',
					dot: 'bg-slate-400',
					badge: 'bg-slate-100 text-slate-700',
					panel: 'border-slate-200 bg-slate-50/70'
				};
		}
	}

	function dayCellClass(cell: (typeof gridCells)[number], holiday: HariLibur | undefined): string {
		const base =
			'relative min-h-[96px] w-full border-r border-b border-gray-100 p-1 text-left align-top transition-colors focus:z-10 focus:outline-none focus:ring-2 focus:ring-blue-500 ';
		if (selectedDate === cell.iso) {
			return base + 'bg-blue-50 ring-2 ring-blue-500 ring-inset';
		}
		if (holiday) {
			return base + (holiday.jenis === 'cuti_bersama' ? 'bg-amber-50/70' : 'bg-red-50/70');
		}
		if (!cell.inMonth) return base + 'bg-gray-50/60 hover:bg-gray-100/70';
		return base + 'bg-white hover:bg-gray-50';
	}

	function setActiveMonth(year: number, monthIndex: number) {
		activeYear = year;
		activeMonthIndex = monthIndex;
		selectedDate = formatLocalDate(new Date(year, monthIndex, 1));
	}

	function previousMonth() {
		if (activeMonthIndex === 0) setActiveMonth(activeYear - 1, 11);
		else setActiveMonth(activeYear, activeMonthIndex - 1);
	}

	function nextMonth() {
		if (activeMonthIndex === 11) setActiveMonth(activeYear + 1, 0);
		else setActiveMonth(activeYear, activeMonthIndex + 1);
	}

	function goToToday() {
		const today = parseLocalDate(todayIso) ?? new Date();
		setActiveMonth(today.getFullYear(), today.getMonth());
		selectedDate = todayIso;
	}

	function formatDurasi(event: CutiKalenderEvent): string {
		if (event.durasi_nilai === undefined || !event.satuan_durasi) return '';
		return `${event.durasi_nilai} ${event.satuan_durasi.replaceAll('_', ' ')}`;
	}
</script>

{#snippet eventCard(event: CutiKalenderEvent)}
	{@const style = eventStyle(event.jenis_cuti_kode)}
	<article
		class="rounded-xl border p-3 {style.panel}"
		data-event-key={event.event_key}
		data-jenis-kode={event.jenis_cuti_kode}
	>
		<div class="flex items-start justify-between gap-2">
			<div class="min-w-0">
				<p class="truncate text-sm font-semibold text-gray-800">{event.nama}</p>
				<p class="truncate text-xs text-gray-500">{event.satuan_kerja}</p>
				{#if event.jabatan}
					<p class="truncate text-xs text-gray-500">{event.jabatan}</p>
				{/if}
				{#if event.nip}
					<p class="font-mono text-[11px] text-gray-500">{event.nip}</p>
				{/if}
			</div>
			<span class="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium {style.badge}">
				{event.jenis_cuti_nama}
			</span>
		</div>
		<p class="mt-2 text-xs text-gray-600">
			{formatTanggalPendek(event.tanggal_mulai)} – {formatTanggalPendek(event.tanggal_selesai)}
		</p>
		{#if formatDurasi(event)}
			<p class="text-[11px] text-gray-500">Durasi: {formatDurasi(event)}</p>
		{/if}
		{#if event.id && (isOperator || event.is_milik_sendiri)}
			<a
				href={`/cuti/${event.id}`}
				class="mt-2 inline-block text-xs font-medium text-blue-700 hover:text-blue-900 hover:underline"
			>
				Lihat detail cuti
			</a>
		{/if}
	</article>
{/snippet}

<div class="mx-auto max-w-7xl p-4 md:p-6" data-testid="cuti-kalender">
	<div class="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
		<div>
			<h1 class="text-2xl font-bold text-gray-800">Kalender Cuti</h1>
			<p class="mt-1 text-sm text-gray-500">
				Lihat siapa saja yang sedang cuti dan atur jadwal cuti tim.
			</p>
		</div>
		<div
			class="inline-flex w-fit rounded-lg border border-gray-200 bg-white p-1 shadow-sm"
			role="group"
			aria-label="Mode tampilan kalender"
		>
			<button
				type="button"
				onclick={() => (viewMode = 'bulan')}
				aria-pressed={viewMode === 'bulan'}
				class="rounded-md px-3 py-1.5 text-xs font-medium transition-colors {viewMode === 'bulan'
					? 'bg-blue-600 text-white'
					: 'text-gray-600 hover:bg-gray-100'}"
			>
				Bulan
			</button>
			<button
				type="button"
				onclick={() => (viewMode = 'agenda')}
				aria-pressed={viewMode === 'agenda'}
				class="rounded-md px-3 py-1.5 text-xs font-medium transition-colors {viewMode === 'agenda'
					? 'bg-blue-600 text-white'
					: 'text-gray-600 hover:bg-gray-100'}"
			>
				Agenda
			</button>
		</div>
	</div>

	<div class="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
		<div class="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 shadow-sm">
			<p class="text-xs font-medium text-blue-600">Pegawai cuti bulan ini</p>
			<p class="mt-1 text-2xl font-bold text-blue-800" data-testid="summary-total-pegawai">
				{summary?.total_pegawai ?? 0}
			</p>
		</div>
		<div class="rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 shadow-sm">
			<p class="text-xs font-medium text-indigo-600">Total pengajuan cuti</p>
			<p class="mt-1 text-2xl font-bold text-indigo-800" data-testid="summary-total-pengajuan">
				{summary?.total_pengajuan ?? 0}
			</p>
		</div>
		<div class="rounded-xl border border-gray-100 bg-white px-4 py-3 shadow-sm">
			<p class="text-xs font-medium text-gray-500">Periode ringkasan</p>
			<p class="mt-1 text-sm font-semibold text-gray-800">
				{BULAN_NAMA[activeMonthIndex]}
				{activeYear}
			</p>
			{#if loading}
				<p class="mt-1 text-[11px] text-gray-400">Memuat data...</p>
			{:else}
				<p class="mt-1 text-[11px] text-gray-400">Hanya tanggal 1 s.d. akhir bulan aktif</p>
			{/if}
		</div>
	</div>

	{#if isOperator && summary?.per_jenis && summary.per_jenis.length > 0}
		<div class="mb-4 flex flex-wrap gap-2" data-testid="summary-per-jenis">
			{#each summary.per_jenis as item (item.jenis_cuti_id)}
				{@const style = eventStyle(item.kode)}
				<span
					class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs {style.chip}"
				>
					<span class="h-1.5 w-1.5 rounded-full {style.dot}"></span>
					{item.nama}: <strong>{item.jumlah}</strong>
				</span>
			{/each}
		</div>
	{/if}

	<div class="mb-4 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
		<div class="grid grid-cols-1 gap-3 md:grid-cols-4">
			<select
				bind:value={filterSatuanKerja}
				aria-label="Filter satuan kerja"
				class="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			>
				<option value="">Semua Satuan Kerja</option>
				{#each satuanKerjaList as satker (satker.id)}
					<option value={satker.id}>{satker.nama_satuan_kerja}</option>
				{/each}
			</select>

			{#if isOperator}
				<select
					bind:value={filterJenisCuti}
					aria-label="Filter jenis cuti"
					class="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				>
					<option value="">Semua Jenis Cuti</option>
					{#each jenisCutiList as jenis (jenis.id)}
						<option value={jenis.id}>{jenis.nama}</option>
					{/each}
				</select>
			{/if}

			<input
				type="search"
				bind:value={searchInput}
				placeholder={isOperator ? 'Cari nama atau NIP pegawai...' : 'Cari nama pegawai...'}
				aria-label={isOperator ? 'Cari nama atau NIP pegawai' : 'Cari nama pegawai'}
				class="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none {isOperator
					? ''
					: 'md:col-span-2'}"
			/>

			<button
				type="button"
				onclick={goToToday}
				class="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-100"
			>
				Hari Ini
			</button>
		</div>
	</div>

	{#if errorMessage}
		<div class="mb-4 rounded-lg border-l-4 border-red-500 bg-red-50 p-4 text-sm text-red-700">
			{errorMessage}
		</div>
	{/if}

	<div class="mb-4 flex flex-wrap items-center justify-between gap-2">
		<div class="flex flex-wrap items-center gap-1.5">
			<button
				type="button"
				onclick={previousMonth}
				aria-label="Bulan sebelumnya"
				class="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
			>
				‹
			</button>
			<select
				aria-label="Pilih bulan"
				value={activeMonthIndex}
				onchange={(e) => setActiveMonth(activeYear, Number(e.currentTarget.value))}
				class="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 focus:ring-2 focus:ring-blue-500 focus:outline-none"
			>
				{#each BULAN_NAMA as nama, index (nama)}
					<option value={index}>{nama}</option>
				{/each}
			</select>
			<select
				aria-label="Pilih tahun"
				value={activeYear}
				onchange={(e) => setActiveMonth(Number(e.currentTarget.value), activeMonthIndex)}
				class="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 focus:ring-2 focus:ring-blue-500 focus:outline-none"
			>
				{#each Array.from({ length: 21 }, (_, i) => activeYear - 10 + i) as year (year)}
					<option value={year}>{year}</option>
				{/each}
			</select>
			<button
				type="button"
				onclick={nextMonth}
				aria-label="Bulan berikutnya"
				class="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
			>
				›
			</button>
		</div>
		{#if loading}
			<span class="text-xs text-gray-400">Memperbarui data...</span>
		{/if}
	</div>

	{#if viewMode === 'agenda'}
		<div class="space-y-3" data-testid="agenda-view">
			{#if agendaGroups.length === 0}
				<div
					class="rounded-xl border border-gray-100 bg-white p-10 text-center text-sm text-gray-500 shadow-sm"
				>
					Tidak ada pegawai yang cuti pada bulan ini.
				</div>
			{:else}
				{#each agendaGroups as group (group.iso)}
					<section class="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
						<h2 class="text-sm font-semibold text-gray-800">
							{formatTanggalPanjang(group.iso)}
						</h2>
						<div class="mt-3 space-y-2">
							{#each group.events as event (event.event_key)}
								{@render eventCard(event)}
							{/each}
						</div>
					</section>
				{/each}
			{/if}
		</div>
	{:else}
		<div class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]" data-testid="month-view">
			<div class="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
				<div class="overflow-x-auto">
					<div class="min-w-[640px] lg:min-w-0">
						<div class="grid grid-cols-7 border-b border-gray-100 bg-gray-50/70">
							{#each HARI_SINGKAT as hari, index (hari)}
								<div
									class="px-2 py-2 text-center text-[11px] font-semibold uppercase {index >= 5
										? 'text-red-400'
										: 'text-gray-400'}"
								>
									{hari}
								</div>
							{/each}
						</div>
						<div class="grid grid-cols-7">
							{#each gridCells as cell (cell.iso)}
								{@const holiday = holidayByDate[cell.iso]}
								{@const dayEvents = eventsByDate[cell.iso] ?? []}
								{@const shownEvents = dayEvents.slice(0, 2)}
								<button
									type="button"
									data-date={cell.iso}
									data-holiday={holiday?.jenis ?? ''}
									title={holiday?.nama}
									onclick={() => (selectedDate = cell.iso)}
									aria-label={`Pilih tanggal ${formatTanggalPanjang(cell.iso)}${
										holiday ? `, libur: ${holiday.nama}` : ''
									}`}
									class={dayCellClass(cell, holiday)}
								>
									<span class="flex h-full min-h-[86px] flex-col gap-1">
										<span class="flex items-center justify-between">
											<span
												class="inline-flex h-6 min-w-6 items-center justify-center rounded-full text-xs font-semibold {cell.isToday
													? 'bg-blue-600 px-1.5 text-white'
													: holiday
														? holiday.jenis === 'cuti_bersama'
															? 'text-amber-700'
															: 'text-red-600'
														: cell.weekdayIndex >= 5
															? 'text-red-400'
															: cell.inMonth
																? 'text-gray-700'
																: 'text-gray-300'}"
											>
												{cell.day}
											</span>
											{#if holiday}
												<span
													class="h-1.5 w-1.5 rounded-full {holiday.jenis === 'cuti_bersama'
														? 'bg-amber-500'
														: 'bg-red-500'}"
												></span>
											{/if}
										</span>
										<span class="flex flex-1 flex-col gap-0.5">
											{#each shownEvents as event (event.event_key)}
												{@const style = eventStyle(event.jenis_cuti_kode)}
												{@const continuesLeft =
													event.tanggal_mulai < cell.iso && cell.weekdayIndex !== 0}
												{@const continuesRight =
													event.tanggal_selesai > cell.iso && cell.weekdayIndex !== 6}
												<span
													class="block truncate border px-1 py-0.5 text-[9px] leading-tight font-medium {style.chip} {continuesLeft
														? 'rounded-l-none border-l-0'
														: ''} {continuesRight ? 'rounded-r-none border-r-0' : ''}"
												>
													{event.nama}
												</span>
											{/each}
											{#if dayEvents.length > 2}
												<span class="pl-0.5 text-[9px] font-semibold text-gray-500">
													+{dayEvents.length - 2} lainnya
												</span>
											{/if}
										</span>
									</span>
								</button>
							{/each}
						</div>
					</div>
				</div>
				{#if monthHolidays.length > 0}
					<div
						class="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-gray-100 bg-gray-50/70 px-3 py-2 text-[11px] text-gray-500"
					>
						<span class="font-semibold uppercase">Hari libur:</span>
						{#each monthHolidays as holiday (holiday.tanggal)}
							<span class="inline-flex items-center gap-1">
								<span
									class="h-1.5 w-1.5 rounded-full {holiday.jenis === 'cuti_bersama'
										? 'bg-amber-500'
										: 'bg-red-500'}"
								></span>
								{formatTanggalPendek(holiday.tanggal)} — {holiday.nama}
							</span>
						{/each}
					</div>
				{/if}
			</div>

			<aside
				class="rounded-xl border border-gray-100 bg-white p-4 shadow-sm"
				data-testid="day-detail"
			>
				<h2 class="text-sm font-semibold text-gray-800">
					{formatTanggalPanjang(selectedDate)}
				</h2>
				<p class="mb-3 text-xs text-gray-500">
					{selectedDateEvents.length} pegawai cuti pada tanggal ini
				</p>
				{#if selectedDateEvents.length === 0}
					<p class="rounded-lg bg-gray-50 p-4 text-center text-xs text-gray-400">
						Tidak ada pegawai yang cuti pada tanggal ini.
					</p>
				{:else}
					<div class="space-y-2">
						{#each selectedDateEvents as event (event.event_key)}
							{@render eventCard(event)}
						{/each}
					</div>
				{/if}
			</aside>
		</div>
	{/if}
</div>

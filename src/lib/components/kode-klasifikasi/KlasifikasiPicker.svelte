<script lang="ts">
	import Modal from '$lib/components/ui/Modal.svelte';
	import { kodeKlasifikasiService } from '$lib/services/kodeKlasifikasiService';
	import type { KodeKlasifikasi } from '$lib/types/kodeKlasifikasi';

	interface Props {
		value?: string;
		snapshotUraian?: string;
		id?: string;
		placeholder?: string;
		disabled?: boolean;
		required?: boolean;
		onchange?: (item: KodeKlasifikasi | null) => void;
	}

	let {
		value = $bindable(''),
		snapshotUraian = '',
		id = '',
		placeholder = 'Pilih kode klasifikasi arsip...',
		disabled = false,
		required = false,
		onchange
	}: Props = $props();

	const uid = $props.id();
	const inputId = $derived(id || `klasifikasi-picker-${uid}`);

	let isOpen = $state(false);
	let query = $state('');
	let onlyFavorite = $state(false);
	let results = $state.raw<KodeKlasifikasi[]>([]);
	let loading = $state(false);
	let error = $state('');
	let cache = $state<Record<string, KodeKlasifikasi>>({});
	let fallbackValue = $state('');
	let searchSeq = 0;
	let loadSelectedSeq = 0;

	let selectedItem = $derived(cache[value] ?? null);
	let inputDisplay = $derived.by(() => {
		if (!value) return '';
		const item = cache[value];
		if (item) return `${item.kode} — ${item.uraian}`;
		return value;
	});
	let helperUraian = $derived.by(() => {
		if (!value) return '';
		const item = cache[value];
		if (item) return item.uraian;
		if (fallbackValue === value && snapshotUraian) return snapshotUraian;
		return snapshotUraian;
	});
	let selectedNotFound = $derived(
		Boolean(value) && !loading && !selectedItem && fallbackValue === value
	);

	function remember(items: KodeKlasifikasi[]) {
		if (items.length === 0) return;
		const next = { ...cache };
		for (const item of items) next[item.kode] = item;
		cache = next;
	}

	async function fetchSelected(kode: string) {
		if (!kode) return;
		const seq = ++loadSelectedSeq;
		fallbackValue = kode;
		try {
			const item = await kodeKlasifikasiService.getByKode(kode);
			if (seq !== loadSelectedSeq) return;
			if (item) remember([item]);
		} catch {
			// Kode historis mungkin sudah tidak ada di master; tetap tampilkan kodenya.
		}
	}

	$effect(() => {
		const kode = value.trim();
		if (!kode) {
			fallbackValue = '';
			return;
		}
		if (cache[kode]) {
			fallbackValue = kode;
			return;
		}
		void fetchSelected(kode);
	});

	async function loadResults(search: string, favoriteOnly: boolean) {
		const seq = ++searchSeq;
		loading = true;
		error = '';
		try {
			const q = search.trim();
			const res = await kodeKlasifikasiService.list({
				q: q || undefined,
				favorit: favoriteOnly ? true : undefined,
				aktif: true,
				selectable: true,
				limit: q ? 50 : 30
			});
			if (seq !== searchSeq) return;
			let rows = res.data ?? [];
			if (!q && !favoriteOnly && rows.length === 0) {
				const fallback = await kodeKlasifikasiService.list({
					aktif: true,
					selectable: true,
					limit: 30
				});
				if (seq !== searchSeq) return;
				rows = fallback.data ?? [];
			}
			remember(rows);
			results = rows;
		} catch (err: unknown) {
			if (seq !== searchSeq) return;
			results = [];
			error = err instanceof Error ? err.message : 'Gagal memuat kode klasifikasi.';
		} finally {
			if (seq === searchSeq) loading = false;
		}
	}

	$effect(() => {
		if (!isOpen) return;
		const q = query;
		const fav = onlyFavorite;
		const timer = setTimeout(
			() => {
				void loadResults(q, fav);
			},
			q.trim() ? 250 : 0
		);
		return () => clearTimeout(timer);
	});

	function openPicker() {
		if (disabled) return;
		query = '';
		onlyFavorite = false;
		isOpen = true;
	}

	function closePicker() {
		isOpen = false;
	}

	function selectItem(item: KodeKlasifikasi) {
		remember([item]);
		fallbackValue = item.kode;
		value = item.kode;
		onchange?.(item);
		closePicker();
	}

	function clearValue(event: MouseEvent) {
		event.stopPropagation();
		value = '';
		fallbackValue = '';
		onchange?.(null);
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			openPicker();
		}
	}
</script>

<div class="w-full">
	<div class="flex gap-2">
		<div class="relative min-w-0 flex-1">
			<input
				id={inputId}
				type="text"
				value={inputDisplay}
				readonly
				{placeholder}
				{required}
				{disabled}
				onclick={openPicker}
				onkeydown={handleKeydown}
				aria-haspopup="dialog"
				class="w-full cursor-pointer rounded-lg border border-gray-200 bg-white py-2 pr-8 pl-3 text-sm text-gray-800 focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-gray-50"
			/>
			{#if value && !disabled}
				<button
					type="button"
					onclick={clearValue}
					aria-label="Kosongkan kode klasifikasi"
					class="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-gray-400 hover:text-gray-600"
				>
					<svg
						xmlns="http://www.w3.org/2000/svg"
						class="h-4 w-4"
						fill="none"
						viewBox="0 0 24 24"
						stroke="currentColor"
						stroke-width="2"
					>
						<path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
					</svg>
				</button>
			{/if}
		</div>
		<button
			type="button"
			onclick={openPicker}
			{disabled}
			class="shrink-0 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
		>
			Pilih
		</button>
	</div>
	{#if helperUraian}
		<p class="mt-1 text-xs text-gray-500" data-testid="klasifikasi-uraian-terpilih">
			{helperUraian}
		</p>
	{:else if selectedNotFound}
		<p class="mt-1 text-xs text-amber-600">
			Kode {value} belum terdaftar di master (tetap ditampilkan untuk data historis).
		</p>
	{:else}
		<p class="mt-1 text-xs text-gray-400">Wajib dipilih dari master Kode Klasifikasi Arsip.</p>
	{/if}
</div>

<Modal
	{isOpen}
	title="Pilih Kode Klasifikasi Arsip"
	onClose={closePicker}
	canCloseByBackdrop={true}
	maxWidth="max-w-3xl"
>
	<div class="space-y-3" data-testid="klasifikasi-picker-modal">
		<div class="flex flex-col gap-2 sm:flex-row sm:items-center">
			<input
				type="search"
				bind:value={query}
				placeholder="Cari kode, uraian, atau sinonim (cth: sppd, pkl, event, cuti)..."
				aria-label="Cari kode klasifikasi arsip"
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			/>
			<label class="flex shrink-0 items-center gap-2 text-xs text-gray-600">
				<input
					type="checkbox"
					bind:checked={onlyFavorite}
					class="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
				/>
				Hanya favorit
			</label>
		</div>
		<p class="text-xs text-gray-500">
			Gunakan kata kunci harian seperti <span class="font-mono">sppd</span>,
			<span class="font-mono">spt</span>, <span class="font-mono">cuti</span>,
			<span class="font-mono">spj</span>, <span class="font-mono">pkl</span>,
			<span class="font-mono">mou</span>, atau <span class="font-mono">event</span>. Hanya kode yang
			dapat dipilih yang ditampilkan.
		</p>

		{#if error}
			<div class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
				{error}
			</div>
		{:else if loading}
			<div class="py-8 text-center text-sm text-gray-400">Mencari kode klasifikasi...</div>
		{:else if results.length === 0}
			<div
				class="rounded-lg border border-dashed border-gray-200 py-8 text-center text-sm text-gray-400"
			>
				Tidak ada kode klasifikasi yang cocok.
			</div>
		{:else}
			<ul
				class="max-h-[55vh] divide-y divide-gray-100 overflow-y-auto rounded-lg border border-gray-100"
			>
				{#each results as item (item.kode)}
					<li>
						<button
							type="button"
							onclick={() => selectItem(item)}
							data-testid={`klasifikasi-option-${item.kode}`}
							class="flex w-full items-start gap-3 px-3 py-2.5 text-left transition-colors hover:bg-blue-50"
						>
							<span
								class="mt-0.5 shrink-0 rounded bg-blue-50 px-2 py-0.5 font-mono text-xs font-semibold text-blue-700"
							>
								{item.kode}
							</span>
							<span class="min-w-0 flex-1">
								<span class="block text-sm text-gray-800">{item.uraian}</span>
								<span class="mt-0.5 block truncate text-xs text-gray-400">
									{item.parent_kode
										? `Bagian dari ${item.parent_kode}${item.parent_uraian ? ` — ${item.parent_uraian}` : ''}`
										: `Rumpun ${item.rumpun}`}
									{#if item.kata_kunci}
										· {item.kata_kunci}
									{/if}
								</span>
							</span>
							{#if item.is_favorit}
								<span class="mt-0.5 shrink-0 text-amber-500" title="Favorit">★</span>
							{/if}
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</Modal>

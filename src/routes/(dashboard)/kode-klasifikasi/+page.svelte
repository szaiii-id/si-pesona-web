<script lang="ts">
	import { user } from '$lib/stores/authStore';
	import { confirmDialog } from '$lib/stores/confirm.svelte';
	import Modal from '$lib/components/ui/Modal.svelte';
	import { kodeKlasifikasiService } from '$lib/services/kodeKlasifikasiService';
	import type {
		CreateKodeKlasifikasiRequest,
		KodeKlasifikasi,
		KodeKlasifikasiImportItem,
		KodeKlasifikasiImportPreview,
		KodeKlasifikasiTreeNode,
		UpdateKodeKlasifikasiRequest
	} from '$lib/types/kodeKlasifikasi';

	const isAdmin = $derived($user?.role === 'admin');
	const PAGE_SIZE = 20;

	const rumpunOptions = [
		{ kode: '000', nama: 'Umum' },
		{ kode: '100', nama: 'Pemerintahan' },
		{ kode: '200', nama: 'Politik' },
		{ kode: '300', nama: 'Keamanan dan Ketertiban' },
		{ kode: '400', nama: 'Kesejahteraan Rakyat' },
		{ kode: '500', nama: 'Perekonomian' },
		{ kode: '600', nama: 'Pekerjaan Umum dan Ketenagaan' },
		{ kode: '700', nama: 'Pengawasan' },
		{ kode: '800', nama: 'Kepegawaian' },
		{ kode: '900', nama: 'Keuangan' }
	];

	let items = $state.raw<KodeKlasifikasi[]>([]);
	let pagination = $state<{
		page: number;
		limit: number;
		total: number;
		total_pages: number;
	} | null>(null);
	let loading = $state(false);
	let errorMessage = $state<string | null>(null);
	let successMessage = $state<string | null>(null);

	let searchInput = $state('');
	let appliedSearch = $state('');
	let filterRumpun = $state('');
	let filterFungsi = $state('');
	let filterAktif = $state('true');
	let filterFavorit = $state(false);
	let filterSelectable = $state(false);
	let page = $state(1);
	let reloadKey = $state(0);

	let tree = $state.raw<KodeKlasifikasiTreeNode[]>([]);
	let treeLoading = $state(false);
	let treeError = $state('');
	let expanded = $state<Record<string, boolean>>({ '000': true, '800': true });
	let showTree = $state(true);

	let detailOpen = $state(false);
	let detailLoading = $state(false);
	let detail = $state<KodeKlasifikasi | null>(null);

	let formOpen = $state(false);
	let formMode = $state<'create' | 'edit'>('create');
	let formError = $state('');
	let formSubmitting = $state(false);
	let form = $state({
		kode: '',
		uraian: '',
		fungsi: 'substantif',
		kata_kunci: '',
		is_selectable: true,
		is_favorit: false,
		is_active: true,
		sumber_regulasi: 'Pergub Kalsel 057/2023',
		catatan: ''
	});

	let importOpen = $state(false);
	let importFile = $state<File | null>(null);
	let importLoading = $state(false);
	let importError = $state('');
	let importResult = $state<KodeKlasifikasiImportPreview | null>(null);
	let importOnlyErrors = $state(false);
	let importApplied = $state(false);

	let copymessage = $state('');
	let searchTimer: ReturnType<typeof setTimeout> | undefined;

	let derivedParent = $derived.by(() => {
		const kode = form.kode.trim();
		if (!kode || !kode.includes('.')) return '';
		const parts = kode.split('.');
		parts.pop();
		return parts.join('.');
	});
	let filteredImportItems = $derived.by(() => {
		const list = importResult?.items ?? [];
		if (!importOnlyErrors) return list.slice(0, 300);
		return list.filter((item) => item.action === 'error').slice(0, 300);
	});

	$effect(() => {
		const text = searchInput;
		clearTimeout(searchTimer);
		searchTimer = setTimeout(() => {
			appliedSearch = text;
			page = 1;
		}, 300);
		return () => clearTimeout(searchTimer);
	});

	$effect(() => {
		// trigger reload saat filter/query/halaman berubah
		void appliedSearch;
		void filterRumpun;
		void filterFungsi;
		void filterAktif;
		void filterFavorit;
		void filterSelectable;
		void page;
		void reloadKey;
		void loadList();
	});

	$effect(() => {
		void reloadKey;
		void loadTree();
	});

	async function loadList() {
		loading = true;
		errorMessage = null;
		try {
			const res = await kodeKlasifikasiService.list({
				q: appliedSearch || undefined,
				rumpun: filterRumpun || undefined,
				fungsi: filterFungsi || undefined,
				aktif: filterAktif === '' ? undefined : filterAktif,
				favorit: filterFavorit ? true : undefined,
				selectable: filterSelectable ? true : undefined,
				page,
				limit: PAGE_SIZE
			});
			items = res.data ?? [];
			pagination = res.pagination;
		} catch (err: unknown) {
			items = [];
			pagination = null;
			errorMessage = err instanceof Error ? err.message : 'Gagal memuat kode klasifikasi arsip.';
		} finally {
			loading = false;
		}
	}

	async function loadTree() {
		treeLoading = true;
		treeError = '';
		try {
			const res = await kodeKlasifikasiService.tree();
			tree = res.data ?? [];
		} catch (err: unknown) {
			tree = [];
			treeError = err instanceof Error ? err.message : 'Gagal memuat pohon klasifikasi.';
		} finally {
			treeLoading = false;
		}
	}

	function resetFilters() {
		searchInput = '';
		appliedSearch = '';
		filterRumpun = '';
		filterFungsi = '';
		filterAktif = 'true';
		filterFavorit = false;
		filterSelectable = false;
		page = 1;
	}

	function toggleExpand(kode: string) {
		expanded = { ...expanded, [kode]: !expanded[kode] };
	}

	function setRumpunFromTree(kode: string) {
		const root = kode.split('.')[0];
		filterRumpun = root;
		page = 1;
	}

	async function openDetail(kode: string) {
		detailOpen = true;
		detailLoading = true;
		detail = null;
		try {
			detail = await kodeKlasifikasiService.getByKode(kode);
		} catch (err: unknown) {
			detailOpen = false;
			errorMessage = err instanceof Error ? err.message : 'Gagal memuat detail kode.';
		} finally {
			detailLoading = false;
		}
	}

	async function copyKode(kode: string) {
		try {
			await navigator.clipboard.writeText(kode);
			copymessage = `Kode ${kode} disalin`;
			setTimeout(() => (copymessage = ''), 2000);
		} catch {
			errorMessage = 'Gagal menyalin kode ke clipboard.';
		}
	}

	function openCreateForm() {
		formMode = 'create';
		formError = '';
		form = {
			kode: '',
			uraian: '',
			fungsi: 'substantif',
			kata_kunci: '',
			is_selectable: true,
			is_favorit: false,
			is_active: true,
			sumber_regulasi: 'Pergub Kalsel 057/2023',
			catatan: ''
		};
		formOpen = true;
	}

	function openEditForm(item: KodeKlasifikasi) {
		formMode = 'edit';
		formError = '';
		form = {
			kode: item.kode,
			uraian: item.uraian,
			fungsi: item.fungsi,
			kata_kunci: item.kata_kunci,
			is_selectable: item.is_selectable,
			is_favorit: item.is_favorit,
			is_active: item.is_active,
			sumber_regulasi: item.sumber_regulasi,
			catatan: item.catatan
		};
		formOpen = true;
	}

	async function submitForm(event: Event) {
		event.preventDefault();
		if (formSubmitting) return;
		formError = '';
		if (!form.kode.trim()) {
			formError = 'Kode wajib diisi.';
			return;
		}
		if (!form.uraian.trim()) {
			formError = 'Uraian wajib diisi.';
			return;
		}
		formSubmitting = true;
		try {
			if (formMode === 'create') {
				const payload: CreateKodeKlasifikasiRequest = {
					kode: form.kode.trim(),
					parent_kode: derivedParent,
					uraian: form.uraian.trim(),
					fungsi: form.fungsi,
					kata_kunci: form.kata_kunci.trim(),
					is_selectable: form.is_selectable,
					is_favorit: form.is_favorit,
					is_active: form.is_active,
					sumber_regulasi: form.sumber_regulasi.trim(),
					catatan: form.catatan.trim()
				};
				await kodeKlasifikasiService.create(payload);
				successMessage = `Kode ${payload.kode} berhasil ditambahkan.`;
			} else {
				const payload: UpdateKodeKlasifikasiRequest = {
					parent_kode: derivedParent,
					uraian: form.uraian.trim(),
					fungsi: form.fungsi,
					kata_kunci: form.kata_kunci.trim(),
					is_selectable: form.is_selectable,
					is_favorit: form.is_favorit,
					is_active: form.is_active,
					sumber_regulasi: form.sumber_regulasi.trim(),
					catatan: form.catatan.trim()
				};
				await kodeKlasifikasiService.update(form.kode, payload);
				successMessage = `Kode ${form.kode} berhasil diperbarui.`;
			}
			formOpen = false;
			reloadKey++;
		} catch (err: unknown) {
			formError = err instanceof Error ? err.message : 'Gagal menyimpan kode klasifikasi.';
		} finally {
			formSubmitting = false;
		}
	}

	async function toggleFlag(item: KodeKlasifikasi, field: 'is_favorit' | 'is_active') {
		try {
			await kodeKlasifikasiService.patch(item.kode, { [field]: !item[field] });
			successMessage =
				field === 'is_favorit'
					? `Favorit ${item.kode} ${!item.is_favorit ? 'ditambahkan' : 'dihapus'}.`
					: `Kode ${item.kode} ${!item.is_active ? 'diaktifkan' : 'dinonaktifkan'}.`;
			reloadKey++;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengubah status kode.';
		}
	}

	async function handleDelete(item: KodeKlasifikasi) {
		const ok = await confirmDialog.show(
			'Hapus Kode Klasifikasi',
			`Apakah Anda yakin ingin menghapus kode ${item.kode} — ${item.uraian}? Kode yang sudah dipakai dokumen tidak dapat dihapus dan hanya bisa dinonaktifkan.`
		);
		if (!ok) return;
		try {
			await kodeKlasifikasiService.delete(item.kode);
			successMessage = `Kode ${item.kode} berhasil dihapus.`;
			reloadKey++;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal menghapus kode.';
		}
	}

	async function handleExport() {
		try {
			await kodeKlasifikasiService.exportCSV();
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengekspor CSV.';
		}
	}

	function openImportModal() {
		importOpen = true;
		importFile = null;
		importResult = null;
		importError = '';
		importApplied = false;
		importOnlyErrors = false;
	}

	function handleImportFile(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		importFile = input.files?.[0] ?? null;
		importResult = null;
		importError = '';
		importApplied = false;
	}

	async function previewImport() {
		if (!importFile || importLoading) return;
		importLoading = true;
		importError = '';
		importResult = null;
		try {
			importResult = await kodeKlasifikasiService.previewImport(importFile);
		} catch (err: unknown) {
			importError = err instanceof Error ? err.message : 'Gagal membaca file import.';
		} finally {
			importLoading = false;
		}
	}

	async function applyImport() {
		if (!importFile || importLoading) return;
		importLoading = true;
		importError = '';
		try {
			importResult = await kodeKlasifikasiService.import(importFile);
			importApplied = true;
			successMessage = `Import selesai: ${importResult.create} dibuat, ${importResult.update} diperbarui, ${importResult.unchanged} tidak berubah, ${importResult.error} gagal.`;
			reloadKey++;
		} catch (err: unknown) {
			importError = err instanceof Error ? err.message : 'Gagal menerapkan import.';
		} finally {
			importLoading = false;
		}
	}

	function actionBadge(item: KodeKlasifikasiImportItem): string {
		if (item.action === 'create') return 'bg-emerald-100 text-emerald-700';
		if (item.action === 'update') return 'bg-blue-100 text-blue-700';
		if (item.action === 'unchanged') return 'bg-gray-100 text-gray-600';
		return 'bg-red-100 text-red-700';
	}

	function actionLabel(action: string): string {
		if (action === 'create') return 'Baru';
		if (action === 'update') return 'Ubah';
		if (action === 'unchanged') return 'Sama';
		return 'Gagal';
	}
</script>

<svelte:head>
	<title>Kode Klasifikasi Arsip — SI-PESONA</title>
</svelte:head>

<div class="mx-auto max-w-7xl p-4 md:p-6">
	<div class="mb-6 flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-center">
		<div>
			<h1 class="text-2xl font-bold text-gray-800">Kode Klasifikasi Arsip</h1>
			<p class="mt-1 text-sm text-gray-500">
				Master kode klasifikasi berdasarkan Pergub Kalimantan Selatan Nomor 057 Tahun 2023. Semua
				pengguna dapat mencari dan memakai kode; mutasi master khusus admin.
			</p>
		</div>

		<div class="flex flex-wrap gap-2">
			<button
				type="button"
				onclick={handleExport}
				class="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
			>
				Export CSV
			</button>
			{#if isAdmin}
				<button
					type="button"
					onclick={openImportModal}
					class="flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-100"
				>
					Import CSV/XLSX
				</button>
				<button
					type="button"
					onclick={openCreateForm}
					class="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700"
				>
					Tambah Kode
				</button>
			{/if}
		</div>
	</div>

	{#if successMessage}
		<div
			class="mb-4 flex items-center justify-between rounded-r-md border-l-4 border-emerald-500 bg-emerald-50 p-4"
		>
			<p class="text-sm text-emerald-800">{successMessage}</p>
			<button
				type="button"
				onclick={() => (successMessage = null)}
				class="text-xs font-medium text-emerald-700 hover:text-emerald-900">Tutup</button
			>
		</div>
	{/if}
	{#if errorMessage}
		<div
			class="mb-4 flex items-center justify-between rounded-r-md border-l-4 border-red-500 bg-red-50 p-4"
		>
			<p class="text-sm text-red-700">{errorMessage}</p>
			<button
				type="button"
				onclick={() => (errorMessage = null)}
				class="text-xs font-medium text-red-700 hover:text-red-900"
				aria-label="Tutup error">Tutup</button
			>
		</div>
	{/if}
	{#if copymessage}
		<div class="mb-4 rounded-r-md border-l-4 border-blue-500 bg-blue-50 p-3 text-sm text-blue-800">
			{copymessage}
		</div>
	{/if}

	<div class="grid grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
		<!-- Pohon klasifikasi -->
		<aside class="rounded-xl border border-gray-100 bg-white shadow-sm">
			<div class="flex items-center justify-between border-b border-gray-100 px-4 py-3">
				<div>
					<h2 class="text-sm font-semibold text-gray-800">Pohon Klasifikasi</h2>
					<p class="text-xs text-gray-400">Klik untuk melihat detail</p>
				</div>
				<button
					type="button"
					onclick={() => (showTree = !showTree)}
					class="rounded-lg border border-gray-200 px-2 py-1 text-xs text-gray-600 hover:bg-gray-50 lg:hidden"
				>
					{showTree ? 'Sembunyikan' : 'Tampilkan'}
				</button>
			</div>
			{#if showTree}
				<div class="max-h-[70vh] overflow-y-auto p-2">
					{#if treeLoading}
						<p class="p-3 text-sm text-gray-400">Memuat pohon...</p>
					{:else if treeError}
						<p class="p-3 text-sm text-red-600">{treeError}</p>
					{:else if tree.length === 0}
						<p class="p-3 text-sm text-gray-400">Belum ada kode klasifikasi.</p>
					{:else}
						{#snippet treeNode(node: KodeKlasifikasiTreeNode)}
							<li>
								<div class="flex items-start gap-1">
									{#if node.children.length > 0}
										<button
											type="button"
											onclick={() => toggleExpand(node.kode)}
											aria-label={`Buka/tutup ${node.kode}`}
											class="mt-1 rounded p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
										>
											<svg
												xmlns="http://www.w3.org/2000/svg"
												class="h-3.5 w-3.5 transition-transform {expanded[node.kode]
													? 'rotate-90'
													: ''}"
												fill="none"
												viewBox="0 0 24 24"
												stroke="currentColor"
												stroke-width="2"
											>
												<path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
											</svg>
										</button>
									{:else}
										<span class="mt-1 inline-block h-3.5 w-3.5"></span>
									{/if}
									<button
										type="button"
										onclick={() => openDetail(node.kode)}
										class="min-w-0 flex-1 rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-blue-50"
									>
										<span
											class="flex items-center gap-1.5 font-mono text-xs font-semibold {node.is_active
												? 'text-blue-700'
												: 'text-gray-400 line-through'}"
										>
											{node.kode}
											{#if node.is_favorit}
												<span class="text-amber-500">★</span>
											{/if}
										</span>
										<span class="mt-0.5 block text-[11px] leading-snug text-gray-600">
											{node.uraian}
										</span>
									</button>
								</div>
								{#if expanded[node.kode] && node.children.length > 0}
									<ul class="ml-4 border-l border-gray-100 pl-1.5">
										{#each node.children as child (child.kode)}
											{@render treeNode(child)}
										{/each}
									</ul>
								{/if}
							</li>
						{/snippet}
						<ul class="space-y-0.5">
							{#each tree as root (root.kode)}
								{@render treeNode(root)}
							{/each}
						</ul>
					{/if}
				</div>
			{/if}
		</aside>

		<!-- Daftar & filter -->
		<section class="min-w-0 space-y-4">
			<div class="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
				<div class="grid grid-cols-1 gap-3 md:grid-cols-12">
					<div class="md:col-span-5">
						<label for="kka_search" class="mb-1 block text-xs font-medium text-gray-600"
							>Cari kode, uraian, atau sinonim</label
						>
						<input
							id="kka_search"
							type="search"
							bind:value={searchInput}
							placeholder="cth: sppd, spt, pkl, event, mou, spj..."
							class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
						/>
					</div>
					<div class="md:col-span-3">
						<label for="kka_rumpun" class="mb-1 block text-xs font-medium text-gray-600"
							>Rumpun</label
						>
						<select
							id="kka_rumpun"
							bind:value={filterRumpun}
							onchange={() => (page = 1)}
							class="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
						>
							<option value="">Semua rumpun</option>
							{#each rumpunOptions as opt}
								<option value={opt.kode}>{opt.kode} — {opt.nama}</option>
							{/each}
						</select>
					</div>
					<div class="md:col-span-2">
						<label for="kka_fungsi" class="mb-1 block text-xs font-medium text-gray-600"
							>Fungsi</label
						>
						<select
							id="kka_fungsi"
							bind:value={filterFungsi}
							onchange={() => (page = 1)}
							class="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
						>
							<option value="">Semua</option>
							<option value="fasilitatif">Fasilitatif</option>
							<option value="substantif">Substantif</option>
						</select>
					</div>
					<div class="md:col-span-2">
						<label for="kka_status" class="mb-1 block text-xs font-medium text-gray-600"
							>Status</label
						>
						<select
							id="kka_status"
							bind:value={filterAktif}
							onchange={() => (page = 1)}
							class="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
						>
							<option value="true">Aktif</option>
							<option value="false">Nonaktif</option>
							<option value="">Semua</option>
						</select>
					</div>
				</div>
				<div class="mt-3 flex flex-wrap items-center gap-4 text-xs text-gray-600">
					<label class="flex items-center gap-1.5">
						<input
							type="checkbox"
							bind:checked={filterFavorit}
							onchange={() => (page = 1)}
							class="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
						/>
						Hanya favorit
					</label>
					<label class="flex items-center gap-1.5">
						<input
							type="checkbox"
							bind:checked={filterSelectable}
							onchange={() => (page = 1)}
							class="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
						/>
						Hanya yang dapat dipilih
					</label>
					<button
						type="button"
						onclick={resetFilters}
						class="ml-auto rounded-md px-2 py-1 font-medium text-blue-600 hover:bg-blue-50"
					>
						Reset filter
					</button>
				</div>
			</div>

			<div class="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
				<div class="flex items-center justify-between border-b border-gray-100 px-4 py-3">
					<p class="text-sm text-gray-600">
						{#if pagination}
							Menampilkan <span class="font-semibold">{items.length}</span> dari
							<span class="font-semibold">{pagination.total}</span> kode
						{:else}
							Daftar kode klasifikasi
						{/if}
					</p>
					{#if loading}
						<span class="text-xs text-gray-400">Memuat...</span>
					{/if}
				</div>
				<div class="overflow-x-auto">
					<table class="w-full min-w-[820px] border-collapse text-left">
						<thead>
							<tr class="border-b border-gray-100 bg-gray-50">
								<th class="px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
									>Kode</th
								>
								<th class="px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
									>Uraian</th
								>
								<th class="px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
									>Klasifikasi</th
								>
								<th class="px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
									>Status</th
								>
								<th
									class="px-4 py-3 text-right text-xs font-semibold tracking-wider text-gray-500 uppercase"
									>Aksi</th
								>
							</tr>
						</thead>
						<tbody class="divide-y divide-gray-100">
							{#if items.length === 0 && !loading}
								<tr>
									<td colspan="5" class="py-10 text-center text-sm text-gray-400">
										Tidak ada kode klasifikasi yang ditemukan.
									</td>
								</tr>
							{:else}
								{#each items as item (item.kode)}
									<tr class="align-top transition-colors hover:bg-gray-50">
										<td class="px-4 py-3 whitespace-nowrap">
											<button
												type="button"
												onclick={() => openDetail(item.kode)}
												class="rounded bg-blue-50 px-2 py-0.5 font-mono text-xs font-semibold text-blue-700 hover:bg-blue-100"
											>
												{item.kode}
											</button>
											{#if item.is_favorit}
												<span class="ml-1 text-amber-500" title="Favorit">★</span>
											{/if}
										</td>
										<td class="max-w-md px-4 py-3 text-sm text-gray-800">
											{item.uraian}
											{#if item.kata_kunci}
												<p class="mt-1 text-xs text-gray-400">{item.kata_kunci}</p>
											{/if}
										</td>
										<td class="px-4 py-3 text-xs whitespace-nowrap text-gray-500">
											<div>{item.rumpun} · {item.fungsi}</div>
											<div class="mt-1">
												{#if item.is_selectable}
													<span class="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700"
														>Dapat dipilih</span
													>
												{:else}
													<span class="rounded bg-gray-100 px-1.5 py-0.5 text-gray-600"
														>Kategori</span
													>
												{/if}
											</div>
										</td>
										<td class="px-4 py-3 text-xs whitespace-nowrap">
											{#if item.is_active}
												<span class="rounded bg-emerald-100 px-2 py-0.5 text-emerald-700"
													>Aktif</span
												>
											{:else}
												<span class="rounded bg-red-100 px-2 py-0.5 text-red-700">Nonaktif</span>
											{/if}
										</td>
										<td class="px-4 py-3">
											<div class="flex justify-end gap-1.5">
												<button
													type="button"
													onclick={() => copyKode(item.kode)}
													class="rounded-md px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100"
													title="Salin kode"
												>
													Salin
												</button>
												{#if isAdmin}
													<button
														type="button"
														onclick={() => toggleFlag(item, 'is_favorit')}
														class="rounded-md px-2 py-1 text-xs font-medium text-amber-600 hover:bg-amber-50"
													>
														{item.is_favorit ? 'Hapus favorit' : 'Favoritkan'}
													</button>
													<button
														type="button"
														onclick={() => toggleFlag(item, 'is_active')}
														class="rounded-md px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100"
													>
														{item.is_active ? 'Nonaktifkan' : 'Aktifkan'}
													</button>
													<button
														type="button"
														onclick={() => openEditForm(item)}
														class="rounded-md px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50"
													>
														Edit
													</button>
													<button
														type="button"
														onclick={() => handleDelete(item)}
														class="rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
													>
														Hapus
													</button>
												{/if}
											</div>
										</td>
									</tr>
								{/each}
							{/if}
						</tbody>
					</table>
				</div>
				{#if pagination && pagination.total_pages > 1}
					<div class="flex items-center justify-between border-t border-gray-100 px-4 py-3">
						<p class="text-xs text-gray-500">
							Halaman {pagination.page} dari {pagination.total_pages}
						</p>
						<div class="flex gap-2">
							<button
								type="button"
								disabled={pagination.page <= 1}
								onclick={() => (page = Math.max(1, pagination!.page - 1))}
								class="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
							>
								Sebelumnya
							</button>
							<button
								type="button"
								disabled={pagination.page >= pagination.total_pages}
								onclick={() => (page = Math.min(pagination!.total_pages, pagination!.page + 1))}
								class="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
							>
								Berikutnya
							</button>
						</div>
					</div>
				{/if}
			</div>
		</section>
	</div>
</div>

<!-- Modal detail -->
<Modal
	isOpen={detailOpen}
	title="Detail Kode Klasifikasi"
	onClose={() => (detailOpen = false)}
	maxWidth="max-w-2xl"
>
	{#if detailLoading}
		<p class="py-6 text-center text-sm text-gray-400">Memuat detail...</p>
	{:else if detail}
		<div class="space-y-4">
			<div class="rounded-lg border border-blue-100 bg-blue-50 p-4">
				<p class="font-mono text-lg font-semibold text-blue-800">{detail.kode}</p>
				<p class="mt-1 text-sm text-gray-800">{detail.uraian}</p>
				{#if detail.parent_kode}
					<p class="mt-1 text-xs text-gray-500">
						Induk: <span class="font-mono">{detail.parent_kode}</span>
						{#if detail.parent_uraian}
							— {detail.parent_uraian}
						{/if}
					</p>
				{/if}
			</div>
			<dl class="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
				<div>
					<dt class="text-xs text-gray-500">Rumpun / Fungsi</dt>
					<dd class="mt-0.5 text-gray-800">{detail.rumpun} · {detail.fungsi}</dd>
				</div>
				<div>
					<dt class="text-xs text-gray-500">Level</dt>
					<dd class="mt-0.5 text-gray-800">Level {detail.level}</dd>
				</div>
				<div>
					<dt class="text-xs text-gray-500">Status</dt>
					<dd class="mt-0.5 text-gray-800">
						{detail.is_active ? 'Aktif' : 'Nonaktif'} ·
						{detail.is_selectable ? 'Dapat dipilih' : 'Kategori/induk'} ·
						{detail.is_favorit ? 'Favorit' : 'Tidak favorit'}
					</dd>
				</div>
				<div>
					<dt class="text-xs text-gray-500">Jumlah sub-kode</dt>
					<dd class="mt-0.5 text-gray-800">{detail.jumlah_anak ?? 0}</dd>
				</div>
				<div class="sm:col-span-2">
					<dt class="text-xs text-gray-500">Kata kunci / sinonim</dt>
					<dd class="mt-0.5 text-gray-800">{detail.kata_kunci || '-'}</dd>
				</div>
				<div class="sm:col-span-2">
					<dt class="text-xs text-gray-500">Sumber regulasi</dt>
					<dd class="mt-0.5 text-gray-800">{detail.sumber_regulasi || '-'}</dd>
				</div>
				{#if detail.catatan}
					<div class="sm:col-span-2">
						<dt class="text-xs text-gray-500">Catatan</dt>
						<dd class="mt-0.5 text-gray-800">{detail.catatan}</dd>
					</div>
				{/if}
			</dl>
			<div class="flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-4">
				<button
					type="button"
					onclick={() => copyKode(detail!.kode)}
					class="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
				>
					Salin Kode
				</button>
				{#if isAdmin}
					<button
						type="button"
						onclick={() => {
							detailOpen = false;
							openEditForm(detail!);
						}}
						class="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
					>
						Edit
					</button>
				{/if}
			</div>
		</div>
	{/if}
</Modal>

<!-- Modal form admin -->
<Modal
	isOpen={formOpen}
	title={formMode === 'create' ? 'Tambah Kode Klasifikasi' : `Edit Kode ${form.kode}`}
	onClose={() => (formOpen = false)}
	maxWidth="max-w-2xl"
>
	<form onsubmit={submitForm} class="space-y-4">
		{#if formError}
			<div class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
				{formError}
			</div>
		{/if}
		<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
			<div>
				<label for="kka_form_kode" class="mb-1 block text-sm font-medium text-gray-700"
					>Kode <span class="text-red-500">*</span></label
				>
				<input
					id="kka_form_kode"
					type="text"
					bind:value={form.kode}
					disabled={formMode === 'edit'}
					required
					placeholder="cth: 800.1.11.14"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 font-mono text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:bg-gray-50"
				/>
				{#if derivedParent}
					<p class="mt-1 text-xs text-gray-500">
						Induk otomatis: <span class="font-mono">{derivedParent}</span>
					</p>
				{/if}
			</div>
			<div>
				<label for="kka_form_fungsi" class="mb-1 block text-sm font-medium text-gray-700"
					>Fungsi</label
				>
				<select
					id="kka_form_fungsi"
					bind:value={form.fungsi}
					class="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				>
					<option value="fasilitatif">Fasilitatif</option>
					<option value="substantif">Substantif</option>
				</select>
			</div>
			<div class="sm:col-span-2">
				<label for="kka_form_uraian" class="mb-1 block text-sm font-medium text-gray-700"
					>Uraian resmi <span class="text-red-500">*</span></label
				>
				<textarea
					id="kka_form_uraian"
					bind:value={form.uraian}
					required
					rows="2"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				></textarea>
				<p class="mt-1 text-xs text-gray-500">
					Gunakan bunyi resmi Pergub; variasi istilah/ejaan aplikasi masukkan ke kata kunci.
				</p>
			</div>
			<div class="sm:col-span-2">
				<label for="kka_form_kata_kunci" class="mb-1 block text-sm font-medium text-gray-700"
					>Kata kunci / sinonim</label
				>
				<textarea
					id="kka_form_kata_kunci"
					bind:value={form.kata_kunci}
					rows="2"
					placeholder="pisahkan dengan koma, cth: sppd, perjalanan dinas, surat tugas"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				></textarea>
			</div>
			<div class="sm:col-span-2">
				<label for="kka_form_sumber" class="mb-1 block text-sm font-medium text-gray-700"
					>Sumber regulasi</label
				>
				<input
					id="kka_form_sumber"
					type="text"
					bind:value={form.sumber_regulasi}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div class="sm:col-span-2">
				<label for="kka_form_catatan" class="mb-1 block text-sm font-medium text-gray-700"
					>Catatan</label
				>
				<textarea
					id="kka_form_catatan"
					bind:value={form.catatan}
					rows="2"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				></textarea>
			</div>
		</div>
		<div class="flex flex-wrap gap-4 text-sm text-gray-700">
			<label class="flex items-center gap-2">
				<input
					type="checkbox"
					bind:checked={form.is_selectable}
					class="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
				/>
				Dapat dipilih sebagai kode surat
			</label>
			<label class="flex items-center gap-2">
				<input
					type="checkbox"
					bind:checked={form.is_favorit}
					class="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
				/>
				Favorit
			</label>
			<label class="flex items-center gap-2">
				<input
					type="checkbox"
					bind:checked={form.is_active}
					class="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
				/>
				Aktif
			</label>
		</div>
		<div class="flex justify-end gap-2 border-t border-gray-100 pt-4">
			<button
				type="button"
				onclick={() => (formOpen = false)}
				class="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
			>
				Batal
			</button>
			<button
				type="submit"
				disabled={formSubmitting}
				class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
			>
				{formSubmitting ? 'Menyimpan...' : 'Simpan'}
			</button>
		</div>
	</form>
</Modal>

<!-- Modal import -->
<Modal
	isOpen={importOpen}
	title="Import Kode Klasifikasi (CSV/XLSX)"
	onClose={() => (importOpen = false)}
	maxWidth="max-w-4xl"
>
	<div class="space-y-4">
		<div class="rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs text-blue-800">
			Format kolom: <span class="font-mono"
				>kode, parent_kode, uraian, kata_kunci, is_selectable, is_favorit, is_active, fungsi,
				sumber_regulasi, catatan</span
			>. Kolom wajib: <span class="font-mono">kode</span> dan <span class="font-mono">uraian</span>.
			Pratinjau menampilkan diff sebelum diterapkan; baris error tidak diimpor.
		</div>
		<div class="flex flex-col gap-2 sm:flex-row sm:items-center">
			<input
				type="file"
				accept=".csv,.xlsx,.xlsm,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
				onchange={handleImportFile}
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-blue-700"
			/>
			<button
				type="button"
				onclick={previewImport}
				disabled={!importFile || importLoading}
				class="shrink-0 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
			>
				{importLoading && !importResult ? 'Membaca...' : 'Pratinjau'}
			</button>
		</div>
		{#if importError}
			<div class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
				{importError}
			</div>
		{/if}
		{#if importResult}
			<div class="grid grid-cols-2 gap-3 sm:grid-cols-5">
				<div class="rounded-lg border border-gray-100 bg-gray-50 p-3">
					<p class="text-xs text-gray-500">Total baris</p>
					<p class="mt-1 text-lg font-semibold text-gray-800">{importResult.total}</p>
				</div>
				<div class="rounded-lg border border-emerald-100 bg-emerald-50 p-3">
					<p class="text-xs text-emerald-700">Baru</p>
					<p class="mt-1 text-lg font-semibold text-emerald-800">{importResult.create}</p>
				</div>
				<div class="rounded-lg border border-blue-100 bg-blue-50 p-3">
					<p class="text-xs text-blue-700">Diubah</p>
					<p class="mt-1 text-lg font-semibold text-blue-800">{importResult.update}</p>
				</div>
				<div class="rounded-lg border border-gray-100 bg-gray-50 p-3">
					<p class="text-xs text-gray-500">Tidak berubah</p>
					<p class="mt-1 text-lg font-semibold text-gray-800">{importResult.unchanged}</p>
				</div>
				<div class="rounded-lg border border-red-100 bg-red-50 p-3">
					<p class="text-xs text-red-700">Gagal</p>
					<p class="mt-1 text-lg font-semibold text-red-800">{importResult.error}</p>
				</div>
			</div>
			<div class="flex flex-wrap items-center justify-between gap-3">
				<label class="flex items-center gap-2 text-xs text-gray-600">
					<input
						type="checkbox"
						bind:checked={importOnlyErrors}
						class="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
					/>
					Tampilkan hanya baris gagal
				</label>
				{#if !importApplied}
					<button
						type="button"
						onclick={applyImport}
						disabled={importLoading || importResult.create + importResult.update === 0}
						class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
					>
						{importLoading ? 'Menerapkan...' : 'Terapkan Import'}
					</button>
				{:else}
					<span class="rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700"
						>Import diterapkan</span
					>
				{/if}
			</div>
			<div class="max-h-80 overflow-auto rounded-lg border border-gray-100">
				<table class="w-full min-w-[760px] border-collapse text-left text-xs">
					<thead class="sticky top-0 bg-gray-50">
						<tr>
							<th class="px-3 py-2 font-semibold text-gray-500">Baris</th>
							<th class="px-3 py-2 font-semibold text-gray-500">Kode</th>
							<th class="px-3 py-2 font-semibold text-gray-500">Uraian</th>
							<th class="px-3 py-2 font-semibold text-gray-500">Aksi</th>
							<th class="px-3 py-2 font-semibold text-gray-500">Keterangan</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-gray-100">
						{#each filteredImportItems as item (`${item.baris}-${item.kode}`)}
							<tr>
								<td class="px-3 py-2 text-gray-500">{item.baris}</td>
								<td class="px-3 py-2 font-mono text-gray-800">{item.kode || '-'}</td>
								<td class="px-3 py-2 text-gray-700">{item.uraian || '-'}</td>
								<td class="px-3 py-2">
									<span class="rounded px-1.5 py-0.5 {actionBadge(item)}">
										{actionLabel(item.action)}
									</span>
								</td>
								<td class="px-3 py-2 text-gray-500">{item.note}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			{#if (importResult?.items?.length ?? 0) > 300}
				<p class="text-xs text-gray-400">
					Menampilkan maksimal 300 baris dari {importResult?.items?.length ?? 0} baris.
				</p>
			{/if}
		{/if}
	</div>
</Modal>

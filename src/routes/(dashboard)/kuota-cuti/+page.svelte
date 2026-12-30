<script lang="ts">
	import { goto } from '$app/navigation';
	import type { PageData } from './$types';
	import { kuotaCutiService } from '$lib/services/kuotaCutiService';
	import type { KuotaCuti } from '$lib/types/kuota_cuti';
	import type { JenisCuti } from '$lib/types/jenis_cuti';

	import Modal from '$lib/components/ui/Modal.svelte';

	// --- 1. STATE ---
	let { data }: { data: PageData } = $props();

	let listKuota = $state<KuotaCuti[]>(data.kuotaList.data ?? []);
	let pagination = $state(data.kuotaList.pagination);
	let listJenisCuti = $state<JenisCuti[]>(data.jenisCutiList ?? []);
	let errorMessage = $state<string | null>(data.error ?? null);

	let filterTahun = $state(data.filter.tahun);
	let filterJenisCutiId = $state(data.filter.jenisCutiId);
	let searchInput = $state(data.filter.search);

	// --- 2. SYNC SAAT DATA SERVER BERUBAH ---
	$effect(() => {
		listKuota = data.kuotaList.data ?? [];
		pagination = data.kuotaList.pagination;
		listJenisCuti = data.jenisCutiList ?? [];
		errorMessage = data.error ?? null;

		filterTahun = data.filter.tahun;
		filterJenisCutiId = data.filter.jenisCutiId;
		searchInput = data.filter.search;
	});

	// --- 3. STATE MODAL EDIT ---
	let isModalOpen = $state(false);
	let isSubmitting = $state(false);
	let editingKuota = $state<KuotaCuti | null>(null);

	let formKuotaAwal = $state(0);
	let formCarryOverN1 = $state(0);
	let formCarryOverN2 = $state(0);
	let formTerpakai = $state(0);
	let formError = $state('');

	// --- 4. STATE MODAL CARRY OVER ---
	let isCarryOverModalOpen = $state(false);
	let carryOverTahun = $state(new Date().getFullYear());
	let isCarryOverRunning = $state(false);
	let carryOverResult = $state<string | null>(null);

	// --- 5. DEBOUNCE TIMER ---
	// ✅ Debounce untuk search (400ms)
	let debounceSearchTimer: ReturnType<typeof setTimeout>;

	// ✅ Debounce untuk tahun (600ms) — lebih lambat karena input number
	let debounceTahunTimer: ReturnType<typeof setTimeout>;

	// --- 6. SEARCH DEBOUNCE ---
	$effect(() => {
		const trimmed = searchInput.trim();
		if (trimmed === (data.filter.search ?? '')) return;

		clearTimeout(debounceSearchTimer);
		debounceSearchTimer = setTimeout(() => {
			applyFilter({ search: trimmed, page: 1 });
		}, 400);

		return () => clearTimeout(debounceSearchTimer);
	});

	// --- 7. FILTER & PAGINATION ---
	function applyFilter(overrides: Record<string, any> = {}) {
		const params = new URLSearchParams({
			tahun: String(overrides.tahun ?? filterTahun),
			jenis_cuti_id: String(overrides.jenisCutiId ?? filterJenisCutiId),
			search: overrides.search ?? searchInput,
			page: String(overrides.page ?? 1),
			limit: String(pagination.limit)
		});
		goto(`/kuota-cuti?${params}`, { invalidateAll: true, keepFocus: true });
	}

	// ✅ Debounced applyFilter untuk input tahun
	function handleTahunInput() {
		clearTimeout(debounceTahunTimer);
		debounceTahunTimer = setTimeout(() => {
			applyFilter({ tahun: filterTahun, page: 1 });
		}, 600);
	}

	function resetSearch() {
		searchInput = '';
	}

	function goToPage(page: number) {
		if (page < 1 || page > pagination.total_pages) return;
		applyFilter({ page });
	}

	// --- 8. MODAL EDIT ---
	function openEdit(kuota: KuotaCuti) {
		editingKuota = kuota;
		formKuotaAwal = kuota.kuota_awal;
		formCarryOverN1 = kuota.carry_over_n1;
		formCarryOverN2 = kuota.carry_over_n2;
		formTerpakai = kuota.terpakai;
		formError = '';
		isModalOpen = true;
	}

	function closeModal() {
		isModalOpen = false;
		editingKuota = null;
		formError = '';
	}

	async function handleSubmit(event: Event) {
		event.preventDefault();
		if (isSubmitting || !editingKuota) return;

		isSubmitting = true;
		formError = '';

		try {
			const updated = await kuotaCutiService.update(editingKuota.id, {
				kuota_awal: formKuotaAwal,
				carry_over_n1: formCarryOverN1,
				carry_over_n2: formCarryOverN2,
				terpakai: formTerpakai
			});

			const idx = listKuota.findIndex((k) => k.id === updated.id);
			if (idx !== -1) listKuota[idx] = updated;

			closeModal();
		} catch (error: any) {
			formError = error.message || 'Terjadi kesalahan saat menyimpan data.';
		} finally {
			isSubmitting = false;
		}
	}

	// --- 9. MODAL CARRY OVER ---
	function openCarryOverModal() {
		carryOverTahun = new Date().getFullYear() + 1;
		carryOverResult = null;
		isCarryOverModalOpen = true;
	}

	function closeCarryOverModal() {
		isCarryOverModalOpen = false;
		carryOverResult = null;
	}

	async function handleCarryOver() {
		if (isCarryOverRunning) return;

		isCarryOverRunning = true;
		carryOverResult = null;

		try {
			const res = await kuotaCutiService.triggerCarryOver(carryOverTahun);
			carryOverResult = `Berhasil carry over untuk ${res.jumlah_pegawai} pegawai (tahun ${res.tahun}).`;
		} catch (error: any) {
			carryOverResult = `Gagal: ${error.message}`;
		} finally {
			isCarryOverRunning = false;
		}
	}

	// --- 10. HELPER: BADGE KATEGORI ---
	function kategoriBadgeClass(kategori: string): string {
		switch (kategori) {
			case 'PNS':
				return 'bg-blue-100 text-blue-800';
			case 'PPPK':
				return 'bg-green-100 text-green-800';
			case 'PJLP':
				return 'bg-gray-100 text-gray-800';
			default:
				return 'bg-gray-100 text-gray-800';
		}
	}
</script>

<div class="mx-auto max-w-7xl p-4 md:p-6">
	<!-- Header -->
	<div class="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
		<div>
			<h1 data-testid="kuota-cuti-heading" class="text-2xl font-bold text-gray-800">
				Kuota Cuti Pegawai
			</h1>
			<p class="mt-1 text-sm text-gray-500">Tracking kuota cuti per pegawai per tahun</p>
		</div>

		<div class="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
			<!-- Tombol Import/Export -->
			<a
				data-testid="link-import-export"
				href="/kuota-cuti/import-export"
				class="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4
                       py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 sm:w-auto"
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					class="h-4 w-4"
					fill="none"
					viewBox="0 0 24 24"
					stroke="currentColor"
					stroke-width="2"
				>
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
					/>
				</svg>
				Import / Export
			</a>

			<button
				data-testid="btn-trigger-carry-over"
				onclick={openCarryOverModal}
				class="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-amber-700 sm:w-auto"
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					class="h-4 w-4"
					fill="none"
					viewBox="0 0 24 24"
					stroke="currentColor"
					stroke-width="2"
				>
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
					/>
				</svg>
				Trigger Carry Over
			</button>
		</div>
	</div>

	<!-- Filter -->
	<div class="mb-4 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
		<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
			<!-- Tahun -->
			<div>
				<label for="filter-tahun" class="mb-1 block text-xs font-medium text-gray-500">
					Tahun
				</label>
				<input
					id="filter-tahun"
					data-testid="filter-tahun"
					type="number"
					bind:value={filterTahun}
					oninput={handleTahunInput}
					class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none
                           focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
				/>
			</div>

			<!-- Jenis Cuti -->
			<div>
				<label for="filter-jenis-cuti" class="mb-1 block text-xs font-medium text-gray-500">
					Jenis Cuti
				</label>
				<select
					id="filter-jenis-cuti"
					bind:value={filterJenisCutiId}
					onchange={() => applyFilter()}
					class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none
                           focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
				>
					<option value={0}>Semua</option>
					{#each listJenisCuti as jc}
						<option value={jc.id}>{jc.nama}</option>
					{/each}
				</select>
			</div>

			<!-- Search -->
			<div class="lg:col-span-2">
				<label for="filter-search" class="mb-1 block text-xs font-medium text-gray-500">
					Cari
				</label>
				<div class="relative">
					<input
						id="filter-search"
						type="text"
						bind:value={searchInput}
						placeholder="Cari nama atau NIP..."
						class="w-full rounded-lg border border-gray-300 py-2 pr-9 pl-9 text-sm outline-none
                               focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
					/>
					<svg
						xmlns="http://www.w3.org/2000/svg"
						class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
						fill="none"
						viewBox="0 0 24 24"
						stroke="currentColor"
						stroke-width="2"
					>
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
						/>
					</svg>
					{#if searchInput}
						<button
							type="button"
							onclick={resetSearch}
							class="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600"
							aria-label="Hapus pencarian"
						>
							<svg
								xmlns="http://www.w3.org/2000/svg"
								class="h-4 w-4"
								fill="none"
								viewBox="0 0 24 24"
								stroke="currentColor"
								stroke-width="2.5"
							>
								<path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
							</svg>
						</button>
					{/if}
				</div>
			</div>
		</div>
	</div>

	<!-- Alert Error -->
	{#if errorMessage}
		<div
			class="mb-6 flex items-center justify-between rounded-r-md border-l-4 border-red-500 bg-red-50 p-4"
		>
			<p class="text-sm text-red-700">{errorMessage}</p>
			<button
				onclick={() => (errorMessage = null)}
				aria-label="Tutup error"
				class="text-red-500 transition-colors hover:text-red-700"
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					class="h-4 w-4"
					fill="none"
					viewBox="0 0 24 24"
					stroke="currentColor"
				>
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						stroke-width="2"
						d="M6 18L18 6M6 6l12 12"
					/>
				</svg>
			</button>
		</div>
	{/if}

	<!-- Tabel -->
	<div class="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
		<div class="overflow-x-auto">
			<table data-testid="kuota-cuti-table" class="w-full min-w-[1000px] border-collapse text-left">
				<thead>
					<tr class="border-b border-gray-100 bg-gray-50">
						<th class="w-12 px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>No.</th
						>
						<th class="px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Nama</th
						>
						<th class="px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>NIP</th
						>
						<th class="w-20 px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Kategori</th
						>
						<th class="px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Jenis Cuti</th
						>
						<th
							class="w-16 px-4 py-3 text-center text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Thn</th
						>
						<th
							class="w-16 px-4 py-3 text-center text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Awal</th
						>
						<th
							class="w-16 px-4 py-3 text-center text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>N-1</th
						>
						<th
							class="w-16 px-4 py-3 text-center text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>N-2</th
						>
						<th
							class="w-20 px-4 py-3 text-center text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Terpakai</th
						>
						<th
							class="w-20 px-4 py-3 text-center text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Sisa</th
						>
						<th
							class="w-20 px-4 py-3 text-right text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Aksi</th
						>
					</tr>
				</thead>
				<tbody class="divide-y divide-gray-100">
					{#if listKuota.length === 0 && !errorMessage}
						<tr>
							<td colspan="12" class="py-8 text-center text-sm text-gray-400">
								Belum ada data kuota cuti.
							</td>
						</tr>
					{:else}
						{#each listKuota as k, index (k.id)}
							<tr class="transition-colors hover:bg-gray-50">
								<td class="px-4 py-3 text-sm text-gray-500">
									{(pagination.page - 1) * pagination.limit + index + 1}
								</td>
								<td class="px-4 py-3 text-sm font-medium text-gray-800">{k.nama_pegawai}</td>
								<td class="px-4 py-3 font-mono text-sm text-gray-600">{k.nip}</td>
								<td class="px-4 py-3">
									<span
										class="inline-flex rounded-full px-2 py-0.5 text-xs font-medium {kategoriBadgeClass(
											k.kategori_pegawai
										)}"
									>
										{k.kategori_pegawai}
									</span>
								</td>
								<td class="px-4 py-3 text-sm text-gray-700">{k.nama_jenis_cuti}</td>
								<td class="px-4 py-3 text-center text-sm text-gray-600">{k.tahun}</td>
								<td class="px-4 py-3 text-center text-sm font-medium text-gray-800"
									>{k.kuota_awal}</td
								>
								<td class="px-4 py-3 text-center text-sm text-gray-600">{k.carry_over_n1}</td>
								<td class="px-4 py-3 text-center text-sm text-gray-600">{k.carry_over_n2}</td>
								<td class="px-4 py-3 text-center text-sm text-gray-600">{k.terpakai}</td>
								<td class="px-4 py-3 text-center">
									<span
										class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold
                                        {k.sisa > 6 ? 'bg-green-100 text-green-800' : ''}
                                        {k.sisa > 0 && k.sisa <= 6
											? 'bg-amber-100 text-amber-800'
											: ''}
                                        {k.sisa === 0 ? 'bg-red-100 text-red-800' : ''}
                                    "
									>
										{k.sisa}
									</span>
								</td>
								<td class="px-4 py-3 text-right">
									<button
										onclick={() => openEdit(k)}
										class="ml-auto flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-700"
									>
										<svg
											xmlns="http://www.w3.org/2000/svg"
											class="h-3.5 w-3.5"
											fill="none"
											viewBox="0 0 24 24"
											stroke="currentColor"
											stroke-width="2"
										>
											<path
												stroke-linecap="round"
												stroke-linejoin="round"
												d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
											/>
										</svg>
										Edit
									</button>
								</td>
							</tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>

		<!-- Pagination -->
		{#if pagination.total_pages > 1}
			<div
				class="flex flex-col items-center justify-between gap-3 border-t border-gray-100 px-6 py-4 sm:flex-row"
			>
				<p class="text-sm text-gray-500">
					Menampilkan {(pagination.page - 1) * pagination.limit + 1}–{Math.min(
						pagination.page * pagination.limit,
						pagination.total
					)} dari {pagination.total} data
				</p>
				<div class="flex items-center gap-2">
					<button
						onclick={() => goToPage(pagination.page - 1)}
						disabled={pagination.page <= 1}
						class="rounded-lg border border-gray-300 px-3 py-1.5 text-sm transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
					>
						Sebelumnya
					</button>
					<span class="px-3 py-1.5 text-sm font-medium text-gray-600">
						{pagination.page} / {pagination.total_pages}
					</span>
					<button
						onclick={() => goToPage(pagination.page + 1)}
						disabled={pagination.page >= pagination.total_pages}
						class="rounded-lg border border-gray-300 px-3 py-1.5 text-sm transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
					>
						Selanjutnya
					</button>
				</div>
			</div>
		{/if}
	</div>
</div>

<!-- ============================================== -->
<!-- MODAL EDIT KUOTA -->
<!-- ============================================== -->
<Modal isOpen={isModalOpen} title="Edit Kuota Cuti" onClose={closeModal} maxWidth="max-w-lg">
	{#if editingKuota}
		<form onsubmit={handleSubmit} class="space-y-4">
			<!-- Info Pegawai -->
			<div class="space-y-2 rounded-lg border border-gray-100 bg-gray-50 p-4">
				<div class="flex justify-between text-sm">
					<span class="text-gray-500">Pegawai</span>
					<span class="font-medium text-gray-800">{editingKuota.nama_pegawai}</span>
				</div>
				<div class="flex justify-between text-sm">
					<span class="text-gray-500">NIP</span>
					<span class="font-mono text-gray-700">{editingKuota.nip}</span>
				</div>
				<div class="flex justify-between text-sm">
					<span class="text-gray-500">Jenis Cuti</span>
					<span class="font-medium text-gray-800">{editingKuota.nama_jenis_cuti}</span>
				</div>
				<div class="flex justify-between text-sm">
					<span class="text-gray-500">Tahun</span>
					<span class="font-medium text-gray-800">{editingKuota.tahun}</span>
				</div>
			</div>

			<!-- Kuota Awal -->
			<div>
				<label for="edit-kuota-awal" class="mb-1 block text-sm font-medium text-gray-700">
					Kuota Awal
				</label>
				<input
					id="edit-kuota-awal"
					type="number"
					bind:value={formKuotaAwal}
					min="0"
					class="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none
                           focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
				/>
			</div>

			<!-- Carry Over N-1 -->
			<div>
				<label for="edit-carry-n1" class="mb-1 block text-sm font-medium text-gray-700">
					Carry Over N-1 (maks 6)
				</label>
				<input
					id="edit-carry-n1"
					type="number"
					bind:value={formCarryOverN1}
					min="0"
					max="6"
					class="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none
                           focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
				/>
			</div>

			<!-- Carry Over N-2 -->
			<div>
				<label for="edit-carry-n2" class="mb-1 block text-sm font-medium text-gray-700">
					Carry Over N-2 (maks 6)
				</label>
				<input
					id="edit-carry-n2"
					type="number"
					bind:value={formCarryOverN2}
					min="0"
					max="6"
					class="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none
                           focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
				/>
			</div>

			<!-- Terpakai -->
			<div>
				<label for="edit-terpakai" class="mb-1 block text-sm font-medium text-gray-700">
					Terpakai
				</label>
				<input
					id="edit-terpakai"
					type="number"
					bind:value={formTerpakai}
					min="0"
					class="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none
                           focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
				/>
			</div>

			<!-- Preview Sisa -->
			<div class="rounded-lg border border-blue-100 bg-blue-50 p-3">
				<div class="flex items-center justify-between">
					<span class="text-sm font-medium text-blue-700">Sisa Kuota:</span>
					<span class="text-lg font-bold text-blue-800">
						{formKuotaAwal + formCarryOverN1 + formCarryOverN2 - formTerpakai}
					</span>
				</div>
			</div>

			<!-- Warning Override -->
			<div class="rounded-r-md border-l-4 border-amber-500 bg-amber-50 p-3">
				<p class="text-xs text-amber-700">
					Perubahan manual akan ditandai sebagai override. Gunakan dengan hati-hati.
				</p>
			</div>

			<!-- Error -->
			{#if formError}
				<p class="text-sm text-red-500">{formError}</p>
			{/if}

			<!-- Tombol -->
			<div class="flex justify-end space-x-3 border-t border-gray-100 pt-4">
				<button
					type="button"
					onclick={closeModal}
					class="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
				>
					Batal
				</button>
				<button
					type="submit"
					disabled={isSubmitting}
					class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors
                           hover:enabled:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
				>
					{isSubmitting ? 'Menyimpan...' : 'Simpan'}
				</button>
			</div>
		</form>
	{/if}
</Modal>

<!-- ============================================== -->
<!-- MODAL TRIGGER CARRY OVER -->
<!-- ============================================== -->
<Modal
	isOpen={isCarryOverModalOpen}
	title="Trigger Carry Over"
	onClose={closeCarryOverModal}
	maxWidth="max-w-md"
>
	<div class="space-y-4">
		<p class="text-sm text-gray-600">
			Carry over akan menghitung sisa cuti tahunan dari tahun sebelumnya dan menambahkannya ke kuota
			tahun baru (maksimal 6 hari per tahun).
		</p>

		<div>
			<label for="carry-over-tahun" class="mb-1 block text-sm font-medium text-gray-700">
				Tahun Baru
			</label>
			<input
				id="carry-over-tahun"
				data-testid="carry-over-tahun"
				type="number"
				bind:value={carryOverTahun}
				min="2000"
				max="2100"
				class="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none
                       focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
			/>
		</div>

		{#if carryOverResult}
			<div class="rounded-r-md border-l-4 border-blue-500 bg-blue-50 p-3">
				<p class="text-sm text-blue-700">{carryOverResult}</p>
			</div>
		{/if}

		<div class="flex justify-end space-x-3 border-t border-gray-100 pt-4">
			<button
				type="button"
				onclick={closeCarryOverModal}
				class="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
			>
				Tutup
			</button>
			<button
				type="button"
				onclick={handleCarryOver}
				disabled={isCarryOverRunning}
				class="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white transition-colors
                       hover:enabled:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
			>
				{isCarryOverRunning ? 'Menjalankan...' : 'Jalankan Carry Over'}
			</button>
		</div>
	</div>
</Modal>

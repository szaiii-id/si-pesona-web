<script lang="ts">
	import { user } from '$lib/stores/authStore';
	import { confirmDialog } from '$lib/stores/confirm.svelte';
	import { suratTugasService } from '$lib/services/suratTugasService';
	import { formatTanggalPendek } from '$lib/utils/tanggal';
	import type { SuratTugas, SuratTugasListResponse } from '$lib/types/suratTugas';

	const PAGE_SIZE = 10;
	const isOperator = $derived($user?.role === 'admin' || $user?.role === 'operator');
	const isPegawai = $derived($user?.role === 'pegawai');

	let items = $state.raw<SuratTugas[]>([]);
	let pagination = $state.raw<SuratTugasListResponse['pagination'] | null>(null);
	let loading = $state(false);
	let loadingMore = $state(false);
	let exporting = $state(false);
	let deletingId = $state<number | null>(null);
	let errorMessage = $state<string | null>(null);
	let successMessage = $state<string | null>(null);
	let requestSeq = 0;

	let searchInput = $state('');
	let searchQuery = $state('');
	let tahunInput = $state('');
	let tahunQuery = $state('');
	let reloadKey = $state(0);

	$effect(() => {
		const value = searchInput.trim();
		const timer = setTimeout(() => (searchQuery = value), 300);
		return () => clearTimeout(timer);
	});

	$effect(() => {
		const raw = tahunInput.trim();
		const timer = setTimeout(() => {
			if (raw === '') tahunQuery = '';
			else if (/^\d{4}$/.test(raw)) tahunQuery = raw;
		}, 300);
		return () => clearTimeout(timer);
	});

	$effect(() => {
		const q = searchQuery;
		const tahun = tahunQuery ? Number(tahunQuery) : undefined;
		void reloadKey;
		const seq = ++requestSeq;
		loading = true;
		errorMessage = null;
		suratTugasService
			.getAll({ tahun, q: q || undefined, page: 1, limit: PAGE_SIZE })
			.then((res) => {
				if (seq !== requestSeq) return;
				items = res.data;
				pagination = res.pagination;
			})
			.catch((err: unknown) => {
				if (seq !== requestSeq) return;
				items = [];
				pagination = null;
				errorMessage = err instanceof Error ? err.message : 'Gagal memuat daftar SPT.';
			})
			.finally(() => {
				if (seq === requestSeq) loading = false;
			});
	});

	async function loadMore() {
		if (!pagination || loadingMore || items.length >= pagination.total) return;
		const seq = requestSeq;
		loadingMore = true;
		try {
			const res = await suratTugasService.getAll({
				tahun: tahunQuery ? Number(tahunQuery) : undefined,
				q: searchQuery || undefined,
				page: pagination.page + 1,
				limit: PAGE_SIZE
			});
			if (seq !== requestSeq) return;
			items = [...items, ...res.data];
			pagination = res.pagination;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal memuat data berikutnya.';
		} finally {
			loadingMore = false;
		}
	}

	async function handleExport() {
		if (exporting) return;
		exporting = true;
		errorMessage = null;
		successMessage = null;
		try {
			await suratTugasService.exportExcel({
				tahun: tahunQuery ? Number(tahunQuery) : new Date().getFullYear(),
				q: searchQuery || undefined
			});
			successMessage = 'Export Excel SPT berhasil diunduh.';
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal export Excel SPT.';
		} finally {
			exporting = false;
		}
	}

	async function handleDelete(item: SuratTugas) {
		if (deletingId !== null) return;
		const ok = await confirmDialog.show(
			'Hapus Surat Perintah Tugas',
			`Hapus SPT "${item.perihal}"${item.nomor_surat ? ` (${item.nomor_surat})` : ''}?`
		);
		if (!ok) return;
		deletingId = item.id;
		errorMessage = null;
		successMessage = null;
		try {
			await suratTugasService.delete(item.id);
			successMessage = 'Surat Perintah Tugas berhasil dihapus.';
			reloadKey += 1;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal menghapus SPT.';
		} finally {
			deletingId = null;
		}
	}

	function namaPeserta(item: SuratTugas): string {
		const names = item.peserta.map((p) => p.nama).filter(Boolean);
		if (names.length === 0) return '-';
		if (names.length === 1) return names[0];
		return `${names[0]} +${names.length - 1} lainnya`;
	}
</script>

<div class="mx-auto max-w-6xl p-4 md:p-6" data-testid="surat-tugas-board">
	<div class="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
		<div>
			<h1 class="text-2xl font-bold text-gray-800">Surat Perintah Tugas</h1>
			<p class="mt-1 text-sm text-gray-500">
				Kelola Surat Perintah Tugas, cetak Word/PDF, dan export register Excel.
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			<button
				type="button"
				onclick={handleExport}
				disabled={exporting}
				class="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
			>
				{exporting ? 'Mengekspor...' : 'Export Excel (.xlsx)'}
			</button>
			{#if isOperator || isPegawai}
				<a
					href="/surat-tugas/tambah"
					class="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
				>
					<svg
						xmlns="http://www.w3.org/2000/svg"
						class="h-4 w-4"
						fill="none"
						viewBox="0 0 24 24"
						stroke="currentColor"
						stroke-width="2"
					>
						<path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
					</svg>
					Tambah SPT
				</a>
			{/if}
		</div>
	</div>

	<div class="mb-4 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
		<div class="grid grid-cols-1 gap-3 md:grid-cols-3">
			<input
				type="search"
				bind:value={searchInput}
				placeholder="Cari nomor, perihal, tujuan, peserta, atau pengaju..."
				aria-label="Cari SPT"
				class="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none md:col-span-2"
			/>
			<input
				type="number"
				min="1900"
				max="2200"
				step="1"
				value={tahunInput}
				oninput={(event) => (tahunInput = event.currentTarget.value)}
				placeholder="Filter tahun (cth: 2026)"
				aria-label="Filter tahun SPT"
				class="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			/>
		</div>
		{#if pagination && !loading}
			<p class="mt-2 text-xs text-gray-500">
				Menampilkan {items.length} dari {pagination.total} SPT
			</p>
		{/if}
	</div>

	{#if errorMessage}
		<div
			class="mb-4 rounded-lg border-l-4 border-red-500 bg-red-50 p-4 text-sm text-red-700"
			role="alert"
		>
			{errorMessage}
		</div>
	{/if}
	{#if successMessage}
		<div
			class="mb-4 rounded-lg border-l-4 border-emerald-500 bg-emerald-50 p-4 text-sm text-emerald-700"
		>
			{successMessage}
		</div>
	{/if}

	{#if loading}
		<div
			class="rounded-xl border border-gray-100 bg-white p-12 text-center text-sm text-gray-500 shadow-sm"
		>
			Memuat daftar Surat Perintah Tugas...
		</div>
	{:else if items.length === 0}
		<div class="rounded-xl border border-gray-100 bg-white p-12 text-center shadow-sm">
			<p class="text-sm text-gray-500">
				{#if searchQuery || tahunQuery}
					Tidak ada SPT yang cocok dengan filter.
				{:else}
					Belum ada Surat Perintah Tugas.
				{/if}
			</p>
		</div>
	{:else}
		<div class="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
			<div class="overflow-x-auto">
				<table class="w-full text-sm">
					<thead class="bg-gray-50">
						<tr>
							<th class="px-4 py-3 text-left font-medium text-gray-500">No SPT</th>
							<th class="px-4 py-3 text-left font-medium text-gray-500">Perihal</th>
							<th class="px-4 py-3 text-left font-medium text-gray-500">Tanggal Surat</th>
							<th class="px-4 py-3 text-left font-medium text-gray-500">Tujuan</th>
							<th class="px-4 py-3 text-left font-medium text-gray-500">Peserta</th>
							<th class="px-4 py-3 text-right font-medium text-gray-500">Aksi</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-gray-100">
						{#each items as item (item.id)}
							<tr class="align-top transition-colors hover:bg-gray-50">
								<td class="px-4 py-3 whitespace-nowrap">
									{#if item.nomor_surat}
										<span class="font-medium text-gray-800">{item.nomor_surat}</span>
									{:else}
										<span class="text-gray-400">Belum bernomor</span>
									{/if}
									{#if item.nomor_urut}
										<span class="mt-0.5 block text-xs text-gray-500">Urut {item.nomor_urut}</span>
									{/if}
								</td>
								<td class="max-w-xs px-4 py-3">
									<p class="font-medium text-gray-800">{item.perihal}</p>
									<p class="mt-0.5 line-clamp-2 text-xs text-gray-500">{item.untuk}</p>
								</td>
								<td class="px-4 py-3 whitespace-nowrap text-gray-700">
									{formatTanggalPendek(item.tanggal_surat)}
									<span class="mt-0.5 block text-xs text-gray-500">
										{formatTanggalPendek(item.tanggal_mulai)} s.d.
										{formatTanggalPendek(item.tanggal_selesai)}
									</span>
								</td>
								<td class="px-4 py-3 text-gray-700">{item.tujuan_daerah}</td>
								<td class="max-w-xs px-4 py-3 text-gray-700">
									{namaPeserta(item)}
								</td>
								<td class="px-4 py-3">
									<div class="flex flex-wrap justify-end gap-1.5">
										<a
											href={`/surat-tugas/${item.id}`}
											class="rounded-md bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
										>
											Detail
										</a>
										{#if isOperator}
											<a
												href={`/surat-tugas/${item.id}/edit`}
												class="rounded-md bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-100"
											>
												Edit
											</a>
											<button
												type="button"
												onclick={() => handleDelete(item)}
												disabled={deletingId === item.id}
												class="rounded-md bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
											>
												{deletingId === item.id ? 'Menghapus...' : 'Hapus'}
											</button>
										{/if}
									</div>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
		{#if pagination && items.length < pagination.total}
			<div class="mt-6 flex justify-center">
				<button
					type="button"
					onclick={loadMore}
					disabled={loadingMore}
					class="rounded-full border border-gray-200 bg-white px-6 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition-colors hover:bg-gray-50 disabled:opacity-50"
				>
					{loadingMore ? 'Memuat...' : 'Tampilkan Lebih Banyak'}
				</button>
			</div>
		{/if}
	{/if}
</div>

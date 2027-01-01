<script lang="ts">
	import { user } from '$lib/stores/authStore';
	import { sppdService } from '$lib/services/sppdService';
	import type { Sppd, SppdListResponse } from '$lib/types/sppd';
	import { formatNIPIndo } from '$lib/utils/suratTugas';
	import { formatTanggalPendek } from '$lib/utils/tanggal';

	const PAGE_SIZE = 10;
	const isOperator = $derived($user?.role === 'admin' || $user?.role === 'operator');
	const isPegawai = $derived($user?.role === 'pegawai');
	const canExport = $derived(isOperator || $user?.role === 'pimpinan');

	let items = $state.raw<Sppd[]>([]);
	let pagination = $state.raw<SppdListResponse['pagination'] | null>(null);
	let loading = $state(false);
	let exporting = $state(false);
	let errorMessage = $state<string | null>(null);
	let successMessage = $state<string | null>(null);

	let tahunInput = $state(String(new Date().getFullYear()));
	let bulanInput = $state('');
	let statusInput = $state('');
	let qInput = $state('');
	let includeBatal = $state(true);
	let page = $state(1);
	let reloadKey = $state(0);
	let requestSeq = 0;

	$effect(() => {
		void reloadKey;
		const seq = ++requestSeq;
		loading = true;
		errorMessage = null;
		sppdService
			.list({
				tahun: tahunInput.trim() || undefined,
				bulan: bulanInput.trim() || undefined,
				status: statusInput.trim() || undefined,
				q: qInput.trim() || undefined,
				page,
				limit: PAGE_SIZE
			})
			.then((res) => {
				if (seq !== requestSeq) return;
				items = res.data;
				pagination = res.pagination;
			})
			.catch((err: unknown) => {
				if (seq !== requestSeq) return;
				items = [];
				pagination = null;
				errorMessage = err instanceof Error ? err.message : 'Gagal memuat daftar SPPD.';
			})
			.finally(() => {
				if (seq === requestSeq) loading = false;
			});
	});

	function applyFilter(event: Event) {
		event.preventDefault();
		page = 1;
		reloadKey += 1;
	}

	function goPage(next: number) {
		page = next;
		reloadKey += 1;
	}

	async function handleExport() {
		if (exporting) return;
		exporting = true;
		errorMessage = null;
		successMessage = null;
		const tahun = Number(tahunInput.trim()) || new Date().getFullYear();
		try {
			await sppdService.exportExcel(tahun, includeBatal);
			successMessage = `Export Excel SPPD_${tahun}.xlsx berhasil diunduh.`;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal export Excel SPPD.';
		} finally {
			exporting = false;
		}
	}

	function statusBadge(status: string): string {
		if (status === 'terbit') return 'bg-emerald-100 text-emerald-700';
		if (status === 'selesai') return 'bg-blue-100 text-blue-700';
		if (status === 'batal') return 'bg-red-100 text-red-700';
		return 'bg-amber-100 text-amber-700';
	}
</script>

<svelte:head>
	<title>SPPD — SI-PESONA</title>
</svelte:head>

<div class="mx-auto max-w-7xl p-4 md:p-6" data-testid="sppd-board">
	<div class="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
		<div>
			<h1 class="text-2xl font-bold text-gray-800">Surat Perintah Perjalanan Dinas</h1>
			<p class="mt-1 text-sm text-gray-500">Kelola SPPD, cetak Word/PDF, dan export Excel SPPD.</p>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			{#if canExport}
				<label class="flex items-center gap-2 text-xs text-gray-600">
					<input type="checkbox" bind:checked={includeBatal} />
					Sertakan batal
				</label>
				<button
					type="button"
					onclick={handleExport}
					disabled={exporting}
					class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
				>
					{exporting ? 'Mengekspor...' : 'Export Excel SPPD'}
				</button>
			{/if}
			{#if isOperator || isPegawai}
				<a
					href="/sppd/tambah"
					class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
				>
					Tambah SPPD
				</a>
			{/if}
		</div>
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

	<form
		onsubmit={applyFilter}
		class="mb-4 grid grid-cols-1 gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm md:grid-cols-6"
	>
		<div>
			<label for="sppd_filter_tahun" class="mb-1 block text-xs font-medium text-gray-500"
				>Tahun</label
			>
			<input
				id="sppd_filter_tahun"
				type="number"
				min="1900"
				max="2200"
				bind:value={tahunInput}
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
			/>
		</div>
		<div>
			<label for="sppd_filter_bulan" class="mb-1 block text-xs font-medium text-gray-500"
				>Bulan</label
			>
			<input
				id="sppd_filter_bulan"
				type="text"
				bind:value={bulanInput}
				placeholder="1-12"
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
			/>
		</div>
		<div>
			<label for="sppd_filter_status" class="mb-1 block text-xs font-medium text-gray-500"
				>Status</label
			>
			<input
				id="sppd_filter_status"
				type="text"
				bind:value={statusInput}
				placeholder="draft/terbit/selesai/batal"
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
			/>
		</div>
		<div class="md:col-span-2">
			<label for="sppd_filter_q" class="mb-1 block text-xs font-medium text-gray-500"
				>Pencarian</label
			>
			<input
				id="sppd_filter_q"
				type="search"
				bind:value={qInput}
				placeholder="Nomor, perihal, pegawai, tujuan..."
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
			/>
		</div>
		<div class="flex items-end">
			<button
				type="submit"
				class="w-full rounded-lg bg-gray-800 px-4 py-2 text-sm font-medium text-white hover:bg-gray-900"
			>
				Terapkan Filter
			</button>
		</div>
	</form>

	<div class="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
		<div class="overflow-x-auto">
			<table class="w-full text-sm">
				<thead class="bg-gray-50">
					<tr>
						<th class="px-4 py-3 text-left font-medium whitespace-nowrap text-gray-500">NO SPPD</th>
						<th class="px-4 py-3 text-left font-medium text-gray-500">PEGAWAI</th>
						<th class="px-4 py-3 text-left font-medium text-gray-500">PERIHAL</th>
						<th class="px-4 py-3 text-left font-medium text-gray-500">TUJUAN</th>
						<th class="px-4 py-3 text-left font-medium text-gray-500">TANGGAL PERJALANAN</th>
						<th class="px-4 py-3 text-left font-medium text-gray-500">STATUS</th>
						<th class="px-4 py-3 text-right font-medium text-gray-500">AKSI</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-gray-100">
					{#if loading}
						<tr>
							<td colspan="7" class="px-4 py-10 text-center text-gray-500">Memuat data...</td>
						</tr>
					{:else if items.length === 0}
						<tr>
							<td colspan="7" class="px-4 py-10 text-center text-gray-400">Belum ada data SPPD.</td>
						</tr>
					{:else}
						{#each items as item (item.id)}
							<tr class={item.status === 'batal' ? 'bg-gray-50 text-gray-500' : 'hover:bg-gray-50'}>
								<td class="px-4 py-3 font-medium whitespace-nowrap text-gray-800">
									<div>{item.nomor_lengkap || '-'}</div>
									<div class="text-xs text-gray-400">
										{formatTanggalPendek(item.tanggal_dikeluarkan)}
									</div>
								</td>
								<td class="px-4 py-3 text-gray-800">
									<div class="font-medium">{item.pegawai_nama}</div>
									<div class="font-mono text-xs text-gray-400">
										{item.pegawai_label_identitas}
										{formatNIPIndo(item.pegawai_nomor_identitas)}
									</div>
								</td>
								<td class="px-4 py-3 text-gray-700">{item.perihal || '-'}</td>
								<td class="px-4 py-3 text-gray-700">{item.tempat_tujuan || '-'}</td>
								<td class="px-4 py-3 whitespace-nowrap text-gray-700">
									{formatTanggalPendek(item.tanggal_berangkat)}
									{#if item.tanggal_kembali && item.tanggal_kembali !== item.tanggal_berangkat}
										- {formatTanggalPendek(item.tanggal_kembali)}
									{/if}
								</td>
								<td class="px-4 py-3">
									<span class="rounded-full px-2 py-1 text-xs {statusBadge(item.status)}">
										{item.status}
									</span>
								</td>
								<td class="px-4 py-3 text-right">
									<a
										href={`/sppd/${item.id}`}
										class="rounded-md bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
										>Detail</a
									>
									{#if isOperator && item.status !== 'batal'}
										<a
											href={`/sppd/${item.id}/edit`}
											class="ml-1 rounded-md bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-100"
											>Edit</a
										>
									{/if}
								</td>
							</tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</div>

	{#if pagination && pagination.total_pages > 1}
		<div class="mt-4 flex items-center justify-between text-sm text-gray-600">
			<span>Halaman {pagination.page} dari {pagination.total_pages} ({pagination.total} data)</span>
			<div class="flex gap-2">
				<button
					type="button"
					disabled={pagination.page <= 1}
					onclick={() => goPage(pagination!.page - 1)}
					class="rounded-lg border border-gray-200 px-3 py-1.5 disabled:opacity-40"
					>Sebelumnya</button
				>
				<button
					type="button"
					disabled={pagination.page >= pagination.total_pages}
					onclick={() => goPage(pagination!.page + 1)}
					class="rounded-lg border border-gray-200 px-3 py-1.5 disabled:opacity-40"
					>Berikutnya</button
				>
			</div>
		</div>
	{/if}
</div>

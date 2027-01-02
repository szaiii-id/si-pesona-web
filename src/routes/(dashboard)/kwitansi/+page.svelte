<script lang="ts">
	import { user } from '$lib/stores/authStore';
	import { kwitansiService } from '$lib/services/kwitansiService';
	import { laporanKeuanganService } from '$lib/services/laporanKeuanganService';
	import type { Kwitansi, KwitansiListResponse } from '$lib/types/kwitansi';

	const PAGE_SIZE = 10;
	const currentYearWita = new Date()
		.toLocaleDateString('en-CA', { timeZone: 'Asia/Makassar' })
		.slice(0, 4);
	const isOperator = $derived($user?.role === 'admin' || $user?.role === 'operator');
	const canExport = $derived(isOperator || $user?.role === 'pimpinan');

	let items = $state.raw<Kwitansi[]>([]);
	let pagination = $state.raw<KwitansiListResponse['pagination'] | null>(null);
	let loading = $state(false);
	let errorMessage = $state<string | null>(null);
	let successMessage = $state<string | null>(null);
	let exporting = $state(false);
	let exportTahun = $state(currentYearWita);
	let includeBatalExport = $state(true);
	let bukuTahun = $state(currentYearWita);
	let includeBatalBukuExport = $state(false);
	let tahunInput = $state(String(new Date().getFullYear()));
	let statusInput = $state('');
	let qInput = $state('');
	let page = $state(1);
	let reloadKey = $state(0);
	let requestSeq = 0;

	$effect(() => {
		void reloadKey;
		const seq = ++requestSeq;
		loading = true;
		errorMessage = null;
		kwitansiService
			.list({
				tahun: tahunInput.trim() || undefined,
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
				errorMessage = err instanceof Error ? err.message : 'Gagal memuat daftar kwitansi.';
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

	function statusBadge(status: string): string {
		if (status === 'lunas') return 'bg-emerald-100 text-emerald-700';
		if (status === 'disetujui_pa') return 'bg-blue-100 text-blue-700';
		if (status === 'verifikasi_ppk') return 'bg-amber-100 text-amber-700';
		if (status === 'batal') return 'bg-red-100 text-red-700';
		return 'bg-gray-100 text-gray-700';
	}

	function formatRupiah(n: number): string {
		return `Rp ${new Intl.NumberFormat('id-ID').format(n)}`;
	}

	async function handleExportBuku() {
		if (exporting) return;
		exporting = true;
		errorMessage = null;
		successMessage = null;
		try {
			const tahun = Number(bukuTahun);
			if (!Number.isInteger(tahun) || tahun < 1900 || tahun > 2200) {
				throw new Error('Tahun export harus antara 1900 dan 2200.');
			}
			await laporanKeuanganService.exportBukuPengeluaranSPD({
				tahun,
				includeBatal: includeBatalBukuExport
			});
			successMessage = `Export Buku Pengeluaran SPD ${tahun} berhasil diunduh.`;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal export Buku Pengeluaran SPD.';
		} finally {
			exporting = false;
		}
	}

	async function handleExportRekap() {
		if (exporting) return;
		exporting = true;
		errorMessage = null;
		successMessage = null;
		try {
			const tahun = Number(exportTahun);
			if (!Number.isInteger(tahun) || tahun < 1900 || tahun > 2200) {
				throw new Error('Tahun export harus antara 1900 dan 2200.');
			}
			await laporanKeuanganService.exportRekapRincianBiaya({
				tahun,
				includeBatal: includeBatalExport,
				includePending: false
			});
			successMessage = `Export Rekap Rincian Biaya ${tahun} berhasil diunduh.`;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal export Rekap Rincian Biaya.';
		} finally {
			exporting = false;
		}
	}
</script>

<svelte:head>
	<title>Kwitansi &amp; Pengeluaran SPD — SI-PESONA</title>
</svelte:head>

<div class="mx-auto max-w-7xl p-4 md:p-6" data-testid="kwitansi-board">
	<div class="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
		<div>
			<h1 class="text-2xl font-bold text-gray-800">Kwitansi &amp; Pengeluaran SPD</h1>
			<p class="mt-1 text-sm text-gray-500">
				Kelola kwitansi hibrid dari rincian biaya SPPD atau input mandiri.
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			{#if canExport}
				<label class="flex items-center gap-2 text-xs text-gray-600">
					<span>Tahun</span>
					<input
						type="number"
						min="1900"
						max="2200"
						bind:value={exportTahun}
						aria-label="Tahun export Rekap Rincian Biaya"
						class="w-24 rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
					/>
				</label>
				<label class="flex items-center gap-1.5 text-xs text-gray-600">
					<input type="checkbox" bind:checked={includeBatalExport} />
					Sertakan batal
				</label>
				<button
					type="button"
					onclick={handleExportRekap}
					disabled={exporting}
					class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
				>
					{exporting ? 'Mengekspor...' : 'Export Rekap Rincian Biaya'}
				</button>
				<label class="flex items-center gap-2 text-xs text-gray-600">
					<span>Tahun Buku</span>
					<input
						type="number"
						min="1900"
						max="2200"
						bind:value={bukuTahun}
						aria-label="Tahun export Buku Pengeluaran SPD"
						class="w-24 rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
					/>
				</label>
				<label class="flex items-center gap-1.5 text-xs text-gray-600">
					<input type="checkbox" bind:checked={includeBatalBukuExport} />
					Sertakan batal
				</label>
				<button
					type="button"
					onclick={handleExportBuku}
					disabled={exporting}
					class="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
				>
					{exporting ? 'Mengekspor...' : 'Export Buku Pengeluaran SPD'}
				</button>
			{/if}
			{#if isOperator}
				<a
					href="/kwitansi/tambah"
					class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
					>Tambah Kwitansi</a
				>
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
		class="mb-4 grid grid-cols-1 gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm md:grid-cols-5"
	>
		<div>
			<label for="kwitansi_filter_tahun" class="mb-1 block text-xs font-medium text-gray-500"
				>Tahun</label
			>
			<input
				id="kwitansi_filter_tahun"
				type="number"
				min="1900"
				max="2200"
				bind:value={tahunInput}
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
			/>
		</div>
		<div>
			<label for="kwitansi_filter_status" class="mb-1 block text-xs font-medium text-gray-500"
				>Status</label
			>
			<input
				id="kwitansi_filter_status"
				type="text"
				bind:value={statusInput}
				placeholder="draft/verifikasi_ppk/disetujui_pa/lunas/batal"
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
			/>
		</div>
		<div class="md:col-span-2">
			<label for="kwitansi_filter_q" class="mb-1 block text-xs font-medium text-gray-500"
				>Pencarian</label
			>
			<input
				id="kwitansi_filter_q"
				type="search"
				bind:value={qInput}
				placeholder="No BKU, keperluan, penerima, rekening..."
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
			/>
		</div>
		<div class="flex items-end">
			<button
				type="submit"
				class="w-full rounded-lg bg-gray-800 px-4 py-2 text-sm font-medium text-white"
				>Terapkan Filter</button
			>
		</div>
	</form>

	<div class="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
		<div class="overflow-x-auto">
			<table class="w-full text-sm">
				<thead class="bg-gray-50">
					<tr>
						<th class="px-4 py-3 text-left font-medium text-gray-500">ID</th>
						<th class="px-4 py-3 text-left font-medium text-gray-500">NO. BKU / TANGGAL</th>
						<th class="px-4 py-3 text-left font-medium text-gray-500">PENERIMA</th>
						<th class="px-4 py-3 text-left font-medium text-gray-500">KEPERLUAN</th>
						<th class="px-4 py-3 text-left font-medium text-gray-500">JUMLAH</th>
						<th class="px-4 py-3 text-left font-medium text-gray-500">STATUS</th>
						<th class="px-4 py-3 text-right font-medium text-gray-500">AKSI</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-gray-100">
					{#if loading}
						<tr><td colspan="7" class="px-4 py-10 text-center text-gray-500">Memuat data...</td></tr
						>
					{:else if items.length === 0}
						<tr
							><td colspan="7" class="px-4 py-10 text-center text-gray-400">Belum ada kwitansi.</td
							></tr
						>
					{:else}
						{#each items as item (item.id)}
							<tr class={item.status === 'batal' ? 'bg-gray-50 text-gray-500' : 'hover:bg-gray-50'}>
								<td class="px-4 py-3 font-medium text-gray-800">#{item.id}</td>
								<td class="px-4 py-3">
									<div class="font-medium text-gray-800">{item.no_bku || '-'}</div>
									<div class="text-xs text-gray-400">
										{item.tanggal_bku || item.tanggal_kwitansi || '-'}
									</div>
								</td>
								<td class="px-4 py-3 text-gray-700">
									<div>{item.penerima_nama || '-'}</div>
									<div class="text-xs text-gray-400">
										{item.penerima_label_identitas}
										{item.penerima_nomor_identitas}
									</div>
								</td>
								<td class="px-4 py-3 text-gray-700">{item.keperluan || '-'}</td>
								<td class="px-4 py-3 font-medium text-gray-800">{formatRupiah(item.jumlah_uang)}</td
								>
								<td class="px-4 py-3">
									<span class="rounded-full px-2 py-1 text-xs {statusBadge(item.status)}"
										>{item.status}</span
									>
								</td>
								<td class="px-4 py-3 text-right">
									<a
										href={`/kwitansi/${item.id}`}
										class="rounded-md bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700"
										>Detail</a
									>
									{#if isOperator && item.status !== 'batal' && item.status !== 'lunas'}
										<a
											href={`/kwitansi/${item.id}/edit`}
											class="ml-1 rounded-md bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-700"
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

<script lang="ts">
	import type { PageData } from './$types';
	import { hariLiburService } from '$lib/services/hariLiburService';
	import { triggerDownload } from '$lib/api/client';
	import { user } from '$lib/stores/authStore';
	import { confirmDialog } from '$lib/stores/confirm.svelte';
	import Modal from '$lib/components/ui/Modal.svelte';
	import type {
		HariLibur,
		HariLiburFilter,
		HariLiburJenis,
		HariLiburStatus,
		HariLiburSyncLog
	} from '$lib/types/hari_libur';

	let { data }: { data: PageData } = $props();

	let items = $state<HariLibur[]>(data.list ?? []);
	let status = $state<HariLiburStatus | null>(data.status ?? null);
	let errorMessage = $state<string | null>(data.error ?? null);
	let successMessage = $state<string | null>(null);
	let isLoading = $state(false);
	let isSyncing = $state(false);
	let isImporting = $state(false);

	let filterTahun = $state(0);
	let filterJenis = $state<HariLiburJenis | ''>('');
	let filterSumber = $state<'' | 'sync' | 'manual'>('');
	let filterAktif = $state<'' | 'true' | 'false'>('');
	let filterQ = $state('');

	let excelInput: HTMLInputElement | null = $state(null);
	let icsInput: HTMLInputElement | null = $state(null);

	let isModalOpen = $state(false);
	let modalMode = $state<'tambah' | 'edit'>('tambah');
	let formId = $state(0);
	let formTanggal = $state('');
	let formNama = $state('');
	let formJenis = $state<HariLiburJenis>('nasional');
	let formAktif = $state(true);
	let formError = $state('');
	let isSubmitting = $state(false);

	let isOperator = $derived($user?.role === 'admin' || $user?.role === 'operator');

	let tahunOptions = $derived.by(() => {
		const baseYear = status?.tahun_berjalan ?? new Date().getFullYear();
		const years = new Set<number>();
		for (let y = baseYear - 2; y <= baseYear + 3; y++) years.add(y);
		for (const item of items) {
			const y = Number(item.tanggal.slice(0, 4));
			if (!Number.isNaN(y)) years.add(y);
		}
		return Array.from(years).sort((a, b) => a - b);
	});

	let statusBadge = $derived.by(() => {
		if (!status?.sync_configured) return { label: 'Nonaktif', cls: 'bg-gray-100 text-gray-600' };
		if (status.status_sync === 'success')
			return { label: 'Sukses', cls: 'bg-emerald-100 text-emerald-700' };
		if (status.status_sync === 'failed') return { label: 'Gagal', cls: 'bg-red-100 text-red-700' };
		return { label: 'Belum pernah', cls: 'bg-blue-100 text-blue-700' };
	});

	function clearMessages() {
		errorMessage = null;
		successMessage = null;
	}

	async function loadList() {
		isLoading = true;
		clearMessages();
		try {
			const filter: HariLiburFilter = {
				tahun: filterTahun || undefined,
				jenis: filterJenis,
				sumber: filterSumber,
				is_aktif: filterAktif === '' ? undefined : filterAktif === 'true',
				q: filterQ.trim()
			};
			items = await hariLiburService.list(filter);
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : 'Gagal memuat data hari libur.';
		} finally {
			isLoading = false;
		}
	}

	async function loadStatus() {
		try {
			status = await hariLiburService.status();
		} catch {
			// status banner tidak menghalangi halaman
		}
	}

	async function handleFilter(event: Event) {
		event.preventDefault();
		await loadList();
	}

	async function handleSync() {
		if (isSyncing || !status?.sync_configured) return;
		clearMessages();
		isSyncing = true;
		try {
			const result = await hariLiburService.sync();
			if (result.status === 'success') {
				successMessage = `Sinkronisasi berhasil: ${result.jumlah_baru} baru, ${result.jumlah_diperbarui} diperbarui, ${result.jumlah_dinonaktifkan} dinonaktifkan, ${result.jumlah_dilewati_manual} manual dilewati.`;
			} else {
				errorMessage = `Sinkronisasi gagal: ${result.pesan_error || 'kesalahan tidak diketahui'}`;
			}
			await Promise.all([loadList(), loadStatus()]);
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : 'Gagal sinkronisasi hari libur.';
		} finally {
			isSyncing = false;
		}
	}

	async function handleDownloadTemplate() {
		clearMessages();
		try {
			const { blob, filename } = await hariLiburService.downloadTemplate();
			triggerDownload(blob, filename || 'template_hari_libur.xlsx');
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : 'Gagal mengunduh template.';
		}
	}

	async function handleImportExcel(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		if (file.size > 5 * 1024 * 1024) {
			errorMessage = 'Ukuran file maksimal 5 MB.';
			return;
		}
		clearMessages();
		isImporting = true;
		try {
			const res = await hariLiburService.importExcel(file);
			successMessage = `Import Excel: ${res.jumlah_baru} baru, ${res.jumlah_diperbarui} diperbarui, ${res.jumlah_duplikat} duplikat.`;
			if (res.errors?.length) {
				errorMessage = `Sebagian baris dilewati: ${res.errors.slice(0, 3).join('; ')}`;
			}
			await Promise.all([loadList(), loadStatus()]);
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : 'Gagal import Excel.';
		} finally {
			isImporting = false;
		}
	}

	async function handleImportICS(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		if (file.size > 5 * 1024 * 1024) {
			errorMessage = 'Ukuran file maksimal 5 MB.';
			return;
		}
		clearMessages();
		isImporting = true;
		try {
			const res = await hariLiburService.importICS(file);
			successMessage = `Import .ics: ${res.jumlah_baru} baru, ${res.jumlah_diperbarui} diperbarui, ${res.jumlah_duplikat} duplikat.`;
			await Promise.all([loadList(), loadStatus()]);
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : 'Gagal import ICS.';
		} finally {
			isImporting = false;
		}
	}

	function openCreate() {
		modalMode = 'tambah';
		formId = 0;
		formTanggal = `${filterTahun || status?.tahun_berjalan || new Date().getFullYear()}-01-01`;
		formNama = '';
		formJenis = 'nasional';
		formAktif = true;
		formError = '';
		isModalOpen = true;
	}

	function openEdit(item: HariLibur) {
		modalMode = 'edit';
		formId = item.id;
		formTanggal = item.tanggal;
		formNama = item.nama;
		formJenis = item.jenis;
		formAktif = item.is_aktif;
		formError = '';
		isModalOpen = true;
	}

	function closeModal() {
		isModalOpen = false;
		formError = '';
	}

	async function handleSubmit(event: Event) {
		event.preventDefault();
		if (isSubmitting) return;
		formError = '';
		if (!formTanggal || !formNama.trim()) {
			formError = 'Tanggal dan nama wajib diisi.';
			return;
		}
		isSubmitting = true;
		try {
			if (modalMode === 'tambah') {
				await hariLiburService.create({
					tanggal: formTanggal,
					nama: formNama.trim(),
					jenis: formJenis
				});
				successMessage = 'Hari libur berhasil ditambahkan.';
			} else {
				await hariLiburService.update(formId, {
					tanggal: formTanggal,
					nama: formNama.trim(),
					jenis: formJenis,
					is_aktif: formAktif
				});
				successMessage = 'Hari libur berhasil diperbarui.';
			}
			isModalOpen = false;
			await Promise.all([loadList(), loadStatus()]);
		} catch (error) {
			formError = error instanceof Error ? error.message : 'Gagal menyimpan hari libur.';
		} finally {
			isSubmitting = false;
		}
	}

	async function handleToggle(item: HariLibur) {
		clearMessages();
		try {
			await hariLiburService.setAktif(item.id, !item.is_aktif);
			successMessage = item.is_aktif ? 'Hari libur dinonaktifkan.' : 'Hari libur diaktifkan.';
			await Promise.all([loadList(), loadStatus()]);
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : 'Gagal mengubah status hari libur.';
		}
	}

	async function handleDelete(item: HariLibur) {
		const syncWarning =
			item.sumber === 'sync'
				? ' Baris ini berasal dari sinkronisasi otomatis; jika dihapus, data dapat muncul kembali pada sinkronisasi berikutnya. Disarankan gunakan Nonaktifkan.'
				: '';
		const ok = await confirmDialog.show(
			'Hapus Hari Libur',
			`Hapus hari libur "${item.nama}" tanggal ${item.tanggal}?${syncWarning}`
		);
		if (!ok) return;
		clearMessages();
		try {
			await hariLiburService.delete(item.id);
			successMessage = 'Hari libur berhasil dihapus.';
			await Promise.all([loadList(), loadStatus()]);
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : 'Gagal menghapus hari libur.';
		}
	}

	function formatSyncLog(log: HariLiburSyncLog | null): string {
		if (!log) return 'Belum ada riwayat sinkronisasi.';
		const parts = [
			`${log.finished_at || log.started_at} — ${log.status}`,
			`baru ${log.jumlah_baru}`,
			`diperbarui ${log.jumlah_diperbarui}`,
			`dinonaktifkan ${log.jumlah_dinonaktifkan}`,
			`manual dilewati ${log.jumlah_dilewati_manual}`
		];
		return parts.join(' · ');
	}
</script>

<svelte:head>
	<title>Master Hari Libur — SI-PESONA</title>
</svelte:head>

<div class="mx-auto max-w-6xl p-4 md:p-6">
	<div class="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
		<div>
			<h1 class="text-2xl font-bold text-gray-800">Master Hari Libur</h1>
			<p class="mt-1 text-sm text-gray-500">
				Kelola hari libur nasional dan cuti bersama untuk perhitungan hari kerja cuti.
			</p>
		</div>
		{#if isOperator}
			<div class="flex flex-wrap gap-2">
				<button
					type="button"
					onclick={handleSync}
					disabled={isSyncing || !status?.sync_configured}
					title={status?.sync_configured ? '' : 'HOLIDAY_SYNC_URL belum dikonfigurasi'}
					class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
				>
					{isSyncing ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}
				</button>
				<button
					type="button"
					onclick={openCreate}
					class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
				>
					Tambah Libur
				</button>
				<button
					type="button"
					onclick={() => excelInput?.click()}
					disabled={isImporting}
					class="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
				>
					Import Excel
				</button>
				<button
					type="button"
					onclick={() => icsInput?.click()}
					disabled={isImporting}
					class="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
				>
					Import .ics
				</button>
				<button
					type="button"
					onclick={handleDownloadTemplate}
					class="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
				>
					Template Excel
				</button>
				<input
					bind:this={excelInput}
					type="file"
					accept=".xlsx"
					class="hidden"
					onchange={handleImportExcel}
				/>
				<input
					bind:this={icsInput}
					type="file"
					accept=".ics,text/calendar"
					class="hidden"
					onchange={handleImportICS}
				/>
			</div>
		{/if}
	</div>

	{#if errorMessage}
		<div class="mb-4 rounded-lg border-l-4 border-red-500 bg-red-50 p-4 text-sm text-red-700">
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

	<!-- Status Sync -->
	<div class="mb-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
		<div class="flex flex-wrap items-start justify-between gap-3">
			<div>
				<h2 class="text-sm font-semibold tracking-wider text-gray-500 uppercase">
					Status Sinkronisasi Otomatis
				</h2>
				{#if status}
					<p class="mt-2 text-sm text-gray-700">
						<span
							class="mr-2 inline-flex rounded-full px-2 py-0.5 text-xs font-medium {statusBadge.cls}"
						>
							{statusBadge.label}
						</span>
						{status.sync_configured
							? 'Auto-sync dari feed eksternal aktif.'
							: 'Auto-sync nonaktif (HOLIDAY_SYNC_URL belum diatur).'}
					</p>
					<p class="mt-2 text-xs text-gray-500">{formatSyncLog(status.last_sync)}</p>
					{#if status.last_sync?.pesan_error}
						<p class="mt-1 text-xs text-red-600">{status.last_sync.pesan_error}</p>
					{/if}
				{:else}
					<p class="mt-2 text-sm text-gray-500">Status belum tersedia.</p>
				{/if}
			</div>
			{#if status}
				<div class="flex gap-4 text-sm">
					<div class="rounded-lg bg-blue-50 px-4 py-2">
						<p class="text-xs text-blue-600">Tahun {status.tahun_berjalan}</p>
						<p class="text-lg font-bold text-blue-800">
							{status.jumlah_aktif_tahun_berjalan}
						</p>
						<p class="text-[11px] text-blue-600">libur aktif</p>
					</div>
					<div class="rounded-lg bg-indigo-50 px-4 py-2">
						<p class="text-xs text-indigo-600">Tahun {status.tahun_depan}</p>
						<p class="text-lg font-bold text-indigo-800">
							{status.jumlah_aktif_tahun_depan}
						</p>
						<p class="text-[11px] text-indigo-600">libur aktif</p>
					</div>
				</div>
			{/if}
		</div>
	</div>

	<!-- Filter -->
	<form
		onsubmit={handleFilter}
		class="mb-4 grid grid-cols-1 gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm md:grid-cols-6"
	>
		<select
			bind:value={filterTahun}
			class="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
		>
			<option value={0}>Semua Tahun</option>
			{#each tahunOptions as year (year)}
				<option value={year}>{year}</option>
			{/each}
		</select>
		<select
			bind:value={filterJenis}
			class="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
		>
			<option value="">Semua Jenis</option>
			<option value="nasional">Nasional</option>
			<option value="cuti_bersama">Cuti Bersama</option>
		</select>
		<select
			bind:value={filterSumber}
			class="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
		>
			<option value="">Semua Sumber</option>
			<option value="sync">Otomatis</option>
			<option value="manual">Manual</option>
		</select>
		<select
			bind:value={filterAktif}
			class="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
		>
			<option value="">Semua Status</option>
			<option value="true">Aktif</option>
			<option value="false">Nonaktif</option>
		</select>
		<input
			type="text"
			bind:value={filterQ}
			placeholder="Cari nama libur..."
			class="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
		/>
		<button
			type="submit"
			disabled={isLoading}
			class="rounded-lg bg-gray-800 px-4 py-2 text-sm font-medium text-white hover:bg-gray-900 disabled:opacity-50"
		>
			{isLoading ? 'Memuat...' : 'Terapkan Filter'}
		</button>
	</form>

	<!-- Tabel -->
	<div class="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
		<div class="overflow-x-auto">
			<table class="w-full text-sm">
				<thead class="bg-gray-50">
					<tr>
						<th class="px-4 py-3 text-left font-medium text-gray-500">Tanggal</th>
						<th class="px-4 py-3 text-left font-medium text-gray-500">Nama</th>
						<th class="px-4 py-3 text-left font-medium text-gray-500">Jenis</th>
						<th class="px-4 py-3 text-left font-medium text-gray-500">Sumber</th>
						<th class="px-4 py-3 text-left font-medium text-gray-500">Status</th>
						{#if isOperator}
							<th class="px-4 py-3 text-right font-medium text-gray-500">Aksi</th>
						{/if}
					</tr>
				</thead>
				<tbody class="divide-y divide-gray-100">
					{#if items.length === 0}
						<tr>
							<td colspan={isOperator ? 6 : 5} class="px-4 py-10 text-center text-gray-500">
								Tidak ada data hari libur untuk filter ini.
							</td>
						</tr>
					{/if}
					{#each items as item (item.id)}
						<tr class="hover:bg-gray-50">
							<td class="px-4 py-3 font-mono text-gray-700">{item.tanggal}</td>
							<td class="px-4 py-3 font-medium text-gray-800">{item.nama}</td>
							<td class="px-4 py-3">
								<span
									class="rounded-full px-2 py-0.5 text-xs font-medium {item.jenis === 'cuti_bersama'
										? 'bg-purple-100 text-purple-700'
										: 'bg-blue-100 text-blue-700'}"
								>
									{item.jenis === 'cuti_bersama' ? 'Cuti Bersama' : 'Nasional'}
								</span>
							</td>
							<td class="px-4 py-3">
								<span
									class="rounded-full px-2 py-0.5 text-xs font-medium {item.sumber === 'sync'
										? 'bg-cyan-100 text-cyan-700'
										: 'bg-gray-100 text-gray-700'}"
								>
									{item.sumber === 'sync' ? 'Otomatis' : 'Manual'}
								</span>
							</td>
							<td class="px-4 py-3">
								<span
									class="rounded-full px-2 py-0.5 text-xs font-medium {item.is_aktif
										? 'bg-emerald-100 text-emerald-700'
										: 'bg-red-100 text-red-700'}"
								>
									{item.is_aktif ? 'Aktif' : 'Nonaktif'}
								</span>
							</td>
							{#if isOperator}
								<td class="px-4 py-3 text-right">
									<div class="flex justify-end gap-2">
										<button
											type="button"
											onclick={() => openEdit(item)}
											class="rounded-md bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
										>
											Edit
										</button>
										<button
											type="button"
											onclick={() => handleToggle(item)}
											class="rounded-md bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 hover:bg-amber-100"
										>
											{item.is_aktif ? 'Nonaktifkan' : 'Aktifkan'}
										</button>
										<button
											type="button"
											onclick={() => handleDelete(item)}
											class="rounded-md bg-red-50 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
										>
											Hapus
										</button>
									</div>
								</td>
							{/if}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>

<Modal
	isOpen={isModalOpen}
	title={modalMode === 'tambah' ? 'Tambah Hari Libur' : 'Edit Hari Libur'}
	onClose={closeModal}
	canCloseByBackdrop={false}
>
	<form onsubmit={handleSubmit} class="space-y-4">
		{#if modalMode === 'edit'}
			<div class="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
				Mengubah data ini akan menandai sumber menjadi <strong>Manual</strong> agar tidak tertimpa sinkronisasi
				otomatis.
			</div>
		{/if}
		{#if formError}
			<div class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
				{formError}
			</div>
		{/if}
		<div>
			<label for="hl_tanggal" class="mb-1 block text-sm font-medium text-gray-700">Tanggal</label>
			<input
				id="hl_tanggal"
				type="date"
				bind:value={formTanggal}
				required
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			/>
		</div>
		<div>
			<label for="hl_nama" class="mb-1 block text-sm font-medium text-gray-700"
				>Nama Hari Libur</label
			>
			<input
				id="hl_nama"
				type="text"
				bind:value={formNama}
				required
				maxlength="150"
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			/>
		</div>
		<div>
			<label for="hl_jenis" class="mb-1 block text-sm font-medium text-gray-700">Jenis</label>
			<select
				id="hl_jenis"
				bind:value={formJenis}
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			>
				<option value="nasional">Nasional</option>
				<option value="cuti_bersama">Cuti Bersama</option>
			</select>
		</div>
		{#if modalMode === 'edit'}
			<label class="flex items-center gap-2 text-sm text-gray-700">
				<input type="checkbox" bind:checked={formAktif} class="rounded border-gray-300" />
				Aktif
			</label>
		{/if}
		<div class="flex justify-end gap-3 pt-2">
			<button
				type="button"
				onclick={closeModal}
				class="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
			>
				Batal
			</button>
			<button
				type="submit"
				disabled={isSubmitting}
				class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
			>
				{isSubmitting ? 'Menyimpan...' : 'Simpan'}
			</button>
		</div>
	</form>
</Modal>

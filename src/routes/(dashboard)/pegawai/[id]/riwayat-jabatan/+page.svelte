<script lang="ts">
	import type { PageData } from './$types';
	import { invalidateAll } from '$app/navigation';
	import { riwayatJabatanService } from '$lib/services/riwayatJabatanService';
	import type {
		RiwayatJabatan,
		CreateRiwayatJabatanRequest,
		UpdateRiwayatJabatanRequest
	} from '$lib/types/riwayat_jabatan';
	import type { Satker } from '$lib/types/satker';

	import Modal from '$lib/components/ui/Modal.svelte';
	import { confirmDialog } from '$lib/stores/confirm.svelte';

	// ==========================================
	// 1. STATE INISIALISASI
	// ==========================================
	let { data }: { data: PageData } = $props();

	let pegawai = $state(data.pegawai);
	let listRiwayat = $state<RiwayatJabatan[]>(data.listRiwayat ?? []);
	let listJabatan = $state(data.listJabatan ?? []);
	let listSatker = $state<Satker[]>(data.listSatker ?? []);
	let errorMessage = $state<string | null>(data.error ?? null);

	$effect(() => {
		if (pegawai?.id !== data.pegawai?.id) {
			pegawai = data.pegawai;
			listRiwayat = data.listRiwayat ?? [];
			listJabatan = data.listJabatan ?? [];
			listSatker = data.listSatker ?? [];
		}
		errorMessage = data.error ?? null;
	});

	// ==========================================
	// 1b. SATKER HIERARKI UNTUK DROPDOWN
	// ==========================================
	type SatkerOption = Satker & { level: number; label: string };

	let satkerOptions = $derived.by((): SatkerOption[] => {
		// 1. Bikin map parent_id → children
		const childrenMap = new Map<number | null, Satker[]>();
		for (const s of listSatker) {
			const key = s.parent_id ?? null;
			if (!childrenMap.has(key)) childrenMap.set(key, []);
			childrenMap.get(key)!.push(s);
		}

		// 2. Traverse dari root (parent_id = null)
		const result: SatkerOption[] = [];

		function traverse(parentID: number | null, level: number) {
			const children = childrenMap.get(parentID) ?? [];

			// Sort by alias/nama
			children.sort((a, b) => {
				const aName = (a.alias ?? a.nama_satuan_kerja).toLowerCase();
				const bName = (b.alias ?? b.nama_satuan_kerja).toLowerCase();
				return aName.localeCompare(bName);
			});

			for (const s of children) {
				const displayLabel = s.alias ? `${s.alias} — ${s.nama_satuan_kerja}` : s.nama_satuan_kerja;

				result.push({ ...s, level, label: displayLabel });
				traverse(s.id, level + 1);
			}
		}

		traverse(null, 0);
		return result;
	});

	// ==========================================
	// 2. STATE MODAL & FORM
	// ==========================================
	let isModalOpen = $state(false);
	let isSubmitting = $state(false);
	let isDeleting = $state(false);

	let modalMode = $state<'tambah' | 'edit'>('tambah');
	let formId = $state(0);
	let formJabatanId = $state(0);
	let formSatkerId = $state(0);
	let formTMTJabatan = $state('');
	let formNomorSK = $state('');
	let formIsActive = $state(true);
	let formError = $state('');

	let isFormValid = $derived(formJabatanId > 0 && formSatkerId > 0 && formTMTJabatan.length > 0);

	// ==========================================
	// 3. KENDALI MODAL
	// ==========================================
	function openModal(mode: 'tambah' | 'edit', riwayat?: RiwayatJabatan) {
		modalMode = mode;
		formError = '';

		if (mode === 'edit' && riwayat) {
			formId = riwayat.id;
			formJabatanId = riwayat.jabatan_id;
			formSatkerId = riwayat.satuan_kerja_id;
			formTMTJabatan = riwayat.tmt_jabatan.split('T')[0];
			formNomorSK = riwayat.nomor_sk;
			formIsActive = riwayat.is_active;
		} else {
			formId = 0;
			formJabatanId = 0;
			formSatkerId = 0;
			formTMTJabatan = '';
			formNomorSK = '';
			formIsActive = true;
		}
		isModalOpen = true;
	}

	function closeModal() {
		isModalOpen = false;
		formJabatanId = 0;
		formSatkerId = 0;
		formTMTJabatan = '';
		formNomorSK = '';
		formIsActive = true;
		formError = '';
	}

	// ==========================================
	// 4. HELPER — APPLY STATE LOKAL
	// ==========================================
	function applyCreate(created: RiwayatJabatan) {
		if (created.is_active) {
			listRiwayat = listRiwayat.map((r) => ({ ...r, is_active: false }));
		}
		listRiwayat = [...listRiwayat, created];
	}

	function applyUpdate(updated: RiwayatJabatan) {
		if (updated.is_active) {
			listRiwayat = listRiwayat.map((r) =>
				r.id === updated.id ? updated : { ...r, is_active: false }
			);
		} else {
			listRiwayat = listRiwayat.map((r) => (r.id === updated.id ? updated : r));
		}
	}

	function applyDelete(id: number) {
		listRiwayat = listRiwayat.filter((r) => r.id !== id);
	}

	// ==========================================
	// 5. SUBMIT
	// ==========================================
	async function handleSubmit(event: Event) {
		event.preventDefault();
		if (isSubmitting) return;
		if (!isFormValid) return;
		if (!pegawai) return;

		isSubmitting = true;
		formError = '';
		const previousList = listRiwayat;

		try {
			if (modalMode === 'tambah') {
				const payload: CreateRiwayatJabatanRequest = {
					jabatan_id: formJabatanId,
					satuan_kerja_id: formSatkerId,
					tmt_jabatan: formTMTJabatan,
					nomor_sk: formNomorSK.trim(),
					is_active: formIsActive
				};
				const created = await riwayatJabatanService.create(pegawai.id, payload);
				applyCreate(created);
			} else {
				const payload: UpdateRiwayatJabatanRequest = {
					jabatan_id: formJabatanId,
					satuan_kerja_id: formSatkerId,
					tmt_jabatan: formTMTJabatan,
					nomor_sk: formNomorSK.trim(),
					is_active: formIsActive
				};
				const updated = await riwayatJabatanService.update(formId, payload);
				applyUpdate(updated);
			}

			closeModal();

			invalidateAll().catch((err) => {
				console.warn('[refresh] Gagal sinkron data dengan server:', err);
			});
		} catch (error: unknown) {
			listRiwayat = previousList;
			formError = error instanceof Error ? error.message : 'Terjadi kesalahan saat menyimpan data.';
		} finally {
			isSubmitting = false;
		}
	}

	// ==========================================
	// 6. HAPUS
	// ==========================================
	async function handleDelete(id: number, nama: string) {
		const confirmed = await confirmDialog.show(
			'Hapus Riwayat Jabatan',
			`Apakah Anda yakin ingin menghapus riwayat "${nama}"? Data yang sudah dihapus tidak dapat dikembalikan.`
		);

		if (!confirmed || isDeleting) return;

		isDeleting = true;
		const previousList = listRiwayat;

		try {
			await riwayatJabatanService.delete(id);
			applyDelete(id);

			invalidateAll().catch((err) => {
				console.warn('[refresh] Gagal sinkron data:', err);
			});
		} catch (error: unknown) {
			listRiwayat = previousList;
			errorMessage = error instanceof Error ? error.message : 'Gagal menghapus data.';
		} finally {
			isDeleting = false;
		}
	}

	// ==========================================
	// 7. FORMAT TANGGAL
	// ==========================================
	function formatTanggal(iso: string): string {
		if (!iso) return '-';
		const d = new Date(iso);
		return d.toLocaleDateString('id-ID', {
			day: '2-digit',
			month: 'long',
			year: 'numeric'
		});
	}
</script>

<!-- ============================================ -->
<!-- CONTAINER UTAMA -->
<!-- ============================================ -->
<div class="mx-auto max-w-5xl p-4 md:p-6">
	<!-- Breadcrumb -->
	<div class="mb-4 flex flex-wrap items-center gap-2 text-sm">
		<a
			href="/pegawai"
			class="flex items-center gap-1 text-gray-500 transition-colors hover:text-gray-700"
		>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				class="h-4 w-4"
				fill="none"
				viewBox="0 0 24 24"
				stroke="currentColor"
				stroke-width="2"
			>
				<path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
			</svg>
			Pegawai
		</a>
		<span class="text-gray-300">/</span>
		<span class="max-w-[200px] truncate font-medium text-gray-700">
			{pegawai?.nama ?? 'Detail'}
		</span>
		<span class="text-gray-300">/</span>
		<span class="font-medium text-purple-600">Riwayat Jabatan</span>
	</div>

	<!-- Info Pegawai -->
	{#if pegawai}
		<div class="mb-6 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
			<div class="flex items-center gap-3">
				<!-- Avatar inisial -->
				<div
					class="flex h-12 w-12 shrink-0 items-center justify-center
                            rounded-full bg-gradient-to-br from-purple-500 to-purple-700"
				>
					<span class="text-lg font-bold text-white">
						{pegawai.nama.charAt(0).toUpperCase()}
					</span>
				</div>

				<!-- Info -->
				<div class="min-w-0 flex-1">
					<h1 class="truncate text-base font-bold text-gray-800">
						{#if pegawai.gelar_depan}{pegawai.gelar_depan}
						{/if}
						{pegawai.nama}{#if pegawai.gelar_belakang}, {pegawai.gelar_belakang}{/if}
					</h1>
					<div class="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
						{#if pegawai.nip}
							<span class="font-mono">{pegawai.nip}</span>
						{/if}
						<span
							class="inline-flex rounded-full bg-blue-100 px-2 py-0.5 font-medium text-blue-800"
						>
							{pegawai.status_pegawai || '-'}
						</span>
					</div>
				</div>
			</div>
		</div>
	{/if}

	<!-- Header -->
	<div class="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
		<div>
			<h2 class="text-xl font-bold text-gray-800">Riwayat Jabatan</h2>
			<p class="mt-0.5 text-sm text-gray-500">Kelola riwayat jabatan & satuan kerja pegawai ini</p>
		</div>
		<button
			onclick={() => openModal('tambah')}
			class="flex w-full items-center justify-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-purple-700 sm:w-auto"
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
			Tambah Riwayat
		</button>
	</div>

	<!-- Error Alert -->
	{#if errorMessage}
		<div
			class="mb-4 flex items-center justify-between rounded-r-md border-l-4 border-red-500 bg-red-50 p-3"
		>
			<p class="text-sm text-red-700">{errorMessage}</p>
			<button
				onclick={() => (errorMessage = null)}
				aria-label="Tutup error"
				class="text-red-500 hover:text-red-700"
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
			<table class="w-full border-collapse text-left">
				<thead>
					<tr class="border-b border-gray-100 bg-gray-50">
						<th class="w-12 px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>No.</th
						>
						<th class="px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Jabatan</th
						>
						<th class="px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Satuan Kerja</th
						>
						<th class="px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>TMT</th
						>
						<th class="px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>No. SK</th
						>
						<th class="px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Status</th
						>
						<th
							class="w-40 px-4 py-3 text-right text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Aksi</th
						>
					</tr>
				</thead>
				<tbody class="divide-y divide-gray-100">
					{#if listRiwayat.length === 0 && !errorMessage}
						<tr>
							<td colspan="7" class="py-10 text-center text-sm text-gray-400">
								Belum ada riwayat jabatan untuk pegawai ini.
							</td>
						</tr>
					{:else}
						{#each listRiwayat as r, index (r.id)}
							<tr class="transition-colors hover:bg-gray-50">
								<td class="px-4 py-3 text-sm font-medium text-gray-500">{index + 1}</td>
								<td class="px-4 py-3 text-sm font-medium text-gray-800">
									{r.jabatan_nama || '-'}
								</td>
								<td class="px-4 py-3 text-sm text-gray-700">
									{r.satuan_kerja_nama || '-'}
								</td>
								<td class="px-4 py-3 text-sm whitespace-nowrap text-gray-600">
									{formatTanggal(r.tmt_jabatan)}
								</td>
								<td class="px-4 py-3 text-sm text-gray-500">
									{r.nomor_sk || '-'}
								</td>
								<td class="px-4 py-3">
									{#if r.is_active}
										<span
											class="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800"
										>
											<span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
											Aktif
										</span>
									{:else}
										<span
											class="inline-flex rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600"
										>
											Non-Aktif
										</span>
									{/if}
								</td>
								<td class="px-4 py-3">
									<div class="flex justify-end gap-1.5">
										<button
											onclick={() => openModal('edit', r)}
											class="flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50"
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

										<button
											disabled={isDeleting || r.is_active}
											onclick={() => handleDelete(r.id, r.jabatan_nama)}
											title={r.is_active ? 'Riwayat aktif tidak bisa dihapus' : 'Hapus riwayat'}
											class="flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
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
													d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
												/>
											</svg>
											Hapus
										</button>
									</div>
								</td>
							</tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</div>
</div>

<!-- ============================================== -->
<!-- MODAL FORM -->
<!-- ============================================== -->
<Modal
	isOpen={isModalOpen}
	title={modalMode === 'tambah' ? 'Tambah Riwayat Jabatan' : 'Edit Riwayat Jabatan'}
	onClose={closeModal}
	maxWidth="max-w-lg"
>
	<form onsubmit={handleSubmit} class="space-y-4">
		<!-- Jabatan -->
		<div>
			<label class="mb-1.5 block text-sm font-medium text-gray-700">
				Jabatan <span class="text-red-500">*</span>
			</label>
			<select
				bind:value={formJabatanId}
				onchange={() => (formError = '')}
				class="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm
                       outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500"
			>
				<option value={0} disabled>-- Pilih Jabatan --</option>
				{#each listJabatan as j}
					<option value={j.id}>{j.nama_jabatan}</option>
				{/each}
			</select>
		</div>

		<!-- Satuan Kerja -->
		<div>
			<label class="mb-1.5 block text-sm font-medium text-gray-700">
				Satuan Kerja <span class="text-red-500">*</span>
			</label>
			<select
				bind:value={formSatkerId}
				onchange={() => (formError = '')}
				class="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm
                    outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500"
			>
				<option value={0} disabled>-- Pilih Satuan Kerja --</option>
				{#each satkerOptions as s (s.id)}
					<option value={s.id}>
						{'\u00A0\u00A0'.repeat(s.level)}{s.label}
					</option>
				{/each}
			</select>
			<p class="mt-1 text-xs text-gray-400">
				Format: <span class="font-medium">Alias — Nama Satuan Kerja</span>, dengan indentasi
				hierarki.
			</p>
		</div>

		<!-- TMT + Nomor SK -->
		<div class="grid grid-cols-2 gap-3">
			<div>
				<label class="mb-1.5 block text-sm font-medium text-gray-700">
					TMT Jabatan <span class="text-red-500">*</span>
				</label>
				<input
					type="date"
					bind:value={formTMTJabatan}
					class="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm
                           outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500"
				/>
			</div>
			<div>
				<label class="mb-1.5 block text-sm font-medium text-gray-700">Nomor SK</label>
				<input
					type="text"
					bind:value={formNomorSK}
					placeholder="800/SK/2026"
					class="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm
                           outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500"
				/>
			</div>
		</div>

		<!-- Toggle Aktif -->
		<div class="rounded-xl border border-purple-100 bg-purple-50/40 p-4">
			<label class="flex cursor-pointer items-center gap-3 select-none">
				<input type="checkbox" bind:checked={formIsActive} class="peer sr-only" />

				<!-- Track -->
				<div
					class="relative h-6 w-11 shrink-0 rounded-full bg-gray-300
                            transition-colors duration-200
                            peer-checked:bg-purple-500"
				>
					<!-- Knob -->
					<div
						class="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow
                               transition-transform duration-200
                               {formIsActive ? 'translate-x-5' : 'translate-x-0'}"
					></div>
				</div>

				<div class="min-w-0 flex-1">
					<p class="text-sm font-semibold text-gray-800">Jadikan Riwayat Aktif</p>
					<p class="mt-0.5 text-xs text-gray-500">
						Kalau diaktifkan, riwayat lain pegawai ini otomatis jadi non-aktif.
					</p>
				</div>
			</label>
		</div>

		<!-- Error -->
		{#if formError}
			<div class="rounded-r-md border-l-4 border-red-500 bg-red-50 p-3">
				<p class="text-sm text-red-700">{formError}</p>
			</div>
		{/if}

		<!-- Buttons -->
		<div class="flex justify-end gap-3 border-t border-gray-100 pt-4">
			<button
				type="button"
				onclick={closeModal}
				class="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
			>
				Batal
			</button>
			<button
				type="submit"
				disabled={isSubmitting || !isFormValid}
				class="flex items-center rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white transition-colors
                       hover:enabled:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
			>
				{#if isSubmitting}
					<svg
						class="mr-2 -ml-1 h-4 w-4 animate-spin text-white"
						xmlns="http://www.w3.org/2000/svg"
						fill="none"
						viewBox="0 0 24 24"
					>
						<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"
						></circle>
						<path
							class="opacity-75"
							fill="currentColor"
							d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
						></path>
					</svg>
					Menyimpan...
				{:else}
					Simpan
				{/if}
			</button>
		</div>
	</form>
</Modal>

<script lang="ts">
	import type { PageData } from './$types';
	import { jenisCutiService } from '$lib/services/jenisCutiService';
	import type {
		JenisCuti,
		KategoriPegawai,
		CreateJenisCutiRequest,
		UpdateJenisCutiRequest,
		JenisCutiKuotaRequest
	} from '$lib/types/jenis_cuti';

	import Modal from '$lib/components/ui/Modal.svelte';
	import { confirmDialog } from '$lib/stores/confirm.svelte';

	// --- 1. STATE INISIALISASI ---
	let { data }: { data: PageData } = $props();

	let listJenisCuti = $state<JenisCuti[]>(data.listJenisCuti ?? []);
	let errorMessage = $state<string | null>(data.error ?? null);

	// --- 2. STATE MODAL & FORM ---
	let isModalOpen = $state(false);
	let isSubmitting = $state(false);
	let isDeleting = $state(false);

	let modalMode = $state<'tambah' | 'edit'>('tambah');
	let formId = $state(0);
	let formKode = $state('');
	let formNama = $state('');
	let formKeterangan = $state('');
	let formIsActive = $state(true);
	let formKuota = $state<JenisCutiKuotaRequest[]>([]);
	let formError = $state('');

	const KATEGORI_LIST: KategoriPegawai[] = ['PNS', 'PPPK', 'PJLP'];

	// --- 3. VALIDASI ---
	let isFormValid = $derived(
		formKode.trim().length > 0 &&
			formNama.trim().length > 0 &&
			formKuota.length > 0 &&
			formKuota.every((k) => k.kuota_default >= 0 && k.butuh_masa_kerja_min >= 0)
	);

	// --- 4. KENDALI MODAL ---
	function openModal(mode: 'tambah' | 'edit', jenisCuti?: JenisCuti) {
		modalMode = mode;
		formError = '';

		if (mode === 'edit' && jenisCuti) {
			formId = jenisCuti.id;
			formKode = jenisCuti.kode;
			formNama = jenisCuti.nama;
			formKeterangan = jenisCuti.keterangan;
			formIsActive = jenisCuti.is_active;
			formKuota = jenisCuti.kuota.map((k) => ({
				kategori_pegawai: k.kategori_pegawai,
				kuota_default: k.kuota_default,
				butuh_masa_kerja_min: k.butuh_masa_kerja_min,
				menghanguskan_cuti_tahunan: k.menghanguskan_cuti_tahunan
			}));
		} else {
			formId = 0;
			formKode = '';
			formNama = '';
			formKeterangan = '';
			formIsActive = true;
			formKuota = KATEGORI_LIST.map((k) => ({
				kategori_pegawai: k,
				kuota_default: 0,
				butuh_masa_kerja_min: 0,
				menghanguskan_cuti_tahunan: false
			}));
		}
		isModalOpen = true;
	}

	function closeModal() {
		isModalOpen = false;
		formId = 0;
		formKode = '';
		formNama = '';
		formKeterangan = '';
		formIsActive = true;
		formKuota = [];
		formError = '';
	}

	// --- 5. SUBMIT (CREATE / UPDATE) ---
	async function handleSubmit(event: Event) {
		event.preventDefault();

		if (isSubmitting) return;
		if (!isFormValid) return;

		isSubmitting = true;
		formError = '';

		try {
			if (modalMode === 'tambah') {
				const payload: CreateJenisCutiRequest = {
					kode: formKode.trim(),
					nama: formNama.trim(),
					keterangan: formKeterangan.trim(),
					is_active: formIsActive,
					kuota: formKuota
				};
				const newItem = await jenisCutiService.create(payload);
				listJenisCuti = [...listJenisCuti, newItem];
			} else {
				const payload: UpdateJenisCutiRequest = {
					kode: formKode.trim(),
					nama: formNama.trim(),
					keterangan: formKeterangan.trim(),
					is_active: formIsActive,
					kuota: formKuota
				};
				const updated = await jenisCutiService.update(formId, payload);
				const index = listJenisCuti.findIndex((x) => x.id === formId);
				if (index !== -1) {
					listJenisCuti[index] = updated;
				}
			}
			closeModal();
		} catch (error: any) {
			formError = error.message || 'Terjadi kesalahan saat menyimpan data.';
		} finally {
			isSubmitting = false;
		}
	}

	// --- 6. HAPUS ---
	async function handleDelete(id: number, nama: string) {
		const isConfirmed = await confirmDialog.show(
			'Hapus Jenis Cuti',
			`Apakah Anda yakin ingin menghapus "${nama}"? Data yang sudah dihapus tidak dapat dikembalikan.`
		);

		if (!isConfirmed) return;
		if (isDeleting) return;

		isDeleting = true;
		try {
			await jenisCutiService.delete(id);
			listJenisCuti = listJenisCuti.filter((x) => x.id !== id);
		} catch (error: any) {
			errorMessage = error.message || 'Gagal menghapus data.';
		} finally {
			isDeleting = false;
		}
	}
</script>

<!-- ✅ FIX: Wrap dengan <main> + aria-labelledby untuk landmark -->
<main class="mx-auto max-w-6xl p-4 md:p-6" aria-labelledby="page-title">
	<!-- Header -->
	<div class="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
		<div>
			<!-- ✅ FIX: Tambah id="page-title" untuk aria-labelledby -->
			<h1 id="page-title" class="text-2xl font-bold text-gray-800">Master Jenis Cuti</h1>
			<p class="mt-1 text-sm text-gray-500">Kelola jenis cuti dan kuota per kategori pegawai</p>
		</div>

		<button
			onclick={() => openModal('tambah')}
			class="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 sm:w-auto"
		>
			<!-- ✅ FIX: Tambah focusable="false" -->
			<svg
				xmlns="http://www.w3.org/2000/svg"
				class="h-4 w-4"
				fill="none"
				viewBox="0 0 24 24"
				stroke="currentColor"
				stroke-width="2"
				aria-hidden="true"
				focusable="false"
			>
				<path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
			</svg>
			Tambah Jenis Cuti
		</button>
	</div>

	<!-- Alert Error -->
	{#if errorMessage}
		<div
			class="mb-6 flex items-center justify-between rounded-r-md border-l-4 border-red-500 bg-red-50 p-4"
			role="alert"
		>
			<p class="text-sm text-red-700">{errorMessage}</p>
			<button
				onclick={() => (errorMessage = null)}
				aria-label="Tutup pesan error"
				class="text-red-500 transition-colors hover:text-red-700"
			>
				<!-- ✅ FIX: Tambah focusable="false" -->
				<svg
					xmlns="http://www.w3.org/2000/svg"
					class="h-4 w-4"
					fill="none"
					viewBox="0 0 24 24"
					stroke="currentColor"
					aria-hidden="true"
					focusable="false"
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
			<table class="w-full min-w-[800px] border-collapse text-left">
				<thead>
					<tr class="border-b border-gray-100 bg-gray-50">
						<th
							scope="col"
							class="w-16 px-6 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>No.</th
						>
						<th
							scope="col"
							class="px-6 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Kode</th
						>
						<th
							scope="col"
							class="px-6 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Nama</th
						>
						<th
							scope="col"
							class="px-6 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Kuota</th
						>
						<th
							scope="col"
							class="px-6 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Status</th
						>
						<th
							scope="col"
							class="w-48 px-6 py-3 text-right text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Aksi</th
						>
					</tr>
				</thead>
				<tbody class="divide-y divide-gray-100">
					{#if listJenisCuti.length === 0 && !errorMessage}
						<tr>
							<td colspan="6" class="py-8 text-center text-sm text-gray-400">
								Belum ada data jenis cuti.
							</td>
						</tr>
					{:else}
						{#each listJenisCuti as jenisCuti, index (jenisCuti.id)}
							<tr class="transition-colors hover:bg-gray-50">
								<td class="px-6 py-3 text-sm font-medium text-gray-500">{index + 1}</td>
								<td class="px-6 py-3 font-mono text-sm font-medium text-gray-800"
									>{jenisCuti.kode}</td
								>
								<td class="px-6 py-3 text-sm text-gray-800">{jenisCuti.nama}</td>
								<td class="px-6 py-3 text-sm text-gray-600">
									{#each jenisCuti.kuota as k}
										<span
											class="mr-2 mb-1 inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs
                                            {k.kategori_pegawai === 'PNS'
												? 'bg-blue-100 text-blue-800'
												: ''}
                                            {k.kategori_pegawai === 'PPPK'
												? 'bg-green-100 text-green-800'
												: ''}
                                            {k.kategori_pegawai === 'PJLP'
												? 'bg-gray-100 text-gray-800'
												: ''}
                                        "
										>
											{k.kategori_pegawai}: {k.kuota_default} hari
										</span>
									{/each}
								</td>
								<td class="px-6 py-3 text-sm">
									{#if jenisCuti.is_active}
										<span
											class="inline-flex rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800"
										>
											Aktif
										</span>
									{:else}
										<span
											class="inline-flex rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-800"
										>
											Nonaktif
										</span>
									{/if}
								</td>
								<td class="flex justify-end gap-2 px-6 py-3">
									<button
										onclick={() => openModal('edit', jenisCuti)}
										class="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-700"
									>
										<!-- ✅ FIX: Tambah focusable="false" -->
										<svg
											xmlns="http://www.w3.org/2000/svg"
											class="h-4 w-4"
											fill="none"
											viewBox="0 0 24 24"
											stroke="currentColor"
											stroke-width="2"
											aria-hidden="true"
											focusable="false"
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
										disabled={isDeleting}
										onclick={() => handleDelete(jenisCuti.id, jenisCuti.nama)}
										class="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
									>
										<!-- ✅ FIX: Tambah focusable="false" -->
										<svg
											xmlns="http://www.w3.org/2000/svg"
											class="h-4 w-4"
											fill="none"
											viewBox="0 0 24 24"
											stroke="currentColor"
											stroke-width="2"
											aria-hidden="true"
											focusable="false"
										>
											<path
												stroke-linecap="round"
												stroke-linejoin="round"
												d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
											/>
										</svg>
										Hapus
									</button>
								</td>
							</tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</div>
</main>

<!-- ============================================== -->
<!-- MODAL FORM -->
<!-- ============================================== -->
<Modal
	isOpen={isModalOpen}
	title={modalMode === 'tambah' ? 'Tambah Jenis Cuti' : 'Edit Jenis Cuti'}
	onClose={closeModal}
	maxWidth="max-w-3xl"
>
	<form onsubmit={handleSubmit} class="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
		<!-- Field 1: Kode -->
		<div>
			<label for="input-kode" class="mb-1 block text-sm font-medium text-gray-700">
				Kode <span class="text-red-500" aria-hidden="true">*</span>
			</label>
			<input
				id="input-kode"
				type="text"
				bind:value={formKode}
				oninput={() => (formError = '')}
				placeholder="Contoh: TAHUNAN"
				class="w-full rounded-lg border border-gray-300 px-4 py-2 font-mono uppercase
                       transition-all outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
				autocomplete="off"
				required
			/>
			<p class="mt-1 text-xs text-gray-400">Kode unik, huruf kapital, tanpa spasi.</p>
		</div>

		<!-- Field 2: Nama -->
		<div>
			<label for="input-nama" class="mb-1 block text-sm font-medium text-gray-700">
				Nama <span class="text-red-500" aria-hidden="true">*</span>
			</label>
			<input
				id="input-nama"
				type="text"
				bind:value={formNama}
				oninput={() => (formError = '')}
				placeholder="Contoh: Cuti Tahunan"
				class="w-full rounded-lg border border-gray-300 px-4 py-2 transition-all outline-none
                       focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
				autocomplete="off"
				required
			/>
		</div>

		<!-- Field 3: Keterangan -->
		<div>
			<label for="input-keterangan" class="mb-1 block text-sm font-medium text-gray-700">
				Keterangan
			</label>
			<textarea
				id="input-keterangan"
				bind:value={formKeterangan}
				oninput={() => (formError = '')}
				placeholder="Opsional"
				rows="2"
				class="w-full resize-none rounded-lg border border-gray-300 px-4 py-2 transition-all outline-none
                       focus:border-blue-500 focus:ring-2 focus:ring-blue-500"></textarea>
		</div>

		<!-- Field 4: Is Active -->
		<div>
			<label for="input-is-active" class="flex cursor-pointer items-center gap-2 select-none">
				<input
					id="input-is-active"
					type="checkbox"
					bind:checked={formIsActive}
					class="h-4 w-4 rounded"
				/>
				<span class="text-sm font-medium text-gray-700">Aktif</span>
			</label>
		</div>

		<!-- Field 5: Kuota per Kategori -->
		<!-- ✅ FIX: Ganti <span> jadi <fieldset>+<legend> untuk semantic grouping -->
		<fieldset>
			<legend class="mb-2 block text-sm font-medium text-gray-700">
				Kuota per Kategori <span class="text-red-500" aria-hidden="true">*</span>
			</legend>
			<div class="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
				{#each formKuota as kuota, i}
					<div class="grid grid-cols-12 items-center gap-3">
						<!-- Kategori (label, bukan form field) -->
						<div class="col-span-3">
							<span
								class="inline-flex rounded px-3 py-1 text-xs font-medium
                                {kuota.kategori_pegawai === 'PNS'
									? 'bg-blue-100 text-blue-800'
									: ''}
                                {kuota.kategori_pegawai === 'PPPK'
									? 'bg-green-100 text-green-800'
									: ''}
                                {kuota.kategori_pegawai === 'PJLP'
									? 'bg-gray-200 text-gray-800'
									: ''}
                            "
							>
								{kuota.kategori_pegawai}
							</span>
						</div>

						<!-- Kuota Default -->
						<div class="col-span-3">
							<label for="input-kuota-{i}" class="mb-1 block text-xs text-gray-500">
								Kuota (hari)
							</label>
							<input
								id="input-kuota-{i}"
								type="number"
								bind:value={kuota.kuota_default}
								min="0"
								class="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm outline-none
                                       focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
							/>
						</div>

						<!-- Butuh Masa Kerja -->
						<div class="col-span-3">
							<label for="input-masa-kerja-{i}" class="mb-1 block text-xs text-gray-500">
								Min. Masa Kerja (thn)
							</label>
							<input
								id="input-masa-kerja-{i}"
								type="number"
								bind:value={kuota.butuh_masa_kerja_min}
								min="0"
								class="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm outline-none
                                       focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
							/>
						</div>

						<!-- Menghanguskan -->
						<div class="col-span-3">
							<label for="input-hanguskan-{i}" class="mt-5 flex cursor-pointer items-center gap-2">
								<input
									id="input-hanguskan-{i}"
									type="checkbox"
									bind:checked={kuota.menghanguskan_cuti_tahunan}
									class="h-4 w-4 rounded"
								/>
								<span class="text-xs text-gray-600">Hanguskan Cuti Thn</span>
							</label>
						</div>
					</div>
				{/each}
			</div>
		</fieldset>

		<!-- Error Backend -->
		{#if formError}
			<p class="mt-1.5 flex items-center gap-1 text-sm text-red-500" role="alert">
				<!-- ✅ FIX: Tambah focusable="false" -->
				<svg
					xmlns="http://www.w3.org/2000/svg"
					class="h-4 w-4"
					fill="none"
					viewBox="0 0 24 24"
					stroke="currentColor"
					stroke-width="2"
					aria-hidden="true"
					focusable="false"
				>
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
					/>
				</svg>
				{formError}
			</p>
		{/if}

		<!-- Tombol -->
		<div class="flex justify-end space-x-3 border-t border-gray-100 pt-4">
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
				class="flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors
                       hover:enabled:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
			>
				{#if isSubmitting}
					<!-- ✅ FIX: Tambah focusable="false" -->
					<svg
						class="mr-2 -ml-1 h-4 w-4 animate-spin text-white"
						xmlns="http://www.w3.org/2000/svg"
						fill="none"
						viewBox="0 0 24 24"
						aria-hidden="true"
						focusable="false"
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
					Simpan Data
				{/if}
			</button>
		</div>
	</form>
</Modal>

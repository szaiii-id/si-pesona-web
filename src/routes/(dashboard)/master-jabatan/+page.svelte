<script lang="ts">
	import type { PageData } from './$types';
	import { jabatanService } from '$lib/services/jabatanService';
	import type { Jabatan, CreateJabatanRequest, UpdateJabatanRequest } from '$lib/types/jabatan';

	// Komponen UI
	import Modal from '$lib/components/ui/Modal.svelte';
	import { confirmDialog } from '$lib/stores/confirm.svelte';

	// --- 1. STATE INISIALISASI ---
	let { data }: { data: PageData } = $props();

	// Data dari server (init sekali, update lokal setelah create/update/delete)
	let listJabatan = $state<Jabatan[]>(data.listJabatan ?? []);
	let listJenis = $state(data.listJenis ?? []); // referensi dropdown
	let listEselon = $state(data.listEselon ?? []); // referensi dropdown
	let errorMessage = $state<string | null>(data.error ?? null);

	// --- 2. STATE MODAL & FORM ---
	let isModalOpen = $state(false);
	let isSubmitting = $state(false);
	let isDeleting = $state(false);

	let modalMode = $state<'tambah' | 'edit'>('tambah');
	let formId = $state(0);
	let formNama = $state('');
	let formJenisId = $state(0);
	let formEselonId = $state(0);
	let formError = $state('');

	// Validasi reaktif: nama wajib, jenis & eselon wajib dipilih (> 0)
	let isFormValid = $derived(formNama.trim().length > 0 && formJenisId > 0 && formEselonId > 0);

	// Helper: konversi ID → nama, untuk ditampilkan di tabel
	function getNamaJenis(id: number): string {
		return listJenis.find((j: any) => j.id === id)?.nama_jenis ?? '-';
	}
	function getNamaEselon(id: number): string {
		return listEselon.find((e: any) => e.id === id)?.nama_eselon ?? '-';
	}

	// --- 3. FUNGSI KENDALI MODAL ---
	function openModal(mode: 'tambah' | 'edit', jabatan?: Jabatan) {
		modalMode = mode;
		formError = '';

		if (mode === 'edit' && jabatan) {
			formId = jabatan.id;
			formNama = jabatan.nama_jabatan;
			formJenisId = jabatan.jenis_id;
			formEselonId = jabatan.eselon_id;
		} else {
			formId = 0;
			formNama = '';
			formJenisId = 0;
			formEselonId = 0;
		}
		isModalOpen = true;
	}

	function closeModal() {
		isModalOpen = false;
		formNama = '';
		formJenisId = 0;
		formEselonId = 0;
		formId = 0;
		formError = '';
	}

	// --- 4. FUNGSI SIMPAN (CREATE / UPDATE) ---
	async function handleSubmit(event: Event) {
		event.preventDefault();

		if (isSubmitting) return;
		if (!isFormValid) return;

		isSubmitting = true;
		formError = '';

		try {
			if (modalMode === 'tambah') {
				const payload: CreateJabatanRequest = {
					nama_jabatan: formNama,
					jenis_id: formJenisId,
					eselon_id: formEselonId
				};
				const newJabatan = await jabatanService.create(payload);
				listJabatan = [...listJabatan, newJabatan];
			} else {
				const payload: UpdateJabatanRequest = {
					nama_jabatan: formNama,
					jenis_id: formJenisId,
					eselon_id: formEselonId
				};
				const updated = await jabatanService.update(formId, payload);
				const index = listJabatan.findIndex((j) => j.id === formId);
				if (index !== -1) {
					listJabatan[index] = updated;
				}
			}
			closeModal();
		} catch (error: any) {
			// Error dari backend (mis. UNIQUE constraint: nama+jenis+eselon duplikat)
			formError = error.message || 'Terjadi kesalahan saat menyimpan data.';
		} finally {
			isSubmitting = false;
		}
	}

	// --- 5. FUNGSI HAPUS (GLOBAL CONFIRM) ---
	async function handleDelete(id: number, nama: string) {
		const isConfirmed = await confirmDialog.show(
			'Hapus Jabatan',
			`Apakah Anda yakin ingin menghapus "${nama}"? Data yang sudah dihapus tidak dapat dikembalikan.`
		);

		if (!isConfirmed) return;
		if (isDeleting) return;

		isDeleting = true;
		try {
			await jabatanService.delete(id);
			listJabatan = listJabatan.filter((j) => j.id !== id);
		} catch (error: any) {
			errorMessage = error.message || 'Gagal menghapus data.';
		} finally {
			isDeleting = false;
		}
	}
</script>

<div class="mx-auto max-w-6xl p-4 md:p-6">
	<!-- Header Halaman -->
	<div class="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
		<div>
			<h1 class="text-2xl font-bold text-gray-800">Master Jabatan</h1>
			<p class="mt-1 text-sm text-gray-500">Kelola data jabatan beserta jenis dan eselonnya</p>
		</div>

		<button
			onclick={() => openModal('tambah')}
			class="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 sm:w-auto"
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
			Tambah Jabatan
		</button>
	</div>

	<!-- Alert Error Global -->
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

	<!-- Tabel Data -->
	<div class="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
		<div class="overflow-x-auto">
			<table class="w-full min-w-[700px] border-collapse text-left">
				<thead>
					<tr class="border-b border-gray-100 bg-gray-50">
						<th class="w-16 px-6 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>No.</th
						>
						<th class="px-6 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Nama Jabatan</th
						>
						<th class="px-6 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Jenis</th
						>
						<th class="px-6 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Eselon</th
						>
						<th
							class="w-56 px-6 py-3 text-right text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Aksi</th
						>
					</tr>
				</thead>
				<tbody class="divide-y divide-gray-100">
					{#if listJabatan.length === 0 && !errorMessage}
						<tr>
							<td colspan="5" class="py-8 text-center text-sm text-gray-400">
								Belum ada data jabatan.
							</td>
						</tr>
					{:else}
						{#each listJabatan as jabatan, index (jabatan.id)}
							<tr class="transition-colors hover:bg-gray-50">
								<td class="px-6 py-3 text-sm font-medium text-gray-500">{index + 1}</td>
								<td class="px-6 py-3 text-sm text-gray-800">{jabatan.nama_jabatan}</td>
								<td class="px-6 py-3 text-sm">
									<span
										class="inline-flex rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800"
									>
										{getNamaJenis(jabatan.jenis_id)}
									</span>
								</td>
								<td class="px-6 py-3 text-sm">
									<span
										class="inline-flex rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-medium text-purple-800"
									>
										{getNamaEselon(jabatan.eselon_id)}
									</span>
								</td>
								<td class="flex justify-end gap-2 px-6 py-3">
									<button
										onclick={() => openModal('edit', jabatan)}
										class="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-700"
									>
										<svg
											xmlns="http://www.w3.org/2000/svg"
											class="h-4 w-4"
											fill="none"
											viewBox="0 0 24 24"
											stroke="currentColor"
											stroke-width="2"
											><path
												stroke-linecap="round"
												stroke-linejoin="round"
												d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
											/></svg
										>
										Edit
									</button>

									<button
										disabled={isDeleting}
										onclick={() => handleDelete(jabatan.id, jabatan.nama_jabatan)}
										class="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
									>
										<svg
											xmlns="http://www.w3.org/2000/svg"
											class="h-4 w-4"
											fill="none"
											viewBox="0 0 24 24"
											stroke="currentColor"
											stroke-width="2"
											><path
												stroke-linecap="round"
												stroke-linejoin="round"
												d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
											/></svg
										>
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
</div>

<!-- ============================================== -->
<!-- KOMPONEN MODAL FORM -->
<!-- ============================================== -->
<Modal
	isOpen={isModalOpen}
	title={modalMode === 'tambah' ? 'Tambah Jabatan' : 'Edit Jabatan'}
	onClose={closeModal}
>
	<form onsubmit={handleSubmit} class="space-y-4">
		<!-- Field 1: Nama Jabatan -->
		<div>
			<!-- svelte-ignore a11y_label_has_associated_control -->
			<label class="mb-1 block text-sm font-medium text-gray-700">
				Nama Jabatan <span class="text-red-500">*</span>
			</label>
			<input
				type="text"
				bind:value={formNama}
				oninput={() => (formError = '')}
				placeholder="Contoh: Kepala Bagian Umum"
				class="w-full rounded-lg border px-4 py-2 transition-all outline-none
                       {formError
					? 'border-red-500 focus:ring-2 focus:ring-red-200'
					: 'border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500'}"
				autocomplete="off"
			/>
		</div>

		<!-- Field 2: Jenis (Dropdown) -->
		<div>
			<!-- svelte-ignore a11y_label_has_associated_control -->
			<label class="mb-1 block text-sm font-medium text-gray-700">
				Jenis Jabatan <span class="text-red-500">*</span>
			</label>
			<select
				bind:value={formJenisId}
				onchange={() => (formError = '')}
				class="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 transition-all
                       outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
			>
				<option value={0} disabled>-- Pilih Jenis --</option>
				{#each listJenis as jenis}
					<option value={jenis.id}>{jenis.nama_jenis}</option>
				{/each}
			</select>
		</div>

		<!-- Field 3: Eselon (Dropdown) -->
		<div>
			<!-- svelte-ignore a11y_label_has_associated_control -->
			<label class="mb-1 block text-sm font-medium text-gray-700">
				Eselon <span class="text-red-500">*</span>
			</label>
			<select
				bind:value={formEselonId}
				onchange={() => (formError = '')}
				class="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 transition-all
                       outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
			>
				<option value={0} disabled>-- Pilih Eselon --</option>
				{#each listEselon as eselon}
					<option value={eselon.id}>{eselon.nama_eselon}</option>
				{/each}
			</select>
		</div>

		<!-- Error Backend (mis. UNIQUE constraint duplikat) -->
		{#if formError}
			<p class="mt-1.5 flex items-center gap-1 text-sm text-red-500">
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
						d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
					/>
				</svg>
				{formError}
			</p>
		{/if}

		<div class="flex justify-end space-x-3 pt-4">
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
					Simpan Data
				{/if}
			</button>
		</div>
	</form>
</Modal>

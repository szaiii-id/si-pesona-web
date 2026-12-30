<script lang="ts">
	import type { PageData } from './$types';
	import { eselonService } from '$lib/services/eselonService';
	import type { Eselon, CreateEselonRequest, UpdateEselonRequest } from '$lib/types/eselon';

	// Komponen UI
	import Modal from '$lib/components/ui/Modal.svelte';
	import { confirmDialog } from '$lib/stores/confirm.svelte';

	// --- 1. STATE INISIALISASI ---
	let { data }: { data: PageData } = $props();

	let listEselon = $state<Eselon[]>(data.listEselon ?? []);
	let errorMessage = $state<string | null>(data.error ?? null);

	// --- 2. STATE MODAL & FORM ---
	let isModalOpen = $state(false);
	let isSubmitting = $state(false);
	let isDeleting = $state(false);

	let modalMode = $state<'tambah' | 'edit'>('tambah');
	let formId = $state(0);
	let formNama = $state('');
	let formTingkat = $state(1);
	let formError = $state('');

	// Validasi reaktif: Tombol simpan hanya aktif jika input tidak kosong/hanya spasi
	// ← UPDATE: cek tingkat 1-10
	let isFormValid = $derived(formNama.trim().length > 0 && formTingkat >= 1 && formTingkat <= 10);

	// --- 3. FUNGSI KENDALI MODAL ---
	function openModal(mode: 'tambah' | 'edit', eselon?: Eselon) {
		modalMode = mode;
		formError = '';

		if (mode === 'edit' && eselon) {
			formId = eselon.id;
			formNama = eselon.nama_eselon;
			formTingkat = eselon.tingkat;
		} else {
			formId = 0;
			formNama = '';
			formTingkat = 1;
		}
		isModalOpen = true;
	}

	function closeModal() {
		isModalOpen = false;
		formNama = '';
		formTingkat = 1;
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
				const payload: CreateEselonRequest = {
					nama_eselon: formNama,
					tingkat: formTingkat
				};
				const newEselon = await eselonService.create(payload);
				listEselon = [...listEselon, newEselon];
			} else {
				const payload: UpdateEselonRequest = {
					nama_eselon: formNama,
					tingkat: formTingkat
				};
				const updatedEselon = await eselonService.update(formId, payload);
				const index = listEselon.findIndex((e) => e.id === formId);
				if (index !== -1) {
					listEselon[index] = updatedEselon;
				}
			}
			closeModal();
		} catch (error: any) {
			formError = error.message || 'Terjadi kesalahan saat menyimpan data.';
		} finally {
			isSubmitting = false;
		}
	}

	// --- 5. FUNGSI HAPUS (MENGGUNAKAN GLOBAL CONFIRM) ---
	async function handleDelete(id: number, nama: string) {
		const isConfirmed = await confirmDialog.show(
			'Hapus Eselon',
			`Apakah Anda yakin ingin menghapus "${nama}"? Data yang sudah dihapus tidak dapat dikembalikan.`
		);

		if (!isConfirmed) return;
		if (isDeleting) return;

		isDeleting = true;
		try {
			await eselonService.delete(id);
			listEselon = listEselon.filter((e) => e.id !== id);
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
			<h1 class="text-2xl font-bold text-gray-800">Master Eselon</h1>
			<p class="mt-1 text-sm text-gray-500">
				Kelola data tingkat eselonisasi pegawai di lingkungan instansi
			</p>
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
			Tambah Eselon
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
			<table class="w-full min-w-[600px] border-collapse text-left">
				<thead>
					<tr class="border-b border-gray-100 bg-gray-50">
						<th class="w-16 px-6 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>No.</th
						>
						<th class="w-24 px-6 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Tingkat</th
						>
						<th class="px-6 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Nama Eselon</th
						>
						<th
							class="w-56 px-6 py-3 text-right text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Aksi</th
						>
					</tr>
				</thead>
				<tbody class="divide-y divide-gray-100">
					{#if listEselon.length === 0 && !errorMessage}
						<tr>
							<td colspan="4" class="py-8 text-center text-sm text-gray-400">
								Belum ada data eselon.
							</td>
						</tr>
					{:else}
						{#each listEselon as eselon, index (eselon.id)}
							<tr class="transition-colors hover:bg-gray-50">
								<td class="px-6 py-3 text-sm font-medium text-gray-500">{index + 1}</td>
								<td class="px-6 py-3 text-sm text-gray-800">
									<span
										class="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800"
									>
										Tingkat {eselon.tingkat}
									</span>
								</td>
								<td class="px-6 py-3 text-sm text-gray-800">{eselon.nama_eselon}</td>
								<td class="flex justify-end gap-2 px-6 py-3">
									<button
										onclick={() => openModal('edit', eselon)}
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
										onclick={() => handleDelete(eselon.id, eselon.nama_eselon)}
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
	title={modalMode === 'tambah' ? 'Tambah Eselon' : 'Edit Eselon'}
	onClose={closeModal}
>
	<form onsubmit={handleSubmit} class="space-y-4">
		<!-- ← Field Tingkat: 10 opsi -->
		<div>
			<!-- svelte-ignore a11y_label_has_associated_control -->
			<label class="mb-1 block text-sm font-medium text-gray-700">
				Tingkat <span class="text-red-500">*</span>
			</label>
			<select
				bind:value={formTingkat}
				onchange={() => (formError = '')}
				class="w-full rounded-lg border border-gray-300 px-4 py-2 transition-all outline-none
                       focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
			>
				{#each Array.from({ length: 10 }, (_, i) => i + 1) as t}
					<option value={t}>Tingkat {t}</option>
				{/each}
			</select>
		</div>

		<div>
			<!-- svelte-ignore a11y_label_has_associated_control -->
			<label class="mb-1 block text-sm font-medium text-gray-700">
				Nama Eselon <span class="text-red-500">*</span>
			</label>

			<input
				type="text"
				bind:value={formNama}
				oninput={() => (formError = '')}
				placeholder="Contoh: Eselon I.a"
				class="w-full rounded-lg border px-4 py-2 transition-all outline-none
                       {formError
					? 'border-red-500 focus:ring-2 focus:ring-red-200'
					: 'border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500'}"
				autocomplete="off"
			/>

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
		</div>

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

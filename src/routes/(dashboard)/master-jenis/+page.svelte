<script lang="ts">
	import type { PageData } from './$types';
	import { jenisService } from '$lib/services/jenisService';
	import type { Jenis, CreateJenisRequest, UpdateJenisRequest } from '$lib/types/jenis';

	// Komponen UI
	import Modal from '$lib/components/ui/Modal.svelte';
	import { confirmDialog } from '$lib/stores/confirm.svelte';

	// --- 1. STATE INISIALISASI ---
	let { data }: { data: PageData } = $props();

	// Inisialisasi SEKALI dari data server.
	// Setelah ini, listJenis adalah milik komponen ini.
	// Tidak ada $effect yang menimpa, sehingga perubahan lokal (create/update/delete)
	// tidak akan hilang saat data dari server re-emit.
	let listJenis = $state<Jenis[]>(data.listJenis ?? []);
	let errorMessage = $state<string | null>(data.error ?? null);

	// --- 2. STATE MODAL & FORM ---
	let isModalOpen = $state(false);
	let isSubmitting = $state(false);
	let isDeleting = $state(false);

	let modalMode = $state<'tambah' | 'edit'>('tambah');
	let formId = $state(0);
	let formNama = $state('');
	let formError = $state(''); // Menampung error dari backend untuk form

	// Validasi reaktif: Tombol simpan hanya aktif jika input tidak kosong/hanya spasi
	let isFormValid = $derived(formNama.trim().length > 0);

	// --- 3. FUNGSI KENDALI MODAL ---
	function openModal(mode: 'tambah' | 'edit', jenis?: Jenis) {
		modalMode = mode;
		formError = ''; // Bersihkan sisa error sebelumnya

		if (mode === 'edit' && jenis) {
			formId = jenis.id;
			formNama = jenis.nama_jenis;
		} else {
			formId = 0;
			formNama = '';
		}
		isModalOpen = true;
	}

	function closeModal() {
		isModalOpen = false;
		formNama = '';
		formId = 0;
		formError = '';
	}

	// --- 4. FUNGSI SIMPAN (CREATE / UPDATE) ---
	async function handleSubmit(event: Event) {
		event.preventDefault();

		// Anti Race-Condition & Validasi Akhir
		if (isSubmitting) return;
		if (!isFormValid) return;

		isSubmitting = true;
		formError = ''; // Reset error sebelum HTTP Request

		try {
			if (modalMode === 'tambah') {
				const payload: CreateJenisRequest = { nama_jenis: formNama };
				const newJenis = await jenisService.create(payload);
				listJenis = [...listJenis, newJenis];
			} else {
				const payload: UpdateJenisRequest = { nama_jenis: formNama };
				const updatedJenis = await jenisService.update(formId, payload);
				const index = listJenis.findIndex((j) => j.id === formId);
				if (index !== -1) {
					listJenis[index] = updatedJenis;
				}
			}
			closeModal();
		} catch (error: any) {
			// Tangkap error dari backend, tampilkan di bawah field input
			formError = error.message || 'Terjadi kesalahan saat menyimpan data.';
		} finally {
			isSubmitting = false;
		}
	}

	// --- 5. FUNGSI HAPUS (MENGGUNAKAN GLOBAL CONFIRM) ---
	async function handleDelete(id: number, nama: string) {
		// Panggil Global Confirm Dialog berbasis Promise
		const isConfirmed = await confirmDialog.show(
			'Hapus Jenis',
			`Apakah Anda yakin ingin menghapus "${nama}"? Data yang sudah dihapus tidak dapat dikembalikan.`
		);

		if (!isConfirmed) return; // User klik Batal
		if (isDeleting) return; // Anti Race-Condition

		isDeleting = true;
		try {
			await jenisService.delete(id);
			listJenis = listJenis.filter((j) => j.id !== id);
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
			<h1 class="text-2xl font-bold text-gray-800">Master Jenis</h1>
			<p class="mt-1 text-sm text-gray-500">Kelola data jenis pegawai di lingkungan instansi</p>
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
			Tambah Jenis
		</button>
	</div>

	<!-- Alert Error Global (Hanya untuk error Load Data / Hapus) -->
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

	<!-- Tabel Data (Responsif dengan overflow-x-auto) -->
	<div class="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
		<div class="overflow-x-auto">
			<table class="w-full min-w-[600px] border-collapse text-left">
				<thead>
					<tr class="border-b border-gray-100 bg-gray-50">
						<th class="w-16 px-6 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>No.</th
						>
						<th class="px-6 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Nama Jenis</th
						>
						<th
							class="w-56 px-6 py-3 text-right text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Aksi</th
						>
					</tr>
				</thead>
				<tbody class="divide-y divide-gray-100">
					{#if listJenis.length === 0 && !errorMessage}
						<tr>
							<td colspan="3" class="py-8 text-center text-sm text-gray-400">
								Belum ada data jenis.
							</td>
						</tr>
					{:else}
						{#each listJenis as jenis, index (jenis.id)}
							<tr class="transition-colors hover:bg-gray-50">
								<!-- Nomor urut dihitung dari index -->
								<td class="px-6 py-3 text-sm font-medium text-gray-500">{index + 1}</td>
								<td class="px-6 py-3 text-sm text-gray-800">{jenis.nama_jenis}</td>
								<td class="flex justify-end gap-2 px-6 py-3">
									<button
										onclick={() => openModal('edit', jenis)}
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
										onclick={() => handleDelete(jenis.id, jenis.nama_jenis)}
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
	title={modalMode === 'tambah' ? 'Tambah Jenis' : 'Edit Jenis'}
	onClose={closeModal}
>
	<form onsubmit={handleSubmit} class="space-y-4">
		<div>
			<!-- svelte-ignore a11y_label_has_associated_control -->
			<label class="mb-1 block text-sm font-medium text-gray-700">
				Nama Jenis <span class="text-red-500">*</span>
			</label>

			<!-- Dinamis Class: Border merah jika ada error backend -->
			<!-- oninput: Hapus error seketika saat user mulai mengetik ulang -->
			<input
				type="text"
				bind:value={formNama}
				oninput={() => (formError = '')}
				placeholder="Contoh: Struktural"
				class="w-full rounded-lg border px-4 py-2 transition-all outline-none
                       {formError
					? 'border-red-500 focus:ring-2 focus:ring-red-200'
					: 'border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500'}"
				autocomplete="off"
			/>

			<!-- Tampilkan error backend di bawah input form -->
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

			<!-- Tombol dinonaktifkan saat loading ATAU jika validasi depan (isFormValid) gagal -->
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

<script lang="ts">
    import type { PageData } from './$types';
    import { satkerService } from '$lib/services/satkerService';
    import type { Satker, CreateSatkerRequest, UpdateSatkerRequest } from '$lib/types/satker';

    // Komponen UI
    import Modal from '$lib/components/ui/Modal.svelte';
    import { confirmDialog } from '$lib/stores/confirm.svelte';

    // --- 1. STATE INISIALISASI ---
    let { data }: { data: PageData } = $props();

    // svelte-ignore state_referenced_locally
    let satkers = $state<Satker[]>(data.satkers ?? []);
    // svelte-ignore state_referenced_locally
    let errorMessage = $state<string | null>(data.error ?? null);

    // --- 2. STATE MODAL & FORM ---
    let isModalOpen = $state(false);
    let isSubmitting = $state(false);
    let isDeleting = $state(false);

    let modalMode = $state<'tambah' | 'edit'>('tambah');
    let formId = $state(0);
    let formNama = $state('');
    let formAlias = $state('');
    let formError = $state('');

    // Validasi reaktif: Tombol simpan hanya aktif jika input tidak kosong/hanya spasi
    let isFormValid = $derived(formNama.trim().length > 0);

    // --- 3. FUNGSI KENDALI MODAL ---
    function openModal(mode: 'tambah' | 'edit', satker?: Satker) {
        modalMode = mode;
        formError = '';

        if (mode === 'edit' && satker) {
            formId = satker.id;
            formNama = satker.nama_satuan_kerja;
            formAlias = satker.alias;
        } else {
            formId = 0;
            formNama = '';
            formAlias = '';
        }
        isModalOpen = true;
    }

    function closeModal() {
        isModalOpen = false;
        formNama = '';
        formAlias = '';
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
                const payload: CreateSatkerRequest = {
                    nama_satuan_kerja: formNama,
                    alias: formAlias
                };
                const newSatker = await satkerService.create(payload);
                satkers = [...satkers, newSatker];
            } else {
                const payload: UpdateSatkerRequest = {
                    nama_satuan_kerja: formNama,
                    alias: formAlias
                };
                const updatedSatker = await satkerService.update(formId, payload);
                const index = satkers.findIndex((s) => s.id === formId);
                if (index !== -1) {
                    satkers[index] = updatedSatker;
                }
            }
            closeModal();
        } catch (error: unknown) {
            formError =
                error instanceof Error
                    ? error.message
                    : 'Terjadi kesalahan saat menyimpan data.';
        } finally {
            isSubmitting = false;
        }
    }

    // --- 5. FUNGSI HAPUS (MENGGUNAKAN GLOBAL CONFIRM) ---
    async function handleDelete(id: number, nama: string) {
        const isConfirmed = await confirmDialog.show(
            'Hapus Satuan Kerja',
            `Apakah Anda yakin ingin menghapus "${nama}"? Data yang sudah dihapus tidak dapat dikembalikan.`
        );

        if (!isConfirmed) return;
        if (isDeleting) return;

        isDeleting = true;
        try {
            await satkerService.delete(id);
            satkers = satkers.filter((s) => s.id !== id);
        } catch (error: unknown) {
            errorMessage =
                error instanceof Error ? error.message : 'Gagal menghapus data.';
        } finally {
            isDeleting = false;
        }
    }
</script>

<div class="p-4 md:p-6 max-w-6xl mx-auto">
    <!-- Header Halaman -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div>
            <h1 class="text-2xl font-bold text-gray-800">Master Satuan Kerja</h1>
            <p class="text-sm text-gray-500 mt-1">Kelola data unit kerja di lingkungan instansi</p>
        </div>

        <button
            type="button"
            data-testid="btn-tambah-satker"
            onclick={() => openModal('tambah')}
            class="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-sm flex items-center justify-center gap-2"
        >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Tambah Satker
        </button>
    </div>

    <!-- Alert Error Global -->
    {#if errorMessage}
        <div
            data-testid="global-error-alert"
            class="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded-r-md flex justify-between items-center"
        >
            <p class="text-sm text-red-700">{errorMessage}</p>
            <button
                type="button"
                onclick={() => (errorMessage = null)}
                aria-label="Tutup error"
                class="text-red-500 hover:text-red-700 transition-colors"
            >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </div>
    {/if}

    <!-- Tabel Data -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse min-w-[600px]" data-testid="satker-table">
                <thead>
                    <tr class="bg-gray-50 border-b border-gray-100">
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider w-16">No.</th>
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider w-32">Alias</th>
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Nama Satuan Kerja</th>
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right w-56">Aksi</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                    {#if satkers.length === 0 && !errorMessage}
                        <tr data-testid="empty-row">
                            <td colspan="4" class="py-8 text-center text-gray-400 text-sm">
                                Belum ada data satuan kerja.
                            </td>
                        </tr>
                    {:else}
                        {#each satkers as satker, index (satker.id)}
                            <tr
                                class="hover:bg-gray-50 transition-colors"
                                data-testid="satker-row"
                                data-satker-id={satker.id}
                            >
                                <td class="py-3 px-6 text-sm text-gray-500 font-medium">{index + 1}</td>
                                <td class="py-3 px-6" data-testid="satker-alias">
                                    {#if satker.alias}
                                        <span class="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                                            {satker.alias}
                                        </span>
                                    {:else}
                                        <span class="text-sm text-gray-400">-</span>
                                    {/if}
                                </td>
                                <td class="py-3 px-6 text-sm text-gray-800" data-testid="satker-nama">
                                    {satker.nama_satuan_kerja}
                                </td>
                                <td class="py-3 px-6 flex justify-end gap-2">
                                    <button
                                        type="button"
                                        data-testid="btn-edit-satker"
                                        onclick={() => openModal('edit', satker)}
                                        class="flex items-center gap-1.5 px-3 py-1.5 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-md text-sm font-medium transition-colors"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                            <path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                        </svg>
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        data-testid="btn-hapus-satker"
                                        disabled={isDeleting}
                                        onclick={() => handleDelete(satker.id, satker.nama_satuan_kerja)}
                                        class="flex items-center gap-1.5 px-3 py-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md text-sm font-medium transition-colors disabled:opacity-50"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                            <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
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
</div>

<!-- ============================================== -->
<!-- KOMPONEN MODAL FORM -->
<!-- ============================================== -->
<Modal
    isOpen={isModalOpen}
    title={modalMode === 'tambah' ? 'Tambah Satuan Kerja' : 'Edit Satuan Kerja'}
    onClose={closeModal}
>
    <form onsubmit={handleSubmit} class="space-y-4" data-testid="satker-form">
        <div>
            <label
                for="input-nama-satker"
                class="block text-sm font-medium text-gray-700 mb-1"
            >
                Nama Satuan Kerja <span class="text-red-500">*</span>
            </label>

            <input
                id="input-nama-satker"
                data-testid="input-nama-satker"
                type="text"
                bind:value={formNama}
                oninput={() => (formError = '')}
                placeholder="Contoh: Sub Bagian Umum dan Kepegawaian"
                class="w-full px-4 py-2 border rounded-lg outline-none transition-all
                       {formError ? 'border-red-500 focus:ring-2 focus:ring-red-200' : 'border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500'}"
                autocomplete="off"
            />
        </div>

        <div>
            <label
                for="input-alias-satker"
                class="block text-sm font-medium text-gray-700 mb-1"
            >
                Alias / Singkatan
                <span class="text-gray-400 font-normal">(opsional)</span>
            </label>

            <input
                id="input-alias-satker"
                data-testid="input-alias-satker"
                type="text"
                bind:value={formAlias}
                oninput={() => (formError = '')}
                placeholder="Contoh: Unpeg"
                maxlength="50"
                class="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none transition-all
                       focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                autocomplete="off"
            />

            <p class="text-xs text-gray-400 mt-1">
                Singkatan untuk tampilan tabel & dropdown. Contoh: Unpeg, Renkeu, Disparda.
            </p>

            {#if formError}
                <p
                    data-testid="form-error-message"
                    class="text-sm text-red-500 mt-1.5 flex items-center gap-1"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    {formError}
                </p>
            {/if}
        </div>

        <div class="flex justify-end space-x-3 pt-4">
            <button
                type="button"
                data-testid="btn-batal"
                onclick={closeModal}
                class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
                Batal
            </button>

            <button
                type="submit"
                data-testid="btn-simpan"
                disabled={isSubmitting || !isFormValid}
                class="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg transition-colors flex items-center
                       disabled:opacity-50 disabled:cursor-not-allowed hover:enabled:bg-blue-700"
            >
                {#if isSubmitting}
                    <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Menyimpan...
                {:else}
                    Simpan Data
                {/if}
            </button>
        </div>
    </form>
</Modal>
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
    let listJenis   = $state(data.listJenis ?? []);   // referensi dropdown
    let listEselon  = $state(data.listEselon ?? []);  // referensi dropdown
    let errorMessage = $state<string | null>(data.error ?? null);

    // --- 2. STATE MODAL & FORM ---
    let isModalOpen = $state(false);
    let isSubmitting = $state(false);
    let isDeleting   = $state(false);

    let modalMode = $state<'tambah' | 'edit'>('tambah');
    let formId        = $state(0);
    let formNama      = $state('');
    let formJenisId   = $state(0);
    let formEselonId  = $state(0);
    let formError     = $state('');

    // Validasi reaktif: nama wajib, jenis & eselon wajib dipilih (> 0)
    let isFormValid = $derived(
        formNama.trim().length > 0 &&
        formJenisId > 0 &&
        formEselonId > 0
    );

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
            formId       = jabatan.id;
            formNama     = jabatan.nama_jabatan;
            formJenisId  = jabatan.jenis_id;
            formEselonId = jabatan.eselon_id;
        } else {
            formId       = 0;
            formNama     = '';
            formJenisId  = 0;
            formEselonId = 0;
        }
        isModalOpen = true;
    }

    function closeModal() {
        isModalOpen  = false;
        formNama     = '';
        formJenisId  = 0;
        formEselonId = 0;
        formId       = 0;
        formError    = '';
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
                const index = listJabatan.findIndex(j => j.id === formId);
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
            listJabatan = listJabatan.filter(j => j.id !== id);
        } catch (error: any) {
            errorMessage = error.message || 'Gagal menghapus data.';
        } finally {
            isDeleting = false;
        }
    }
</script>

<div class="p-4 md:p-6 max-w-6xl mx-auto">
    <!-- Header Halaman -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div>
            <h1 class="text-2xl font-bold text-gray-800">Master Jabatan</h1>
            <p class="text-sm text-gray-500 mt-1">Kelola data jabatan beserta jenis dan eselonnya</p>
        </div>

        <button
            onclick={() => openModal('tambah')}
            class="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-sm flex items-center justify-center gap-2"
        >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Tambah Jabatan
        </button>
    </div>

    <!-- Alert Error Global -->
    {#if errorMessage}
        <div class="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded-r-md flex justify-between items-center">
            <p class="text-sm text-red-700">{errorMessage}</p>
            <button
                onclick={() => errorMessage = null}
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
            <table class="w-full text-left border-collapse min-w-[700px]">
                <thead>
                    <tr class="bg-gray-50 border-b border-gray-100">
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider w-16">No.</th>
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Nama Jabatan</th>
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Jenis</th>
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Eselon</th>
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right w-56">Aksi</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                    {#if listJabatan.length === 0 && !errorMessage}
                        <tr>
                            <td colspan="5" class="py-8 text-center text-gray-400 text-sm">
                                Belum ada data jabatan.
                            </td>
                        </tr>
                    {:else}
                        {#each listJabatan as jabatan, index (jabatan.id)}
                            <tr class="hover:bg-gray-50 transition-colors">
                                <td class="py-3 px-6 text-sm text-gray-500 font-medium">{index + 1}</td>
                                <td class="py-3 px-6 text-sm text-gray-800">{jabatan.nama_jabatan}</td>
                                <td class="py-3 px-6 text-sm">
                                    <span class="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                        {getNamaJenis(jabatan.jenis_id)}
                                    </span>
                                </td>
                                <td class="py-3 px-6 text-sm">
                                    <span class="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                        {getNamaEselon(jabatan.eselon_id)}
                                    </span>
                                </td>
                                <td class="py-3 px-6 flex justify-end gap-2">
                                    <button
                                        onclick={() => openModal('edit', jabatan)}
                                        class="flex items-center gap-1.5 px-3 py-1.5 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-md text-sm font-medium transition-colors"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                                        Edit
                                    </button>

                                    <button
                                        disabled={isDeleting}
                                        onclick={() => handleDelete(jabatan.id, jabatan.nama_jabatan)}
                                        class="flex items-center gap-1.5 px-3 py-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md text-sm font-medium transition-colors disabled:opacity-50"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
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
            <label class="block text-sm font-medium text-gray-700 mb-1">
                Nama Jabatan <span class="text-red-500">*</span>
            </label>
            <input
                type="text"
                bind:value={formNama}
                oninput={() => formError = ''}
                placeholder="Contoh: Kepala Bagian Umum"
                class="w-full px-4 py-2 border rounded-lg outline-none transition-all
                       {formError ? 'border-red-500 focus:ring-2 focus:ring-red-200' : 'border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500'}"
                autocomplete="off"
            />
        </div>

        <!-- Field 2: Jenis (Dropdown) -->
        <div>
            <!-- svelte-ignore a11y_label_has_associated_control -->
            <label class="block text-sm font-medium text-gray-700 mb-1">
                Jenis Jabatan <span class="text-red-500">*</span>
            </label>
            <select
                bind:value={formJenisId}
                onchange={() => formError = ''}
                class="w-full px-4 py-2 border rounded-lg outline-none transition-all bg-white
                       border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
            <label class="block text-sm font-medium text-gray-700 mb-1">
                Eselon <span class="text-red-500">*</span>
            </label>
            <select
                bind:value={formEselonId}
                onchange={() => formError = ''}
                class="w-full px-4 py-2 border rounded-lg outline-none transition-all bg-white
                       border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
                <option value={0} disabled>-- Pilih Eselon --</option>
                {#each listEselon as eselon}
                    <option value={eselon.id}>{eselon.nama_eselon}</option>
                {/each}
            </select>
        </div>

        <!-- Error Backend (mis. UNIQUE constraint duplikat) -->
        {#if formError}
            <p class="text-sm text-red-500 mt-1.5 flex items-center gap-1">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                {formError}
            </p>
        {/if}

        <div class="flex justify-end space-x-3 pt-4">
            <button
                type="button"
                onclick={closeModal}
                class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
                Batal
            </button>

            <button
                type="submit"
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
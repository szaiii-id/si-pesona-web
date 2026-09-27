<script lang="ts">
    import type { PageData } from './$types';
    import { goto } from '$app/navigation';
    import { pegawaiService } from '$lib/services/pegawaiService';
    import type { Pegawai } from '$lib/types/pegawai';
    import { user } from '$lib/stores/authStore';

    import PegawaiForm from '$lib/components/pegawai/PegawaiForm.svelte';
    import EditNIPModal from '$lib/components/pegawai/EditNIPModal.svelte';
    import { confirmDialog } from '$lib/stores/confirm.svelte';

    // ==========================================
    // 1. STATE INISIALISASI
    // ==========================================
    let { data }: { data: PageData } = $props();

    let listPegawai = $state<Pegawai[]>(data.pegawaiList.data ?? []);
    let pagination = $state(data.pegawaiList.pagination);
    let errorMessage = $state<string | null>(data.error ?? null);
    let searchInput = $state(data.search ?? '');

    let listStatus = $state(data.statusList ?? []);
    let listGolongan = $state(data.golonganList ?? []);
    let listJabatan = $state(data.jabatanList ?? []);
    let listSatker = $state(data.satkerList ?? []);

    // ==========================================
    // 1b. SYNC STATE SAAT DATA SERVER BERUBAH
    // ==========================================
    $effect(() => {
        listPegawai = data.pegawaiList.data ?? [];
        pagination = data.pegawaiList.pagination;
        errorMessage = data.error ?? null;
        searchInput = data.search ?? '';

        listStatus = data.statusList ?? [];
        listGolongan = data.golonganList ?? [];
        listJabatan = data.jabatanList ?? [];
        listSatker = data.satkerList ?? [];
    });

    // ==========================================
    // 1c. DEBOUNCE SEARCH
    // ==========================================
    let debounceTimer: ReturnType<typeof setTimeout>;

    $effect(() => {
        const trimmed = searchInput.trim();
        if (trimmed === (data.search ?? '')) return;

        clearTimeout(debounceTimer);

        debounceTimer = setTimeout(() => {
            const params = new URLSearchParams({
                search: trimmed,
                page: '1',
                limit: String(pagination.limit)
            });
            goto(`/pegawai?${params}`, { invalidateAll: true, keepFocus: true });
        }, 400);

        return () => clearTimeout(debounceTimer);
    });

    // ==========================================
    // 2. STATE MODAL FORM
    // ==========================================
    let isModalOpen = $state(false);
    let modalMode = $state<'tambah' | 'edit'>('tambah');
    let editingPegawai = $state<Pegawai | null>(null);
    let isDeleting = $state(false);

    // ==========================================
    // 2b. STATE MODAL EDIT NIP
    // ==========================================
    let isEditNIPOpen = $state(false);
    let editNIPPegawai = $state<Pegawai | null>(null);

    // ==========================================
    // 3. HANDLER: BUKA MODAL FORM
    // ==========================================
    function openTambah() {
        modalMode = 'tambah';
        editingPegawai = null;
        isModalOpen = true;
    }

    function openEdit(p: Pegawai) {
        modalMode = 'edit';
        editingPegawai = p;
        isModalOpen = true;
    }

    function closeModal() {
        isModalOpen = false;
        editingPegawai = null;
    }

    // ==========================================
    // 3b. HANDLER: BUKA MODAL EDIT NIP
    // ==========================================
    function openEditNIP(p: Pegawai) {
        editNIPPegawai = p;
        isEditNIPOpen = true;
    }

    function closeEditNIP() {
        isEditNIPOpen = false;
        editNIPPegawai = null;
    }

    function handleEditNIPSuccess(updated: Pegawai) {
        const idx = listPegawai.findIndex((x) => x.id === updated.id);
        if (idx !== -1) listPegawai[idx] = updated;
        closeEditNIP();
    }

    // ==========================================
    // 4. HANDLER: SUKSES SIMPAN FORM
    // ==========================================
    function handleSuccess(p: Pegawai, mode: 'tambah' | 'edit') {
        if (mode === 'tambah') {
            listPegawai = [...listPegawai, p];
            pagination = { ...pagination, total: pagination.total + 1 };
        } else {
            const idx = listPegawai.findIndex((x) => x.id === p.id);
            if (idx !== -1) listPegawai[idx] = p;
        }
        closeModal();
    }

    // ==========================================
    // 5. HANDLER: HAPUS
    // ==========================================
    async function handleDelete(id: number, nama: string) {
        const confirmed = await confirmDialog.show(
            'Hapus Pegawai',
            `Apakah Anda yakin ingin menghapus "${nama}"? Data yang sudah dihapus tidak dapat dikembalikan.`
        );
        if (!confirmed) return;
        if (isDeleting) return;

        isDeleting = true;
        try {
            await pegawaiService.delete(id);
            listPegawai = listPegawai.filter((p) => p.id !== id);
            pagination = { ...pagination, total: Math.max(0, pagination.total - 1) };
        } catch (error: unknown) {
            errorMessage =
                error instanceof Error ? error.message : 'Gagal menghapus data.';
        } finally {
            isDeleting = false;
        }
    }

    // ==========================================
    // 6. RESET SEARCH
    // ==========================================
    function resetSearch() {
        searchInput = '';
    }

    // ==========================================
    // 7. PAGINATION
    // ==========================================
    function goToPage(page: number) {
        if (page < 1 || page > pagination.total_pages) return;
        const params = new URLSearchParams({
            search: data.search ?? '',
            page: String(page),
            limit: String(pagination.limit)
        });
        goto(`/pegawai?${params}`, { invalidateAll: true });
    }

    // ==========================================
    // 8. HELPER
    // ==========================================
    function getNamaStatus(id: number): string {
        return listStatus.find((s: any) => s.id === id)?.nama_status ?? '-';
    }
</script>

<div class="p-4 md:p-6 max-w-7xl mx-auto">
    <!-- Header -->
    <div class="mb-6">
        <h1 class="text-2xl font-bold text-gray-800">Data Pegawai</h1>
        <p class="text-sm text-gray-500 mt-1">
            Kelola data pegawai beserta riwayat golongan & jabatan
        </p>
    </div>

<!-- Baris: Search + Tombol Tambah + Import/Export -->
    <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-4">
        <div class="relative flex-1 max-w-md">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>

            <input
                type="text"
                bind:value={searchInput}
                placeholder="Cari nama atau NIP..."
                class="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg
                       focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />

            {#if searchInput}
                <button
                    type="button"
                    onclick={resetSearch}
                    class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600
                           transition-colors p-1 rounded-full hover:bg-gray-100"
                    aria-label="Hapus pencarian"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            {/if}
        </div>

        <div class="flex items-center gap-2 shrink-0">
            <!-- Tombol Import/Export — admin only -->
            {#if $user?.role === 'admin'}
                <a
                    href="/pegawai/import-export"
                    class="bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2.5 rounded-lg
                           text-sm font-medium transition-colors flex items-center justify-center gap-2"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    Import/Export
                </a>
            {/if}

            <button
                onclick={openTambah}
                class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium
                       transition-colors shadow-sm flex items-center justify-center gap-2"
            >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                Tambah Pegawai
            </button>
        </div>
    </div>

    <!-- Info sedang mencari -->
    {#if searchInput && searchInput.trim() !== (data.search ?? '')}
        <p class="text-xs text-gray-400 mb-4 ml-1 flex items-center gap-1">
            <svg class="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Mencari...
        </p>
    {/if}

    <!-- Alert Error -->
    {#if errorMessage}
        <div class="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded-r-md flex justify-between items-center">
            <p class="text-sm text-red-700">{errorMessage}</p>
            <button
                onclick={() => (errorMessage = null)}
                aria-label="Tutup error"
                class="text-red-500 hover:text-red-700"
            >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </div>
    {/if}

    <!-- Tabel -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse min-w-[900px]">
                <thead>
                    <tr class="bg-gray-50 border-b border-gray-100">
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider w-16">No.</th>
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Nama</th>
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">NIP</th>
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right w-72">Aksi</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                    {#if listPegawai.length === 0 && !errorMessage}
                        <tr>
                            <td colspan="5" class="py-8 text-center text-gray-400 text-sm">
                                {data.search
                                    ? `Tidak ada pegawai dengan kata kunci "${data.search}".`
                                    : 'Belum ada data pegawai.'}
                            </td>
                        </tr>
                    {:else}
                        {#each listPegawai as pegawai, index (pegawai.id)}
                            <tr class="hover:bg-gray-50 transition-colors">
                                <td class="py-3 px-6 text-sm text-gray-500 font-medium">
                                    {(pagination.page - 1) * pagination.limit + index + 1}
                                </td>
                                <td class="py-3 px-6 text-sm text-gray-800">
                                    {#if pegawai.gelar_depan}{pegawai.gelar_depan} {/if}
                                    <span class="font-medium">{pegawai.nama}</span>
                                    {#if pegawai.gelar_belakang}, {pegawai.gelar_belakang}{/if}
                                </td>
                                <td class="py-3 px-6 text-sm text-gray-600 font-mono">
                                    {pegawai.nip || '-'}
                                </td>
                                <td class="py-3 px-6 text-sm">
                                    <span class="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                        {pegawai.status_pegawai || getNamaStatus(pegawai.status_pegawai_id)}
                                    </span>
                                </td>
                                <td class="py-3 px-6">
                                    <div class="flex flex-col items-end gap-1.5">
                                        <!-- Baris 1: Golongan, Jabatan, Audit NIP -->
                                        <div class="flex items-center gap-1.5">
                                            <a
                                                href={`/pegawai/${pegawai.id}/riwayat-golongan`}
                                                class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                                                       text-emerald-700 bg-emerald-50 hover:bg-emerald-100
                                                       transition-all duration-200"
                                                title="Riwayat Golongan"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                                                    <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                                                </svg>
                                                Golongan
                                            </a>

                                            <a
                                                href={`/pegawai/${pegawai.id}/riwayat-jabatan`}
                                                class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                                                       text-purple-700 bg-purple-50 hover:bg-purple-100
                                                       transition-all duration-200"
                                                title="Riwayat Jabatan"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                                                    <path stroke-linecap="round" stroke-linejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                                </svg>
                                                Jabatan
                                            </a>

                                            {#if $user?.role === 'admin'}
                                                <a
                                                    href={`/pegawai/${pegawai.id}/audit-nip`}
                                                    class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                                                           text-slate-700 bg-slate-50 hover:bg-slate-100
                                                           transition-all duration-200"
                                                    title="Riwayat Audit NIP"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                                                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                    </svg>
                                                    Audit NIP
                                                </a>
                                            {/if}
                                        </div>

                                        <!-- Baris 2: Edit NIP, Edit, Hapus -->
                                        <div class="flex items-center gap-1.5">
                                            {#if $user?.role === 'admin'}
                                                <button
                                                    onclick={() => openEditNIP(pegawai)}
                                                    class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                                                           text-amber-700 bg-amber-50 hover:bg-amber-100
                                                           transition-all duration-200"
                                                    title="Edit NIP Pegawai"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                                                        <path stroke-linecap="round" stroke-linejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                                                    </svg>
                                                    Edit NIP
                                                </button>
                                            {/if}

                                            <button
                                                onclick={() => openEdit(pegawai)}
                                                class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                                                       text-blue-700 bg-blue-50 hover:bg-blue-100
                                                       transition-all duration-200"
                                                title="Edit Pegawai"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                                                    <path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                </svg>
                                                Edit
                                            </button>

                                            <button
                                                disabled={isDeleting}
                                                onclick={() => handleDelete(pegawai.id, pegawai.nama)}
                                                class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                                                       text-red-700 bg-red-50 hover:bg-red-100
                                                       transition-all duration-200
                                                       disabled:opacity-40 disabled:cursor-not-allowed"
                                                title="Hapus Pegawai"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                                                    <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                </svg>
                                                Hapus
                                            </button>
                                        </div>
                                    </div>
                                </td>
                            </tr>
                        {/each}
                    {/if}
                </tbody>
            </table>
        </div>

        <!-- Pagination -->
        {#if pagination.total_pages > 1}
            <div class="px-6 py-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p class="text-sm text-gray-500">
                    Menampilkan {(pagination.page - 1) * pagination.limit + 1}–{Math.min(
                        pagination.page * pagination.limit,
                        pagination.total
                    )} dari {pagination.total} data
                </p>
                <div class="flex items-center gap-2">
                    <button
                        onclick={() => goToPage(pagination.page - 1)}
                        disabled={pagination.page <= 1}
                        class="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        Sebelumnya
                    </button>
                    <span class="px-3 py-1.5 text-sm text-gray-600 font-medium">
                        {pagination.page} / {pagination.total_pages}
                    </span>
                    <button
                        onclick={() => goToPage(pagination.page + 1)}
                        disabled={pagination.page >= pagination.total_pages}
                        class="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        Selanjutnya
                    </button>
                </div>
            </div>
        {/if}
    </div>
</div>

<!-- ============================================== -->
<!-- MODAL FORM PEGAWAI -->
<!-- ============================================== -->
<PegawaiForm
    bind:isOpen={isModalOpen}
    mode={modalMode}
    pegawai={editingPegawai}
    {listStatus}
    {listGolongan}
    {listJabatan}
    {listSatker}
    onSuccess={handleSuccess}
    onClose={closeModal}
/>

<!-- ============================================== -->
<!-- MODAL EDIT NIP -->
<!-- ============================================== -->
<EditNIPModal
    bind:isOpen={isEditNIPOpen}
    pegawai={editNIPPegawai}
    onSuccess={handleEditNIPSuccess}
    onClose={closeEditNIP}
/>
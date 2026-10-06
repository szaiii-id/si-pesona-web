<script lang="ts">
    import { goto } from '$app/navigation';
    import type { PageData } from './$types';
    import { kuotaCutiService } from '$lib/services/kuotaCutiService';
    import type { KuotaCuti } from '$lib/types/kuota_cuti';
    import type { JenisCuti } from '$lib/types/jenis_cuti';

    import Modal from '$lib/components/ui/Modal.svelte';

    // --- 1. STATE ---
    let { data }: { data: PageData } = $props();

    let listKuota = $state<KuotaCuti[]>(data.kuotaList.data ?? []);
    let pagination = $state(data.kuotaList.pagination);
    let listJenisCuti = $state<JenisCuti[]>(data.jenisCutiList ?? []);
    let errorMessage = $state<string | null>(data.error ?? null);

    let filterTahun = $state(data.filter.tahun);
    let filterJenisCutiId = $state(data.filter.jenisCutiId);
    let searchInput = $state(data.filter.search);

    // --- 2. SYNC SAAT DATA SERVER BERUBAH ---
    $effect(() => {
        listKuota = data.kuotaList.data ?? [];
        pagination = data.kuotaList.pagination;
        listJenisCuti = data.jenisCutiList ?? [];
        errorMessage = data.error ?? null;

        filterTahun = data.filter.tahun;
        filterJenisCutiId = data.filter.jenisCutiId;
        searchInput = data.filter.search;
    });

    // --- 3. STATE MODAL EDIT ---
    let isModalOpen = $state(false);
    let isSubmitting = $state(false);
    let editingKuota = $state<KuotaCuti | null>(null);

    let formKuotaAwal = $state(0);
    let formCarryOverN1 = $state(0);
    let formCarryOverN2 = $state(0);
    let formTerpakai = $state(0);
    let formError = $state('');

    // --- 4. STATE MODAL CARRY OVER ---
    let isCarryOverModalOpen = $state(false);
    let carryOverTahun = $state(new Date().getFullYear());
    let isCarryOverRunning = $state(false);
    let carryOverResult = $state<string | null>(null);

    // --- 5. DEBOUNCE TIMER ---
    // ✅ Debounce untuk search (400ms)
    let debounceSearchTimer: ReturnType<typeof setTimeout>;

    // ✅ Debounce untuk tahun (600ms) — lebih lambat karena input number
    let debounceTahunTimer: ReturnType<typeof setTimeout>;

    // --- 6. SEARCH DEBOUNCE ---
    $effect(() => {
        const trimmed = searchInput.trim();
        if (trimmed === (data.filter.search ?? '')) return;

        clearTimeout(debounceSearchTimer);
        debounceSearchTimer = setTimeout(() => {
            applyFilter({ search: trimmed, page: 1 });
        }, 400);

        return () => clearTimeout(debounceSearchTimer);
    });

    // --- 7. FILTER & PAGINATION ---
    function applyFilter(overrides: Record<string, any> = {}) {
        const params = new URLSearchParams({
            tahun: String(overrides.tahun ?? filterTahun),
            jenis_cuti_id: String(overrides.jenisCutiId ?? filterJenisCutiId),
            search: overrides.search ?? searchInput,
            page: String(overrides.page ?? 1),
            limit: String(pagination.limit)
        });
        goto(`/kuota-cuti?${params}`, { invalidateAll: true, keepFocus: true });
    }

    // ✅ Debounced applyFilter untuk input tahun
    function handleTahunInput() {
        clearTimeout(debounceTahunTimer);
        debounceTahunTimer = setTimeout(() => {
            applyFilter({ tahun: filterTahun, page: 1 });
        }, 600);
    }

    function resetSearch() {
        searchInput = '';
    }

    function goToPage(page: number) {
        if (page < 1 || page > pagination.total_pages) return;
        applyFilter({ page });
    }

    // --- 8. MODAL EDIT ---
    function openEdit(kuota: KuotaCuti) {
        editingKuota = kuota;
        formKuotaAwal = kuota.kuota_awal;
        formCarryOverN1 = kuota.carry_over_n1;
        formCarryOverN2 = kuota.carry_over_n2;
        formTerpakai = kuota.terpakai;
        formError = '';
        isModalOpen = true;
    }

    function closeModal() {
        isModalOpen = false;
        editingKuota = null;
        formError = '';
    }

    async function handleSubmit(event: Event) {
        event.preventDefault();
        if (isSubmitting || !editingKuota) return;

        isSubmitting = true;
        formError = '';

        try {
            const updated = await kuotaCutiService.update(editingKuota.id, {
                kuota_awal: formKuotaAwal,
                carry_over_n1: formCarryOverN1,
                carry_over_n2: formCarryOverN2,
                terpakai: formTerpakai
            });

            const idx = listKuota.findIndex((k) => k.id === updated.id);
            if (idx !== -1) listKuota[idx] = updated;

            closeModal();
        } catch (error: any) {
            formError = error.message || 'Terjadi kesalahan saat menyimpan data.';
        } finally {
            isSubmitting = false;
        }
    }

    // --- 9. MODAL CARRY OVER ---
    function openCarryOverModal() {
        carryOverTahun = new Date().getFullYear() + 1;
        carryOverResult = null;
        isCarryOverModalOpen = true;
    }

    function closeCarryOverModal() {
        isCarryOverModalOpen = false;
        carryOverResult = null;
    }

    async function handleCarryOver() {
        if (isCarryOverRunning) return;

        isCarryOverRunning = true;
        carryOverResult = null;

        try {
            const res = await kuotaCutiService.triggerCarryOver(carryOverTahun);
            carryOverResult = `Berhasil carry over untuk ${res.jumlah_pegawai} pegawai (tahun ${res.tahun}).`;
        } catch (error: any) {
            carryOverResult = `Gagal: ${error.message}`;
        } finally {
            isCarryOverRunning = false;
        }
    }

    // --- 10. HELPER: BADGE KATEGORI ---
    function kategoriBadgeClass(kategori: string): string {
        switch (kategori) {
            case 'PNS':
                return 'bg-blue-100 text-blue-800';
            case 'PPPK':
                return 'bg-green-100 text-green-800';
            case 'PJLP':
                return 'bg-gray-100 text-gray-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    }
</script>

<div class="p-4 md:p-6 max-w-7xl mx-auto">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div>
            <h1
                data-testid="kuota-cuti-heading"
                class="text-2xl font-bold text-gray-800"
            >
                Kuota Cuti Pegawai
            </h1>
            <p class="text-sm text-gray-500 mt-1">
                Tracking kuota cuti per pegawai per tahun
            </p>
        </div>

        <div class="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <!-- Tombol Import/Export -->
            <a
                data-testid="link-import-export"
                href="/kuota-cuti/import-export"
                class="w-full sm:w-auto bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2.5 rounded-lg
                       text-sm font-medium transition-colors flex items-center justify-center gap-2"
            >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                Import / Export
            </a>

            <button
                data-testid="btn-trigger-carry-over"
                onclick={openCarryOverModal}
                class="w-full sm:w-auto bg-amber-600 hover:bg-amber-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-sm flex items-center justify-center gap-2"
            >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Trigger Carry Over
            </button>
        </div>
    </div>

    <!-- Filter -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <!-- Tahun -->
            <div>
                <label
                    for="filter-tahun"
                    class="block text-xs font-medium text-gray-500 mb-1"
                >
                    Tahun
                </label>
                <input
                    id="filter-tahun"
                    data-testid="filter-tahun"
                    type="number"
                    bind:value={filterTahun}
                    oninput={handleTahunInput}
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none text-sm
                           focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
            </div>

            <!-- Jenis Cuti -->
            <div>
                <label
                    for="filter-jenis-cuti"
                    class="block text-xs font-medium text-gray-500 mb-1"
                >
                    Jenis Cuti
                </label>
                <select
                    id="filter-jenis-cuti"
                    bind:value={filterJenisCutiId}
                    onchange={() => applyFilter()}
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none text-sm bg-white
                           focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                    <option value={0}>Semua</option>
                    {#each listJenisCuti as jc}
                        <option value={jc.id}>{jc.nama}</option>
                    {/each}
                </select>
            </div>

            <!-- Search -->
            <div class="lg:col-span-2">
                <label
                    for="filter-search"
                    class="block text-xs font-medium text-gray-500 mb-1"
                >
                    Cari
                </label>
                <div class="relative">
                    <input
                        id="filter-search"
                        type="text"
                        bind:value={searchInput}
                        placeholder="Cari nama atau NIP..."
                        class="w-full pl-9 pr-9 py-2 border border-gray-300 rounded-lg outline-none text-sm
                               focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    {#if searchInput}
                        <button
                            type="button"
                            onclick={resetSearch}
                            class="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                            aria-label="Hapus pencarian"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    {/if}
                </div>
            </div>
        </div>
    </div>

    <!-- Alert Error -->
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

    <!-- Tabel -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div class="overflow-x-auto">
            <table
                data-testid="kuota-cuti-table"
                class="w-full text-left border-collapse min-w-[1000px]"
            >
                <thead>
                    <tr class="bg-gray-50 border-b border-gray-100">
                        <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider w-12">No.</th>
                        <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Nama</th>
                        <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">NIP</th>
                        <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider w-20">Kategori</th>
                        <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Jenis Cuti</th>
                        <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-center w-16">Thn</th>
                        <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-center w-16">Awal</th>
                        <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-center w-16">N-1</th>
                        <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-center w-16">N-2</th>
                        <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-center w-20">Terpakai</th>
                        <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-center w-20">Sisa</th>
                        <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right w-20">Aksi</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                    {#if listKuota.length === 0 && !errorMessage}
                        <tr>
                            <td colspan="12" class="py-8 text-center text-gray-400 text-sm">
                                Belum ada data kuota cuti.
                            </td>
                        </tr>
                    {:else}
                        {#each listKuota as k, index (k.id)}
                            <tr class="hover:bg-gray-50 transition-colors">
                                <td class="py-3 px-4 text-sm text-gray-500">
                                    {(pagination.page - 1) * pagination.limit + index + 1}
                                </td>
                                <td class="py-3 px-4 text-sm text-gray-800 font-medium">{k.nama_pegawai}</td>
                                <td class="py-3 px-4 text-sm text-gray-600 font-mono">{k.nip}</td>
                                <td class="py-3 px-4">
                                    <span class="inline-flex px-2 py-0.5 rounded-full text-xs font-medium {kategoriBadgeClass(k.kategori_pegawai)}">
                                        {k.kategori_pegawai}
                                    </span>
                                </td>
                                <td class="py-3 px-4 text-sm text-gray-700">{k.nama_jenis_cuti}</td>
                                <td class="py-3 px-4 text-sm text-gray-600 text-center">{k.tahun}</td>
                                <td class="py-3 px-4 text-sm text-gray-800 text-center font-medium">{k.kuota_awal}</td>
                                <td class="py-3 px-4 text-sm text-gray-600 text-center">{k.carry_over_n1}</td>
                                <td class="py-3 px-4 text-sm text-gray-600 text-center">{k.carry_over_n2}</td>
                                <td class="py-3 px-4 text-sm text-gray-600 text-center">{k.terpakai}</td>
                                <td class="py-3 px-4 text-center">
                                    <span class="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold
                                        {k.sisa > 6 ? 'bg-green-100 text-green-800' : ''}
                                        {k.sisa > 0 && k.sisa <= 6 ? 'bg-amber-100 text-amber-800' : ''}
                                        {k.sisa === 0 ? 'bg-red-100 text-red-800' : ''}
                                    ">
                                        {k.sisa}
                                    </span>
                                </td>
                                <td class="py-3 px-4 text-right">
                                    <button
                                        onclick={() => openEdit(k)}
                                        class="flex items-center gap-1.5 px-3 py-1.5 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-md text-xs font-medium transition-colors ml-auto"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                            <path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                        </svg>
                                        Edit
                                    </button>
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
<!-- MODAL EDIT KUOTA -->
<!-- ============================================== -->
<Modal
    isOpen={isModalOpen}
    title="Edit Kuota Cuti"
    onClose={closeModal}
    maxWidth="max-w-lg"
>
    {#if editingKuota}
        <form onsubmit={handleSubmit} class="space-y-4">
            <!-- Info Pegawai -->
            <div class="bg-gray-50 border border-gray-100 rounded-lg p-4 space-y-2">
                <div class="flex justify-between text-sm">
                    <span class="text-gray-500">Pegawai</span>
                    <span class="font-medium text-gray-800">{editingKuota.nama_pegawai}</span>
                </div>
                <div class="flex justify-between text-sm">
                    <span class="text-gray-500">NIP</span>
                    <span class="font-mono text-gray-700">{editingKuota.nip}</span>
                </div>
                <div class="flex justify-between text-sm">
                    <span class="text-gray-500">Jenis Cuti</span>
                    <span class="font-medium text-gray-800">{editingKuota.nama_jenis_cuti}</span>
                </div>
                <div class="flex justify-between text-sm">
                    <span class="text-gray-500">Tahun</span>
                    <span class="font-medium text-gray-800">{editingKuota.tahun}</span>
                </div>
            </div>

            <!-- Kuota Awal -->
            <div>
                <label
                    for="edit-kuota-awal"
                    class="block text-sm font-medium text-gray-700 mb-1"
                >
                    Kuota Awal
                </label>
                <input
                    id="edit-kuota-awal"
                    type="number"
                    bind:value={formKuotaAwal}
                    min="0"
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none
                           focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
            </div>

            <!-- Carry Over N-1 -->
            <div>
                <label
                    for="edit-carry-n1"
                    class="block text-sm font-medium text-gray-700 mb-1"
                >
                    Carry Over N-1 (maks 6)
                </label>
                <input
                    id="edit-carry-n1"
                    type="number"
                    bind:value={formCarryOverN1}
                    min="0"
                    max="6"
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none
                           focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
            </div>

            <!-- Carry Over N-2 -->
            <div>
                <label
                    for="edit-carry-n2"
                    class="block text-sm font-medium text-gray-700 mb-1"
                >
                    Carry Over N-2 (maks 6)
                </label>
                <input
                    id="edit-carry-n2"
                    type="number"
                    bind:value={formCarryOverN2}
                    min="0"
                    max="6"
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none
                           focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
            </div>

            <!-- Terpakai -->
            <div>
                <label
                    for="edit-terpakai"
                    class="block text-sm font-medium text-gray-700 mb-1"
                >
                    Terpakai
                </label>
                <input
                    id="edit-terpakai"
                    type="number"
                    bind:value={formTerpakai}
                    min="0"
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none
                           focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
            </div>

            <!-- Preview Sisa -->
            <div class="bg-blue-50 border border-blue-100 rounded-lg p-3">
                <div class="flex justify-between items-center">
                    <span class="text-sm text-blue-700 font-medium">Sisa Kuota:</span>
                    <span class="text-lg font-bold text-blue-800">
                        {formKuotaAwal + formCarryOverN1 + formCarryOverN2 - formTerpakai}
                    </span>
                </div>
            </div>

            <!-- Warning Override -->
            <div class="bg-amber-50 border-l-4 border-amber-500 p-3 rounded-r-md">
                <p class="text-xs text-amber-700">
                    Perubahan manual akan ditandai sebagai override. Gunakan dengan hati-hati.
                </p>
            </div>

            <!-- Error -->
            {#if formError}
                <p class="text-sm text-red-500">{formError}</p>
            {/if}

            <!-- Tombol -->
            <div class="flex justify-end space-x-3 pt-4 border-t border-gray-100">
                <button
                    type="button"
                    onclick={closeModal}
                    class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                    Batal
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    class="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg transition-colors
                           disabled:opacity-50 disabled:cursor-not-allowed hover:enabled:bg-blue-700"
                >
                    {isSubmitting ? 'Menyimpan...' : 'Simpan'}
                </button>
            </div>
        </form>
    {/if}
</Modal>

<!-- ============================================== -->
<!-- MODAL TRIGGER CARRY OVER -->
<!-- ============================================== -->
<Modal
    isOpen={isCarryOverModalOpen}
    title="Trigger Carry Over"
    onClose={closeCarryOverModal}
    maxWidth="max-w-md"
>
    <div class="space-y-4">
        <p class="text-sm text-gray-600">
            Carry over akan menghitung sisa cuti tahunan dari tahun sebelumnya dan
            menambahkannya ke kuota tahun baru (maksimal 6 hari per tahun).
        </p>

        <div>
            <label
                for="carry-over-tahun"
                class="block text-sm font-medium text-gray-700 mb-1"
            >
                Tahun Baru
            </label>
            <input
                id="carry-over-tahun"
                data-testid="carry-over-tahun"
                type="number"
                bind:value={carryOverTahun}
                min="2000"
                max="2100"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none
                       focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
        </div>

        {#if carryOverResult}
            <div class="bg-blue-50 border-l-4 border-blue-500 p-3 rounded-r-md">
                <p class="text-sm text-blue-700">{carryOverResult}</p>
            </div>
        {/if}

        <div class="flex justify-end space-x-3 pt-4 border-t border-gray-100">
            <button
                type="button"
                onclick={closeCarryOverModal}
                class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
            >
                Tutup
            </button>
            <button
                type="button"
                onclick={handleCarryOver}
                disabled={isCarryOverRunning}
                class="px-4 py-2 text-sm font-medium text-white bg-amber-600 rounded-lg transition-colors
                       disabled:opacity-50 disabled:cursor-not-allowed hover:enabled:bg-amber-700"
            >
                {isCarryOverRunning ? 'Menjalankan...' : 'Jalankan Carry Over'}
            </button>
        </div>
    </div>
</Modal>
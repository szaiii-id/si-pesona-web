<script lang="ts">
    import type { PageData } from './$types';
    import { satkerService } from '$lib/services/satkerService';
    import type {
        Satker,
        SatkerTree,
        CreateSatkerRequest,
        UpdateSatkerRequest
    } from '$lib/types/satker';

    import Modal from '$lib/components/ui/Modal.svelte';
    import { confirmDialog } from '$lib/stores/confirm.svelte';

    // ==========================================
    // 1. STATE INISIALISASI
    // ==========================================
    let { data }: { data: PageData } = $props();

    // svelte-ignore state_referenced_locally
    let satkersTree = $state<SatkerTree[]>(data.satkersTree ?? []);

    // svelte-ignore state_referenced_locally
    let satkersFlat = $state<Satker[]>(data.satkersFlat ?? []);

    // svelte-ignore state_referenced_locally
    let errorMessage = $state<string | null>(data.error ?? null);

    // ==========================================
    // 2. STATE TREE VIEW
    // ==========================================
    let expandedIds = $state<Set<number>>(new Set());
    let searchQuery = $state('');

    $effect(() => {
        if (satkersTree.length > 0 && expandedIds.size === 0) {
            const roots = satkersTree.map((s) => s.id);
            expandedIds = new Set(roots);
        }
    });

    function toggleExpand(id: number) {
        const newSet = new Set(expandedIds);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        expandedIds = newSet;
    }

    function expandAll() {
        const allIds = new Set<number>();
        function collect(nodes: SatkerTree[]) {
            for (const node of nodes) {
                if (node.children.length > 0) {
                    allIds.add(node.id);
                    collect(node.children);
                }
            }
        }
        collect(satkersTree);
        expandedIds = allIds;
    }

    function collapseAll() {
        expandedIds = new Set();
    }

    // Filter tree by search query
    let filteredTree = $derived.by(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return satkersTree;

        function filterNodes(nodes: SatkerTree[]): SatkerTree[] {
            const result: SatkerTree[] = [];
            for (const node of nodes) {
                const matchNama = node.nama_satuan_kerja.toLowerCase().includes(q);
                const matchAlias = node.alias?.toLowerCase().includes(q) ?? false;
                const filteredChildren = filterNodes(node.children);

                if (matchNama || matchAlias || filteredChildren.length > 0) {
                    result.push({ ...node, children: filteredChildren });
                }
            }
            return result;
        }
        return filterNodes(satkersTree);
    });

    // ==========================================
    // 3. STATISTIK (untuk header)
    // ==========================================
    let stats = $derived.by(() => {
        let total = 0;
        let rootCount = 0;
        let maxDepth = 0;

        function traverse(nodes: SatkerTree[], depth: number) {
            for (const node of nodes) {
                total++;
                if (depth === 0) rootCount++;
                if (depth > maxDepth) maxDepth = depth;
                if (node.children.length > 0) traverse(node.children, depth + 1);
            }
        }
        traverse(satkersTree, 0);

        return { total, rootCount, maxDepth: maxDepth + 1 };
    });

    // ==========================================
    // 4. STATE MODAL & FORM
    // ==========================================
    let isModalOpen = $state(false);
    let isSubmitting = $state(false);
    let isDeleting = $state(false);

    let modalMode = $state<'tambah' | 'edit'>('tambah');
    let formId = $state(0);
    let formNama = $state('');
    let formAlias = $state('');
    let formParentID = $state<number | null>(null);
    let formError = $state('');

    let isFormValid = $derived(formNama.trim().length > 0);

    // ==========================================
    // 5. HELPER
    // ==========================================
    function displayName(s: { alias: string | null; nama_satuan_kerja: string }): string {
        return s.alias ? `${s.alias} — ${s.nama_satuan_kerja}` : s.nama_satuan_kerja;
    }

    // ==========================================
    // 6. MODAL
    // ==========================================
    function openModal(mode: 'tambah' | 'edit', satker?: Satker, parentID?: number | null) {
        modalMode = mode;
        formError = '';

        if (mode === 'edit' && satker) {
            formId = satker.id;
            formNama = satker.nama_satuan_kerja;
            formAlias = satker.alias ?? '';
            formParentID = satker.parent_id;
        } else {
            formId = 0;
            formNama = '';
            formAlias = '';
            formParentID = parentID ?? null;
        }
        isModalOpen = true;
    }

    function closeModal() {
        isModalOpen = false;
        formNama = '';
        formAlias = '';
        formParentID = null;
        formId = 0;
        formError = '';
    }

    // ==========================================
    // 7. SUBMIT
    // ==========================================
    async function handleSubmit(event: Event) {
        event.preventDefault();
        if (isSubmitting || !isFormValid) return;

        isSubmitting = true;
        formError = '';

        try {
            if (modalMode === 'tambah') {
                const payload: CreateSatkerRequest = {
                    nama_satuan_kerja: formNama.trim(),
                    alias: formAlias.trim() || undefined,
                    parent_id: formParentID
                };
                await satkerService.create(payload);
            } else {
                const payload: UpdateSatkerRequest = {
                    nama_satuan_kerja: formNama.trim(),
                    alias: formAlias.trim() || undefined,
                    parent_id: formParentID
                };
                await satkerService.update(formId, payload);
            }

            const [newTree, newFlat] = await Promise.all([
                satkerService.getTree(),
                satkerService.getAll()
            ]);
            satkersTree = newTree;
            satkersFlat = newFlat;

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

    // ==========================================
    // 8. DELETE
    // ==========================================
    async function handleDelete(id: number, nama: string) {
        const isConfirmed = await confirmDialog.show(
            'Hapus Satuan Kerja',
            `Apakah Anda yakin ingin menghapus "${nama}"? Data yang sudah dihapus tidak dapat dikembalikan.`
        );

        if (!isConfirmed || isDeleting) return;

        isDeleting = true;
        try {
            await satkerService.delete(id);

            const [newTree, newFlat] = await Promise.all([
                satkerService.getTree(),
                satkerService.getAll()
            ]);
            satkersTree = newTree;
            satkersFlat = newFlat;
        } catch (error: unknown) {
            errorMessage =
                error instanceof Error ? error.message : 'Gagal menghapus data.';
        } finally {
            isDeleting = false;
        }
    }

    // ==========================================
    // 9. DROPDOWN PARENT
    // ==========================================
    type ParentOption = { id: number; label: string; level: number };

    let parentOptions = $derived.by((): ParentOption[] => {
        const result: ParentOption[] = [{ id: 0, label: '(Kosong — jadikan Root)', level: 0 }];

        function traverse(nodes: SatkerTree[], level: number) {
            for (const node of nodes) {
                if (modalMode === 'edit' && node.id === formId) continue;
                result.push({ id: node.id, label: displayName(node), level });
                if (node.children.length > 0) traverse(node.children, level + 1);
            }
        }
        traverse(satkersTree, 1);
        return result;
    });
</script>

<div class="p-4 md:p-6 max-w-7xl mx-auto">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div>
            <h1 class="text-2xl font-bold text-gray-800">Master Satuan Kerja</h1>
            <p class="text-sm text-gray-500 mt-1">
                Kelola struktur organisasi (hierarki) di lingkungan instansi
            </p>
        </div>

        <button
            type="button"
            data-testid="btn-tambah-satker"
            onclick={() => openModal('tambah')}
            class="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium
                   transition-colors shadow-sm flex items-center justify-center gap-2"
        >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Tambah Satker
        </button>
    </div>

    <!-- Stats Cards -->
    <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
        <div class="bg-white rounded-xl border border-gray-100 p-4">
            <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                </div>
                <div>
                    <p class="text-xs text-gray-500 font-medium">Total Satker</p>
                    <p class="text-xl font-bold text-gray-800">{stats.total}</p>
                </div>
            </div>
        </div>

        <div class="bg-white rounded-xl border border-gray-100 p-4">
            <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                    </svg>
                </div>
                <div>
                    <p class="text-xs text-gray-500 font-medium">Root</p>
                    <p class="text-xl font-bold text-gray-800">{stats.rootCount}</p>
                </div>
            </div>
        </div>

        <div class="bg-white rounded-xl border border-gray-100 p-4 col-span-2 sm:col-span-1">
            <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                    </svg>
                </div>
                <div>
                    <p class="text-xs text-gray-500 font-medium">Kedalaman</p>
                    <p class="text-xl font-bold text-gray-800">{stats.maxDepth} level</p>
                </div>
            </div>
        </div>
    </div>

    <!-- Search + Expand/Collapse -->
    <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-4">
        <div class="relative flex-1 max-w-md">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>

            <input
                type="text"
                bind:value={searchQuery}
                placeholder="Cari satuan kerja (nama/alias)..."
                class="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg
                       focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />

            {#if searchQuery}
                <button
                    type="button"
                    onclick={() => (searchQuery = '')}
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
            <button
                type="button"
                onclick={expandAll}
                class="px-3 py-2 text-xs font-medium text-gray-600 border border-gray-300 rounded-lg
                       hover:bg-gray-50 transition-colors flex items-center gap-1.5"
            >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                </svg>
                Expand All
            </button>
            <button
                type="button"
                onclick={collapseAll}
                class="px-3 py-2 text-xs font-medium text-gray-600 border border-gray-300 rounded-lg
                       hover:bg-gray-50 transition-colors flex items-center gap-1.5"
            >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25" />
                </svg>
                Collapse All
            </button>
        </div>
    </div>

    <!-- Alert Error -->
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

    <!-- Tree View (Table Layout) -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {#if filteredTree.length === 0}
            <div class="py-12 text-center text-gray-400 text-sm" data-testid="empty-row">
                {searchQuery
                    ? `Tidak ada satuan kerja dengan kata kata kunci "${searchQuery}".`
                    : 'Belum ada data satuan kerja.'}
            </div>
        {:else}
            <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse min-w-[800px]" data-testid="satker-tree">
                    <thead>
                        <tr class="bg-gray-50 border-b border-gray-100">
                            <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                Satuan Kerja
                            </th>
                            <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider w-32">
                                Alias
                            </th>
                            <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider w-32">
                                Sub-Satker
                            </th>
                            <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider w-32">
                                Pegawai
                            </th>
                            <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right w-[340px]">
                                Aksi
                            </th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-100">
                        {#each filteredTree as node (node.id)}
                            {@render renderRow(node, 0)}
                        {/each}
                    </tbody>
                </table>
            </div>
        {/if}
    </div>
</div>

<!-- ============================================== -->
<!-- SNIPPET: Render Row (Recursive) -->
<!-- ============================================== -->
{#snippet renderRow(node: SatkerTree, level: number)}
    {@const hasChildren = node.children.length > 0}
    {@const isExpanded = expandedIds.has(node.id)}

    <tr class="hover:bg-gray-50 transition-colors" data-testid="tree-node" data-node-id={node.id}>
        <!-- Kolom 1: Satuan Kerja (dengan indentasi + toggle) -->
        <td class="py-3 px-4">
            <div class="flex items-center gap-2" style="padding-left: {level * 24}px;">
                <!-- Toggle expand -->
                {#if hasChildren}
                    <button
                        type="button"
                        onclick={() => toggleExpand(node.id)}
                        class="shrink-0 w-6 h-6 flex items-center justify-center rounded
                               hover:bg-gray-200 transition-colors text-gray-500"
                        aria-label={isExpanded ? 'Collapse' : 'Expand'}
                    >
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            class="h-3.5 w-3.5 transition-transform {isExpanded ? 'rotate-90' : ''}"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            stroke-width="2.5"
                        >
                            <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
                        </svg>
                    </button>
                {:else}
                    <span class="shrink-0 w-6 h-6"></span>
                {/if}

                <!-- Icon -->
                <div class="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center
                            {hasChildren ? 'bg-blue-50 text-blue-600' : 'bg-gray-100 text-gray-500'}">
                    {#if hasChildren}
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                    {:else}
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                    {/if}
                </div>

                <!-- Nama -->
                <span class="text-sm font-medium text-gray-800 truncate">
                    {node.nama_satuan_kerja}
                </span>
            </div>
        </td>

        <!-- Kolom 2: Alias -->
        <td class="py-3 px-4">
            {#if node.alias}
                <span class="inline-flex px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-100 text-blue-800">
                    {node.alias}
                </span>
            {:else}
                <span class="text-xs text-gray-300">—</span>
            {/if}
        </td>

        <!-- Kolom 3: Sub-Satker count -->
        <td class="py-3 px-4">
            {#if node.child_count > 0}
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                    {node.child_count}
                </span>
            {:else}
                <span class="text-xs text-gray-300">—</span>
            {/if}
        </td>

        <!-- Kolom 4: Pegawai count -->
        <td class="py-3 px-4">
            {#if node.pegawai_count > 0}
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    {node.pegawai_count}
                </span>
            {:else}
                <span class="text-xs text-gray-300">—</span>
            {/if}
        </td>

        <!-- Kolom 5: Aksi (dengan label) -->
        <td class="py-3 px-4">
            <div class="flex items-center justify-end gap-1.5">
                <!-- Tambah Sub -->
                <button
                    type="button"
                    onclick={() => openModal('tambah', undefined, node.id)}
                    class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
                           text-purple-700 bg-purple-50 hover:bg-purple-100 transition-colors"
                    title="Tambah Sub-Satker"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                    Sub
                </button>

                <!-- Edit -->
                <button
                    type="button"
                    data-testid="btn-edit-satker"
                    onclick={() => openModal('edit', {
                        id: node.id,
                        nama_satuan_kerja: node.nama_satuan_kerja,
                        alias: node.alias,
                        parent_id: node.parent_id,
                        parent_nama: null,
                        parent_alias: null,
                        child_count: node.child_count,
                        pegawai_count: node.pegawai_count,
                        created_at: '',
                        updated_at: ''
                    })}
                    class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
                           text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors"
                    title="Edit"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    Edit
                </button>

                <!-- Hapus -->
                <button
                    type="button"
                    data-testid="btn-hapus-satker"
                    disabled={isDeleting}
                    onclick={() => handleDelete(node.id, node.nama_satuan_kerja)}
                    class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
                           text-red-700 bg-red-50 hover:bg-red-100 transition-colors
                           disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Hapus"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Hapus
                </button>
            </div>
        </td>
    </tr>

    <!-- Children -->
    {#if hasChildren && isExpanded}
        {#each node.children as child (child.id)}
            {@render renderRow(child, level + 1)}
        {/each}
    {/if}
{/snippet}

<!-- ============================================== -->
<!-- MODAL FORM -->
<!-- ============================================== -->
<Modal
    isOpen={isModalOpen}
    title={modalMode === 'tambah' ? 'Tambah Satuan Kerja' : 'Edit Satuan Kerja'}
    onClose={closeModal}
    maxWidth="max-w-lg"
>
    <form onsubmit={handleSubmit} class="space-y-4" data-testid="satker-form">
        <div>
            <label for="input-nama-satker" class="block text-sm font-medium text-gray-700 mb-1">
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
            <label for="input-alias-satker" class="block text-sm font-medium text-gray-700 mb-1">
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
        </div>

        <div>
            <label for="input-parent-satker" class="block text-sm font-medium text-gray-700 mb-1">
                Parent
                <span class="text-gray-400 font-normal">(opsional)</span>
            </label>
            <select
                id="input-parent-satker"
                data-testid="input-parent-satker"
                value={formParentID ?? 0}
                onchange={(e) => {
                    const val = (e.currentTarget as HTMLSelectElement).value;
                    formParentID = val === '0' ? null : Number(val);
                }}
                class="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none transition-all
                       bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
                {#each parentOptions as opt (opt.id)}
                    <option value={opt.id}>
                        {'\u00A0\u00A0'.repeat(opt.level)}{opt.label}
                    </option>
                {/each}
            </select>
            <p class="text-xs text-gray-400 mt-1">
                Kosongkan untuk jadikan satker root (paling atas).
            </p>
        </div>

        {#if formError}
            <p
                data-testid="form-error-message"
                class="text-sm text-red-500 mt-1.5 flex items-center gap-1"
            >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                {formError}
            </p>
        {/if}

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
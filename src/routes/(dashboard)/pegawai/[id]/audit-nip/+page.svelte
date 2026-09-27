<script lang="ts">
    import type { PageData } from './$types';
    import type { AuditNIP } from '$lib/types/audit_nip';

    let { data }: { data: PageData } = $props();

    let pegawai = $state(data.pegawai);
    let listAudit = $state<AuditNIP[]>(data.listAudit ?? []);
    let errorMessage = $state<string | null>(data.error ?? null);

    $effect(() => {
        if (pegawai?.id !== data.pegawai?.id) {
            pegawai = data.pegawai;
            listAudit = data.listAudit ?? [];
        }
        errorMessage = data.error ?? null;
    });

    // ==========================================
    // FORMAT TANGGAL & WAKTU
    // ==========================================
    function formatDateTime(iso: string): string {
        if (!iso) return '-';
        const d = new Date(iso);
        return d.toLocaleString('id-ID', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
</script>

<!-- ============================================ -->
<!-- CONTAINER UTAMA -->
<!-- ============================================ -->
<div class="p-4 md:p-6 max-w-5xl mx-auto">

    <!-- Breadcrumb -->
    <div class="mb-4 flex items-center gap-2 text-sm flex-wrap">
        <a
            href="/pegawai"
            class="flex items-center gap-1 text-gray-500 hover:text-gray-700 transition-colors"
        >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Pegawai
        </a>
        <span class="text-gray-300">/</span>
        <span class="text-gray-700 font-medium truncate max-w-[200px]">
            {pegawai?.nama ?? 'Detail'}
        </span>
        <span class="text-gray-300">/</span>
        <span class="text-amber-600 font-medium">Audit NIP</span>
    </div>

    <!-- Info Pegawai -->
    {#if pegawai}
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-6">
            <div class="flex items-center gap-3">
                <!-- Avatar -->
                <div class="w-12 h-12 rounded-full bg-gradient-to-br from-amber-500 to-amber-700
                            flex items-center justify-center shrink-0">
                    <span class="text-lg font-bold text-white">
                        {pegawai.nama.charAt(0).toUpperCase()}
                    </span>
                </div>

                <!-- Info -->
                <div class="min-w-0 flex-1">
                    <h1 class="text-base font-bold text-gray-800 truncate">
                        {#if pegawai.gelar_depan}{pegawai.gelar_depan} {/if}
                        {pegawai.nama}{#if pegawai.gelar_belakang}, {pegawai.gelar_belakang}{/if}
                    </h1>
                    <div class="flex flex-wrap items-center gap-2 mt-1 text-xs text-gray-500">
                        <span class="font-mono">{pegawai.nip}</span>
                        <span class="inline-flex px-2 py-0.5 rounded-full font-medium bg-blue-100 text-blue-800">
                            {pegawai.status_pegawai || '-'}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    {/if}

    <!-- Header -->
    <div class="mb-6">
        <h2 class="text-xl font-bold text-gray-800">Audit NIP</h2>
        <p class="text-sm text-gray-500 mt-0.5">
            Riwayat perubahan NIP pegawai — semua perubahan tercatat di sini
        </p>
    </div>

    <!-- Error Alert -->
    {#if errorMessage}
        <div class="bg-red-50 border-l-4 border-red-500 p-3 mb-4 rounded-r-md flex justify-between items-center">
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

    <!-- Tabel Audit -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse min-w-[800px]">
                <thead>
                    <tr class="bg-gray-50 border-b border-gray-100">
                        <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider w-12">No.</th>
                        <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Waktu</th>
                        <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Diubah Oleh</th>
                        <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">NIP Lama</th>
                        <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">NIP Baru</th>
                        <th class="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Alasan</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                    {#if listAudit.length === 0 && !errorMessage}
                        <tr>
                            <td colspan="6" class="py-10 text-center text-gray-400 text-sm">
                                Belum ada riwayat perubahan NIP untuk pegawai ini.
                            </td>
                        </tr>
                    {:else}
                        {#each listAudit as audit, index (audit.id)}
                            <tr class="hover:bg-gray-50 transition-colors">
                                <td class="py-3 px-4 text-sm text-gray-500 font-medium">{index + 1}</td>
                                <td class="py-3 px-4 text-sm text-gray-600 whitespace-nowrap">
                                    {formatDateTime(audit.created_at)}
                                </td>
                                <td class="py-3 px-4 text-sm text-gray-800 font-medium">
                                    {audit.nama_pengubah || '-'}
                                </td>
                                <td class="py-3 px-4 text-sm text-gray-500 font-mono line-through">
                                    {audit.nip_lama}
                                </td>
                                <td class="py-3 px-4 text-sm text-gray-800 font-mono font-semibold">
                                    {audit.nip_baru}
                                </td>
                                <td class="py-3 px-4 text-sm text-gray-700 max-w-md">
                                    {audit.alasan}
                                </td>
                            </tr>
                        {/each}
                    {/if}
                </tbody>
            </table>
        </div>
    </div>
</div>
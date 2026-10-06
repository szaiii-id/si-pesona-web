<script lang="ts">
    import type { PageData } from './$types';

    let { data }: { data: PageData } = $props();

    function formatTanggal(tgl: string): string {
        if (!tgl) return '-';
        const d = new Date(tgl);
        return d.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    }
</script>

<div class="p-4 md:p-6 max-w-6xl mx-auto">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-6">
        <div>
            <h1 class="text-2xl font-bold text-gray-800">Daftar Pengajuan Cuti</h1>
            <p class="text-sm text-gray-500 mt-1">Kelola pengajuan cuti pegawai</p>
        </div>
        <a
            href="/cuti/tambah"
            class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
        >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Tambah Pengajuan
        </a>
    </div>

    <!-- Error -->
    {#if data.error}
        <div class="bg-red-50 border-l-4 border-red-500 p-4 mb-4 rounded-r-md">
            <p class="text-sm text-red-700">{data.error}</p>
        </div>
    {/if}

    <!-- Filter -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-4">
        <form method="GET" class="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
                type="text"
                name="search"
                value={data.filter.search}
                placeholder="Cari nama / NIP..."
                class="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <select
                name="jenis_cuti_id"
                value={data.filter.jenisCutiId || ''}
                class="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
                <option value="">Semua Jenis Cuti</option>
                {#each data.jenisCutiList as jc}
                    <option value={jc.id}>{jc.nama}</option>
                {/each}
            </select>

            <select
                name="status"
                value={data.filter.status}
                class="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
                <option value="">Semua Status</option>
                <option value="aktif">Aktif</option>
                <option value="selesai">Selesai</option>
                <option value="batal">Batal</option>
            </select>

            <button
                type="submit"
                class="px-4 py-2 text-sm font-medium text-white bg-gray-800 hover:bg-gray-900 rounded-lg transition-colors"
            >
                Terapkan Filter
            </button>
        </form>
    </div>

    <!-- List -->
    {#if data.cutiList.data.length === 0}
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 mx-auto text-gray-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p class="text-gray-500">Belum ada data pengajuan cuti.</p>
            <a href="/cuti/tambah" class="inline-block mt-3 text-sm text-blue-600 hover:text-blue-800 font-medium">
                + Tambah pengajuan baru
            </a>
        </div>
    {:else}
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div class="overflow-x-auto">
                <table class="w-full text-sm">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-4 py-3 text-left text-gray-500 font-medium">No</th>
                            <th class="px-4 py-3 text-left text-gray-500 font-medium">Pegawai</th>
                            <th class="px-4 py-3 text-left text-gray-500 font-medium">Jenis Cuti</th>
                            <th class="px-4 py-3 text-left text-gray-500 font-medium">Periode</th>
                            <th class="px-4 py-3 text-center text-gray-500 font-medium">Hari</th>
                            <th class="px-4 py-3 text-left text-gray-500 font-medium">Status</th>
                            <th class="px-4 py-3 text-right text-gray-500 font-medium">Aksi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-100">
                        {#each data.cutiList.data as c, i}
                            <tr class="hover:bg-gray-50 transition-colors">
                                <td class="px-4 py-3 text-gray-500">
                                    {(data.cutiList.pagination.page - 1) * data.cutiList.pagination.limit + i + 1}
                                </td>
                                <td class="px-4 py-3">
                                    <div class="font-medium text-gray-800">{c.nama_pegawai}</div>
                                    <div class="text-xs text-gray-500 font-mono">{c.nip}</div>
                                </td>
                                <td class="px-4 py-3 text-gray-700">{c.nama_jenis_cuti}</td>
                                <td class="px-4 py-3 text-gray-700">
                                    {formatTanggal(c.tanggal_mulai)} – {formatTanggal(c.tanggal_selesai)}
                                </td>
                                <td class="px-4 py-3 text-center text-gray-700">{c.jumlah_hari_kerja}</td>
                                <td class="px-4 py-3">
                                    <span class="px-2 py-1 text-xs rounded-full bg-green-100 text-green-700">
                                        {c.status}
                                    </span>
                                </td>
                                <td class="px-4 py-3 text-right">
                                    <a
                                        href={`/cuti/${c.id}`}
                                        class="text-blue-600 hover:text-blue-800 font-medium"
                                    >
                                        Detail
                                    </a>
                                </td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            </div>

            <!-- Pagination -->
            {#if data.cutiList.pagination.total_pages > 1}
                <div class="flex items-center justify-between px-4 py-3 border-t border-gray-100">
                    <p class="text-xs text-gray-500">
                        Menampilkan {data.cutiList.data.length} dari {data.cutiList.pagination.total} data
                    </p>
                    <div class="flex items-center gap-1">
                        {#if data.cutiList.pagination.page > 1}
                            <a
                                href={`?page=${data.cutiList.pagination.page - 1}`}
                                class="px-3 py-1 text-sm text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
                            >
                                ← Sebelumnya
                            </a>
                        {/if}

                        <span class="px-3 py-1 text-sm text-gray-500">
                            Hal. {data.cutiList.pagination.page} / {data.cutiList.pagination.total_pages}
                        </span>

                        {#if data.cutiList.pagination.page < data.cutiList.pagination.total_pages}
                            <a
                                href={`?page=${data.cutiList.pagination.page + 1}`}
                                class="px-3 py-1 text-sm text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
                            >
                                Selanjutnya →
                            </a>
                        {/if}
                    </div>
                </div>
            {/if}
        </div>
    {/if}
</div>
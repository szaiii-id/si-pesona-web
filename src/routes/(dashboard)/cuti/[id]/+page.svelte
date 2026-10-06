<script lang="ts">
    import { goto } from '$app/navigation';
    import type { PageData } from './$types';
    import { pengajuanCutiService } from '$lib/services/pengajuanCutiService';
    import { confirmDialog } from '$lib/stores/confirm.svelte';

    let { data }: { data: PageData } = $props();

    let cuti = $state(data.cuti);
    let isDeleting = $state(false);
    let isCetakSurat = $state(false);
    let isCetakFormulir = $state(false);
    let errorMessage = $state<string | null>(null);

    function formatTanggal(tgl: string): string {
        if (!tgl) return '-';
        const d = new Date(tgl);
        return d.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
    }

    async function handleDelete() {
        const isConfirmed = await confirmDialog.show(
            'Hapus Pengajuan Cuti',
            `Apakah Anda yakin ingin menghapus pengajuan cuti "${cuti.nama_pegawai}"?`
        );

        if (!isConfirmed || isDeleting) return;

        isDeleting = true;
        try {
            await pengajuanCutiService.delete(cuti.id);
            goto('/cuti');
        } catch (error: any) {
            errorMessage = error.message || 'Gagal menghapus data.';
        } finally {
            isDeleting = false;
        }
    }

    // ==========================================
    // CETAK DOCX
    // ==========================================
    async function handleCetakSurat() {
        if (isCetakSurat) return;
        isCetakSurat = true;
        errorMessage = null;

        try {
            const res = await fetch(`/api/v1/cuti/${cuti.id}/cetak-surat`, {
                method: 'GET',
                credentials: 'include'
            });

            if (!res.ok) throw new Error(`Gagal cetak surat (HTTP ${res.status})`);

            const blob = await res.blob();
            const filename =
                parseFilename(res.headers.get('Content-Disposition')) ||
                `surat-izin-cuti-${cuti.id}.docx`;

            downloadBlob(blob, filename);
        } catch (err: any) {
            errorMessage = err.message || 'Gagal cetak surat.';
        } finally {
            isCetakSurat = false;
        }
    }

    async function handleCetakFormulir() {
        if (isCetakFormulir) return;
        isCetakFormulir = true;
        errorMessage = null;

        try {
            const res = await fetch(`/api/v1/cuti/${cuti.id}/cetak-formulir`, {
                method: 'GET',
                credentials: 'include'
            });

            if (!res.ok) throw new Error(`Gagal cetak formulir (HTTP ${res.status})`);

            const blob = await res.blob();
            const filename =
                parseFilename(res.headers.get('Content-Disposition')) ||
                `formulir-permintaan-cuti-${cuti.id}.docx`;

            downloadBlob(blob, filename);
        } catch (err: any) {
            errorMessage = err.message || 'Gagal cetak formulir.';
        } finally {
            isCetakFormulir = false;
        }
    }

    function parseFilename(disposition: string | null): string | null {
        if (!disposition) return null;
        const match = disposition.match(/filename="?([^"]+)"?/);
        return match ? match[1] : null;
    }

    function downloadBlob(blob: Blob, filename: string) {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    }
</script>

<div class="p-4 md:p-6 max-w-4xl mx-auto">
    <!-- Header -->
    <!-- ✅ relative z-10: cegah heading tenggelam di bawah backdrop drawer mobile -->
    <div class="mb-6 relative z-10">
        <a href="/cuti" class="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Kembali ke Daftar Cuti
        </a>
        <!-- ✅ data-testid: selector stabil, konsisten dengan pola codebase -->
        <h1
            data-testid="cuti-detail-heading"
            class="text-2xl font-bold text-gray-800 mt-2"
        >
            Detail Pengajuan Cuti
        </h1>
    </div>

    {#if errorMessage}
        <div class="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded-r-md">
            <p class="text-sm text-red-700">{errorMessage}</p>
        </div>
    {/if}

    <!-- Data Pegawai -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5 mb-4">
        <h2 class="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Data Pegawai</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6 text-sm">
            <div class="flex justify-between">
                <span class="text-gray-500">Nama</span>
                <span class="font-medium text-gray-800">{cuti.nama_pegawai}</span>
            </div>
            <div class="flex justify-between">
                <span class="text-gray-500">NIP</span>
                <span class="font-mono text-gray-700">{cuti.nip}</span>
            </div>
            <div class="flex justify-between">
                <span class="text-gray-500">Jabatan</span>
                <span class="font-medium text-gray-800">{cuti.jabatan || '-'}</span>
            </div>
            <div class="flex justify-between">
                <span class="text-gray-500">Golongan</span>
                <span class="font-medium text-gray-800">{cuti.golongan || '-'}</span>
            </div>
            <div class="flex justify-between">
                <span class="text-gray-500">Satuan Kerja</span>
                <span class="font-medium text-gray-800">{cuti.satuan_kerja || '-'}</span>
            </div>
            <div class="flex justify-between">
                <span class="text-gray-500">Masa Kerja</span>
                <span class="font-medium text-gray-800">{cuti.masa_kerja || '-'}</span>
            </div>
            <div class="flex justify-between">
                <span class="text-gray-500">Kategori</span>
                <span class="font-medium text-gray-800">{cuti.kategori_pegawai || '-'}</span>
            </div>
        </div>
    </div>

    <!-- Data Cuti -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5 mb-4">
        <h2 class="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Data Cuti</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6 text-sm">
            <div class="flex justify-between">
                <span class="text-gray-500">Jenis Cuti</span>
                <span class="font-medium text-gray-800">{cuti.nama_jenis_cuti}</span>
            </div>
            <div class="flex justify-between">
                <span class="text-gray-500">Status</span>
                <span class="font-medium text-gray-800">{cuti.status}</span>
            </div>
            <div class="flex justify-between sm:col-span-2">
                <span class="text-gray-500">Alasan</span>
                <span class="font-medium text-gray-800 text-right">{cuti.alasan}</span>
            </div>
            <div class="flex justify-between">
                <span class="text-gray-500">Jumlah Hari</span>
                <span class="font-medium text-gray-800">{cuti.jumlah_hari_kerja} hari kerja</span>
            </div>
            <div class="flex justify-between sm:col-span-2">
                <span class="text-gray-500">Periode</span>
                <span class="font-medium text-gray-800">
                    {formatTanggal(cuti.tanggal_mulai)} – {formatTanggal(cuti.tanggal_selesai)}
                </span>
            </div>
        </div>
    </div>

    <!-- Rincian Hari -->
    {#if cuti.tanggal_libur.length > 0}
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5 mb-4">
            <h2 class="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Rincian Hari Libur</h2>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                {#each cuti.tanggal_libur as l}
                    <div class="flex justify-between py-1">
                        <span class="font-mono text-gray-700">{l.tanggal}</span>
                        <span class="text-gray-500">{l.keterangan || '-'}</span>
                    </div>
                {/each}
            </div>
        </div>
    {/if}

    <!-- Catatan Kuota -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5 mb-4">
        <h2 class="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Catatan Kuota</h2>

        <div class="overflow-x-auto">
            <table class="w-full text-sm border-collapse">
                <thead>
                    <tr class="bg-gray-50 border-b border-gray-200">
                        <th class="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider w-12">No</th>
                        <th class="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Jenis Cuti</th>
                        <th class="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider w-24">Tahun</th>
                        <th class="px-3 py-2 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider w-20">Sisa</th>
                        <th class="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Keterangan</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                    <!-- N-2 -->
                    <tr>
                        <td class="px-3 py-2 text-gray-500">1</td>
                        <td class="px-3 py-2 text-gray-700 font-medium">{cuti.nama_jenis_cuti}</td>
                        <td class="px-3 py-2 text-gray-700 font-mono">N - 2</td>
                        <td class="px-3 py-2 text-right text-gray-800 font-semibold">{cuti.sisa_n2}</td>
                        <td class="px-3 py-2 text-gray-600">{cuti.carry_n2}</td>
                    </tr>

                    <!-- N-1 -->
                    <tr>
                        <td class="px-3 py-2"></td>
                        <td class="px-3 py-2"></td>
                        <td class="px-3 py-2 text-gray-700 font-mono">N - 1</td>
                        <td class="px-3 py-2 text-right text-gray-800 font-semibold">{cuti.sisa_n1}</td>
                        <td class="px-3 py-2 text-gray-600">{cuti.carry_n1}</td>
                    </tr>

                    <!-- N -->
                    <tr>
                        <td class="px-3 py-2"></td>
                        <td class="px-3 py-2"></td>
                        <td class="px-3 py-2 text-gray-700 font-mono">N</td>
                        <td class="px-3 py-2 text-right text-gray-800 font-semibold">{cuti.sisa_n}</td>
                        <td class="px-3 py-2 text-gray-700 font-mono text-xs">
                            {cuti.sisa_n_rumus || '-'}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>

    <!-- Aksi -->
    <!-- ✅ sticky bottom-0 di mobile: tombol selalu accessible, tidak tertutup drawer -->
    <!-- ✅ md:static: kembali ke layout normal di desktop -->
    <!-- ✅ z-20: di atas konten & backdrop drawer -->
    <div
        data-testid="cuti-actions"
        class="flex flex-wrap gap-3 justify-end sticky bottom-0 z-20 bg-white/95 backdrop-blur-sm pt-3 pb-2 -mx-4 px-4 border-t border-gray-100 md:static md:bg-transparent md:backdrop-blur-none md:mx-0 md:px-0 md:pt-0 md:pb-0 md:border-t-0"
    >
        <!-- CETAK SURAT -->
        <button
            data-testid="btn-cetak-surat"
            onclick={handleCetakSurat}
            disabled={isCetakSurat}
            class="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
        >
            {#if isCetakSurat}
                <svg class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                </svg>
                Memproses...
            {:else}
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Cetak Surat
            {/if}
        </button>

        <!-- CETAK FORMULIR -->
        <button
            data-testid="btn-cetak-formulir"
            onclick={handleCetakFormulir}
            disabled={isCetakFormulir}
            class="px-4 py-2 text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
        >
            {#if isCetakFormulir}
                <svg class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                </svg>
                Memproses...
            {:else}
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
                Cetak Formulir
            {/if}
        </button>

        <a
            href={`/cuti/${cuti.id}/edit`}
            class="px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
        >
            Edit
        </a>
        <button
            onclick={handleDelete}
            disabled={isDeleting}
            class="px-4 py-2 text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
        >
            {isDeleting ? 'Menghapus...' : 'Hapus'}
        </button>
    </div>
</div>
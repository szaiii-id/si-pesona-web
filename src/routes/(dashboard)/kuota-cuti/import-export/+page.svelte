<script lang="ts">
    import {
        exportKuotaCuti,
        downloadTemplateKuotaCuti
    } from '$lib/services/kuotaCutiExportService';
    import {
        previewImportKuotaCuti,
        commitImportKuotaCuti
    } from '$lib/services/kuotaCutiImportService';
    import type {
        ImportPreviewResponse,
        ImportCommitResponse
    } from '$lib/types/kuota_cuti_import';

    // ==========================================
    // STATE — Export
    // ==========================================
    let isExporting = $state(false);
    let isDownloadingTemplate = $state(false);
    let exportError = $state<string | null>(null);

    // ==========================================
    // STATE — Import
    // ==========================================
    let selectedFile = $state<File | null>(null);
    let isPreviewing = $state(false);
    let isCommitting = $state(false);
    let previewResult = $state<ImportPreviewResponse | null>(null);
    let commitResult = $state<ImportCommitResponse | null>(null);
    let importError = $state<string | null>(null);

    // ==========================================
    // HANDLER — Export
    // ==========================================
    async function handleExport() {
        isExporting = true;
        exportError = null;

        try {
            await exportKuotaCuti();
        } catch (err: unknown) {
            exportError = err instanceof Error ? err.message : 'Gagal export';
        } finally {
            isExporting = false;
        }
    }

    async function handleDownloadTemplate() {
        isDownloadingTemplate = true;
        exportError = null;

        try {
            await downloadTemplateKuotaCuti();
        } catch (err: unknown) {
            exportError =
                err instanceof Error ? err.message : 'Gagal download template';
        } finally {
            isDownloadingTemplate = false;
        }
    }

    // ==========================================
    // HANDLER — Import
    // ==========================================
    function handleFileChange(event: Event) {
        const input = event.target as HTMLInputElement;
        const file = input.files?.[0] ?? null;

        if (!file) {
            selectedFile = null;
            return;
        }

        // Validasi extension
        if (!file.name.toLowerCase().endsWith('.xlsx')) {
            importError = 'File harus berformat .xlsx';
            selectedFile = null;
            input.value = '';
            return;
        }

        // Validasi size (5 MB)
        if (file.size > 5 * 1024 * 1024) {
            importError = 'Ukuran file maksimal 5 MB';
            selectedFile = null;
            input.value = '';
            return;
        }

        selectedFile = file;
        previewResult = null;
        commitResult = null;
        importError = null;
    }

    async function handlePreview() {
        if (!selectedFile) return;

        isPreviewing = true;
        importError = null;
        previewResult = null;
        commitResult = null;

        try {
            previewResult = await previewImportKuotaCuti(selectedFile);
        } catch (err: unknown) {
            importError = err instanceof Error ? err.message : 'Gagal preview';
        } finally {
            isPreviewing = false;
        }
    }

    async function handleCommit() {
        if (!selectedFile) return;

        isCommitting = true;
        importError = null;

        try {
            commitResult = await commitImportKuotaCuti(selectedFile);
            previewResult = null;
            selectedFile = null;

            // Reset input file
            const input = document.getElementById('input-file-excel') as HTMLInputElement | null;
            if (input) input.value = '';
        } catch (err: unknown) {
            importError = err instanceof Error ? err.message : 'Gagal import';
        } finally {
            isCommitting = false;
        }
    }

    function handleReset() {
        selectedFile = null;
        previewResult = null;
        commitResult = null;
        importError = null;

        const input = document.getElementById('input-file-excel') as HTMLInputElement | null;
        if (input) input.value = '';
    }
</script>

<div class="p-4 md:p-6 max-w-4xl mx-auto">

    <!-- Breadcrumb -->
    <div class="mb-4 flex items-center gap-2 text-sm flex-wrap">
        <a
            href="/kuota-cuti"
            class="flex items-center gap-1 text-gray-500 hover:text-gray-700 transition-colors"
        >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Kuota Cuti
        </a>
        <span class="text-gray-300">/</span>
        <span class="text-amber-600 font-medium">Import / Export</span>
    </div>

    <!-- Header -->
    <div class="mb-6">
        <h1 class="text-2xl font-bold text-gray-800">Import / Export Kuota Cuti</h1>
        <p class="text-sm text-gray-500 mt-1">
            Export data kuota cuti, download template, atau import massal via Excel
        </p>
    </div>

    <!-- ============================================ -->
    <!-- SECTION: EXPORT -->
    <!-- ============================================ -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
        <h2 class="text-lg font-semibold text-gray-800 mb-1">Export Excel</h2>
        <p class="text-sm text-gray-500 mb-4">
            Download semua data kuota cuti pegawai dalam format Excel.
            Format: <span class="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded">nip | nama | kuota_N2 | terpakai_N2 | kuota_N1 | terpakai_N1 | kuota_N | terpakai_N</span>
        </p>

        <div class="flex flex-wrap gap-3">
            <button
                onclick={handleExport}
                disabled={isExporting}
                class="bg-emerald-600 hover:enabled:bg-emerald-700 text-white px-4 py-2.5 rounded-lg
                       text-sm font-medium transition-colors flex items-center gap-2
                       disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {#if isExporting}
                    <svg class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Mengunduh...
                {:else}
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Export Excel
                {/if}
            </button>

            <button
                onclick={handleDownloadTemplate}
                disabled={isDownloadingTemplate}
                class="bg-blue-600 hover:enabled:bg-blue-700 text-white px-4 py-2.5 rounded-lg
                       text-sm font-medium transition-colors flex items-center gap-2
                       disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {#if isDownloadingTemplate}
                    <svg class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Mengunduh...
                {:else}
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Download Template
                {/if}
            </button>
        </div>

        {#if exportError}
            <div class="mt-4 bg-red-50 border-l-4 border-red-500 p-3 rounded-r-md">
                <p class="text-sm text-red-700">{exportError}</p>
            </div>
        {/if}
    </div>

    <!-- ============================================ -->
    <!-- SECTION: IMPORT -->
    <!-- ============================================ -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h2 class="text-lg font-semibold text-gray-800 mb-1">Import Excel</h2>
        <p class="text-sm text-gray-500 mb-4">
            Upload file Excel berisi data kuota cuti pegawai.
            Baris dengan NIP yang sudah ada akan di-update.
        </p>

        <!-- Info format -->
        <div class="bg-blue-50 border border-blue-100 rounded-lg p-3 mb-4">
            <p class="text-xs text-blue-700 font-semibold mb-1">Format Excel:</p>
            <p class="text-xs text-blue-600 font-mono">
                nip | nama | kuota_N2 | terpakai_N2 | kuota_N1 | terpakai_N1 | kuota_N | terpakai_N
            </p>
            <p class="text-xs text-blue-600 mt-2">
                Sistem akan otomatis menghitung carry over:
                <br>• Carry N-1 = MIN(max(0, kuota_N1 - terpakai_N1), 6)
                <br>• Carry N-2 = MIN(max(0, kuota_N2 - terpakai_N2), 6)
            </p>
            <p class="text-xs text-blue-600 mt-2">
                Sel <span class="font-semibold">kuota</span> kosong → default 12.
                Sel <span class="font-semibold">terpakai</span> kosong → pakai nilai dari database.
            </p>
        </div>

        <!-- Upload -->
        <div class="mb-4">
            <label for="input-file-excel" class="block text-sm font-medium text-gray-700 mb-2">
                Pilih File Excel (.xlsx, max 5 MB)
            </label>
            <input
                id="input-file-excel"
                type="file"
                accept=".xlsx"
                onchange={handleFileChange}
                disabled={isPreviewing || isCommitting}
                class="block w-full text-sm text-gray-600
                       file:mr-3 file:py-2 file:px-4
                       file:rounded-lg file:border-0
                       file:text-sm file:font-medium
                       file:bg-blue-50 file:text-blue-700
                       hover:file:bg-blue-100
                       disabled:opacity-50 disabled:cursor-not-allowed"
            />

            {#if selectedFile}
                <p class="text-xs text-gray-500 mt-2">
                    Terpilih: <span class="font-medium">{selectedFile.name}</span>
                    ({Math.round(selectedFile.size / 1024)} KB)
                </p>
            {/if}
        </div>

        <!-- Action buttons -->
        <div class="flex flex-wrap gap-3 mb-4">
            <button
                onclick={handlePreview}
                disabled={!selectedFile || isPreviewing || isCommitting}
                class="bg-amber-600 hover:enabled:bg-amber-700 text-white px-4 py-2.5 rounded-lg
                       text-sm font-medium transition-colors flex items-center gap-2
                       disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {#if isPreviewing}
                    <svg class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Memproses...
                {:else}
                    Preview
                {/if}
            </button>

            {#if selectedFile || previewResult || commitResult}
                <button
                    onclick={handleReset}
                    disabled={isPreviewing || isCommitting}
                    class="bg-gray-100 hover:enabled:bg-gray-200 text-gray-700 px-4 py-2.5 rounded-lg
                           text-sm font-medium transition-colors
                           disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Reset
                </button>
            {/if}
        </div>

        <!-- Error -->
        {#if importError}
            <div class="bg-red-50 border-l-4 border-red-500 p-3 mb-4 rounded-r-md">
                <p class="text-sm text-red-700">{importError}</p>
            </div>
        {/if}

        <!-- Preview result -->
        {#if previewResult}
            <div class="border-t border-gray-100 pt-4">
                <h3 class="text-sm font-semibold text-gray-700 mb-3">Ringkasan Preview</h3>

                <div class="grid grid-cols-3 gap-3 mb-4">
                    <div class="bg-gray-50 rounded-lg p-3 text-center">
                        <p class="text-2xl font-bold text-gray-700">{previewResult.total}</p>
                        <p class="text-xs text-gray-500 mt-1">Total Baris</p>
                    </div>
                    <div class="bg-emerald-50 rounded-lg p-3 text-center">
                        <p class="text-2xl font-bold text-emerald-700">{previewResult.inserted}</p>
                        <p class="text-xs text-emerald-600 mt-1">Akan Di-import</p>
                    </div>
                    <div class="bg-amber-50 rounded-lg p-3 text-center">
                        <p class="text-2xl font-bold text-amber-700">{previewResult.skipped}</p>
                        <p class="text-xs text-amber-600 mt-1">Di-skip</p>
                    </div>
                </div>

                {#if previewResult.errors.length > 0}
                    <div class="bg-red-50 border border-red-200 rounded-lg p-3 mb-4 max-h-60 overflow-y-auto">
                        <p class="text-sm font-semibold text-red-700 mb-2">
                            {previewResult.errors.length} Baris Error:
                        </p>
                        <ul class="space-y-1 text-xs text-red-700">
                            {#each previewResult.errors as err (err.row)}
                                <li>
                                    <span class="font-mono">Baris {err.row}</span>
                                    {#if err.nip}<span class="text-red-500">({err.nip})</span>{/if}:
                                    {err.error}
                                </li>
                            {/each}
                        </ul>
                    </div>
                {/if}

                <!-- Commit button -->
                {#if previewResult.errors.length === 0 && previewResult.inserted > 0}
                    <div class="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                        <p class="text-sm text-blue-700">
                            Siap meng-import <strong>{previewResult.inserted}</strong> pegawai.
                            Setiap pegawai = 3 baris kuota (N-2, N-1, N).
                        </p>
                    </div>

                    <button
                        onclick={handleCommit}
                        disabled={isCommitting}
                        class="bg-blue-600 hover:enabled:bg-blue-700 text-white px-4 py-2.5 rounded-lg
                               text-sm font-medium transition-colors flex items-center gap-2
                               disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {#if isCommitting}
                            <svg class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Memproses...
                        {:else}
                            Konfirmasi Import
                        {/if}
                    </button>
                {/if}

                {#if previewResult.errors.length > 0}
                    <div class="bg-amber-50 border border-amber-200 rounded-lg p-3">
                        <div class="flex items-start gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-amber-600 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01M5.07 19h13.86c1.54 0 2.5-1.67 1.73-3L13.73 4c-.77-1.33-2.69-1.33-3.46 0L3.34 16c-.77 1.33.19 3 1.73 3z" />
                            </svg>
                            <p class="text-sm text-amber-700">
                                Ada {previewResult.errors.length} baris error. Perbaiki file Excel lalu upload ulang.
                            </p>
                        </div>
                    </div>
                {/if}
            </div>
        {/if}

        <!-- Commit result -->
        {#if commitResult}
            <div class="border-t border-gray-100 pt-4">
                <div class="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                    <div class="flex items-center gap-2 mb-3">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-emerald-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <p class="text-sm font-semibold text-emerald-800">Import Berhasil</p>
                    </div>

                    <div class="grid grid-cols-3 gap-3">
                        <div class="bg-white rounded-lg p-3 text-center">
                            <p class="text-2xl font-bold text-gray-700">{commitResult.total}</p>
                            <p class="text-xs text-gray-500 mt-1">Total Baris</p>
                        </div>
                        <div class="bg-white rounded-lg p-3 text-center">
                            <p class="text-2xl font-bold text-emerald-700">{commitResult.inserted}</p>
                            <p class="text-xs text-emerald-600 mt-1">Pegawai</p>
                        </div>
                        <div class="bg-white rounded-lg p-3 text-center">
                            <p class="text-2xl font-bold text-amber-700">{commitResult.skipped}</p>
                            <p class="text-xs text-amber-600 mt-1">Di-skip</p>
                        </div>
                    </div>

                    <p class="text-xs text-emerald-600 mt-3">
                        Total baris kuota yang diproses: <strong>{commitResult.inserted * 3}</strong> (3 tahun × {commitResult.inserted} pegawai)
                    </p>
                </div>
            </div>
        {/if}
    </div>
</div>
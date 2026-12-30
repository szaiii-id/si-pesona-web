<script lang="ts">
	import { exportPegawai, downloadTemplate } from '$lib/services/pegawaiExportService';
	import { previewImport, commitImport } from '$lib/services/pegawaiImportService';
	import type { ImportPreviewResponse, ImportCommitResponse } from '$lib/types/pegawai_import';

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
			await exportPegawai();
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
			await downloadTemplate();
		} catch (err: unknown) {
			exportError = err instanceof Error ? err.message : 'Gagal download template';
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
			previewResult = await previewImport(selectedFile);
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
			commitResult = await commitImport(selectedFile);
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

<div class="mx-auto max-w-4xl p-4 md:p-6">
	<!-- Header -->
	<div class="mb-6">
		<h1 class="text-2xl font-bold text-gray-800">Import / Export Pegawai</h1>
		<p class="mt-1 text-sm text-gray-500">
			Export data pegawai, download template, atau import massal via Excel
		</p>
	</div>

	<!-- ============================================ -->
	<!-- SECTION: EXPORT -->
	<!-- ============================================ -->
	<div class="mb-6 rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
		<h2 class="mb-1 text-lg font-semibold text-gray-800">Export Excel</h2>
		<p class="mb-4 text-sm text-gray-500">
			Download semua data pegawai dalam format Excel (2 sheet: Data Pegawai + Referensi).
		</p>

		<div class="flex flex-wrap gap-3">
			<button
				onclick={handleExport}
				disabled={isExporting}
				class="flex items-center gap-2 rounded-lg bg-emerald-600 px-4
                       py-2.5 text-sm font-medium text-white transition-colors hover:enabled:bg-emerald-700
                       disabled:cursor-not-allowed disabled:opacity-50"
			>
				{#if isExporting}
					<svg
						class="h-4 w-4 animate-spin"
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
					Mengunduh...
				{:else}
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
							d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
						/>
					</svg>
					Export Excel
				{/if}
			</button>

			<button
				onclick={handleDownloadTemplate}
				disabled={isDownloadingTemplate}
				class="flex items-center gap-2 rounded-lg bg-blue-600 px-4
                       py-2.5 text-sm font-medium text-white transition-colors hover:enabled:bg-blue-700
                       disabled:cursor-not-allowed disabled:opacity-50"
			>
				{#if isDownloadingTemplate}
					<svg
						class="h-4 w-4 animate-spin"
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
					Mengunduh...
				{:else}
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
							d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
						/>
					</svg>
					Download Template
				{/if}
			</button>
		</div>

		{#if exportError}
			<div class="mt-4 rounded-r-md border-l-4 border-red-500 bg-red-50 p-3">
				<p class="text-sm text-red-700">{exportError}</p>
			</div>
		{/if}
	</div>

	<!-- ============================================ -->
	<!-- SECTION: IMPORT -->
	<!-- ============================================ -->
	<div class="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
		<h2 class="mb-1 text-lg font-semibold text-gray-800">Import Excel</h2>
		<p class="mb-4 text-sm text-gray-500">
			Upload file Excel berisi data pegawai. Baris dengan NIP yang sudah ada akan di-skip.
		</p>

		<!-- Upload -->
		<div class="mb-4">
			<label for="input-file-excel" class="mb-2 block text-sm font-medium text-gray-700">
				Pilih File Excel (.xlsx, max 5 MB)
			</label>
			<input
				id="input-file-excel"
				type="file"
				accept=".xlsx"
				onchange={handleFileChange}
				disabled={isPreviewing || isCommitting}
				class="block w-full text-sm text-gray-600
                       file:mr-3 file:rounded-lg file:border-0
                       file:bg-blue-50 file:px-4
                       file:py-2 file:text-sm
                       file:font-medium file:text-blue-700
                       hover:file:bg-blue-100
                       disabled:cursor-not-allowed disabled:opacity-50"
			/>

			{#if selectedFile}
				<p class="mt-2 text-xs text-gray-500">
					Terpilih: <span class="font-medium">{selectedFile.name}</span>
					({Math.round(selectedFile.size / 1024)} KB)
				</p>
			{/if}
		</div>

		<!-- Action buttons -->
		<div class="mb-4 flex flex-wrap gap-3">
			<button
				onclick={handlePreview}
				disabled={!selectedFile || isPreviewing || isCommitting}
				class="flex items-center gap-2 rounded-lg bg-amber-600 px-4
                       py-2.5 text-sm font-medium text-white transition-colors hover:enabled:bg-amber-700
                       disabled:cursor-not-allowed disabled:opacity-50"
			>
				{#if isPreviewing}
					<svg
						class="h-4 w-4 animate-spin"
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
					Memproses...
				{:else}
					Preview
				{/if}
			</button>

			{#if selectedFile || previewResult || commitResult}
				<button
					onclick={handleReset}
					disabled={isPreviewing || isCommitting}
					class="rounded-lg bg-gray-100 px-4 py-2.5 text-sm font-medium
                           text-gray-700 transition-colors hover:enabled:bg-gray-200
                           disabled:cursor-not-allowed disabled:opacity-50"
				>
					Reset
				</button>
			{/if}
		</div>

		<!-- Error -->
		{#if importError}
			<div class="mb-4 rounded-r-md border-l-4 border-red-500 bg-red-50 p-3">
				<p class="text-sm text-red-700">{importError}</p>
			</div>
		{/if}

		<!-- Preview result -->
		{#if previewResult}
			<div class="border-t border-gray-100 pt-4">
				<h3 class="mb-3 text-sm font-semibold text-gray-700">Ringkasan Preview</h3>

				<div class="mb-4 grid grid-cols-3 gap-3">
					<div class="rounded-lg bg-gray-50 p-3 text-center">
						<p class="text-2xl font-bold text-gray-700">{previewResult.total}</p>
						<p class="mt-1 text-xs text-gray-500">Total Baris</p>
					</div>
					<div class="rounded-lg bg-emerald-50 p-3 text-center">
						<p class="text-2xl font-bold text-emerald-700">{previewResult.inserted}</p>
						<p class="mt-1 text-xs text-emerald-600">Akan Di-insert</p>
					</div>
					<div class="rounded-lg bg-amber-50 p-3 text-center">
						<p class="text-2xl font-bold text-amber-700">{previewResult.skipped}</p>
						<p class="mt-1 text-xs text-amber-600">Di-skip</p>
					</div>
				</div>

				{#if previewResult.errors.length > 0}
					<div class="mb-4 max-h-60 overflow-y-auto rounded-lg border border-red-200 bg-red-50 p-3">
						<p class="mb-2 text-sm font-semibold text-red-700">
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
					<div class="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-3">
						<p class="text-sm text-blue-700">
							Siap meng-import <strong>{previewResult.inserted}</strong> pegawai baru.
						</p>
					</div>

					<button
						onclick={handleCommit}
						disabled={isCommitting}
						class="flex items-center gap-2 rounded-lg bg-blue-600 px-4
                               py-2.5 text-sm font-medium text-white transition-colors hover:enabled:bg-blue-700
                               disabled:cursor-not-allowed disabled:opacity-50"
					>
						{#if isCommitting}
							<svg
								class="h-4 w-4 animate-spin"
								xmlns="http://www.w3.org/2000/svg"
								fill="none"
								viewBox="0 0 24 24"
							>
								<circle
									class="opacity-25"
									cx="12"
									cy="12"
									r="10"
									stroke="currentColor"
									stroke-width="4"
								></circle>
								<path
									class="opacity-75"
									fill="currentColor"
									d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
								></path>
							</svg>
							Memproses...
						{:else}
							Konfirmasi Import
						{/if}
					</button>
				{/if}

				{#if previewResult.errors.length > 0}
					<div class="rounded-lg border border-amber-200 bg-amber-50 p-3">
						<p class="text-sm text-amber-700">
							⚠️ Ada {previewResult.errors.length} baris error. Perbaiki file Excel lalu upload ulang.
						</p>
					</div>
				{/if}
			</div>
		{/if}

		<!-- Commit result -->
		{#if commitResult}
			<div class="border-t border-gray-100 pt-4">
				<div class="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
					<p class="mb-3 text-sm font-semibold text-emerald-800">✅ Import Berhasil</p>

					<div class="grid grid-cols-3 gap-3">
						<div class="rounded-lg bg-white p-3 text-center">
							<p class="text-2xl font-bold text-gray-700">{commitResult.total}</p>
							<p class="mt-1 text-xs text-gray-500">Total Baris</p>
						</div>
						<div class="rounded-lg bg-white p-3 text-center">
							<p class="text-2xl font-bold text-emerald-700">{commitResult.inserted}</p>
							<p class="mt-1 text-xs text-emerald-600">Berhasil Insert</p>
						</div>
						<div class="rounded-lg bg-white p-3 text-center">
							<p class="text-2xl font-bold text-amber-700">{commitResult.skipped}</p>
							<p class="mt-1 text-xs text-amber-600">Di-skip</p>
						</div>
					</div>
				</div>
			</div>
		{/if}
	</div>
</div>

<script lang="ts">
	import { informasiService } from '$lib/services/informasiService';
	import { triggerDownload } from '$lib/api/client';
	import { user } from '$lib/stores/authStore';
	import { confirmDialog } from '$lib/stores/confirm.svelte';
	import Modal from '$lib/components/ui/Modal.svelte';
	import { formatTanggalPendek } from '$lib/utils/tanggal';
	import type {
		Informasi,
		InformasiKategori,
		InformasiLampiran,
		InformasiPagination
	} from '$lib/types/informasi';

	interface Props {
		kategori: InformasiKategori;
	}

	let { kategori }: Props = $props();

	const PAGE_SIZE = 10;
	const MAX_FILE_SIZE = 10 * 1024 * 1024;
	const MAX_FILES = 10;
	const MAX_TOTAL_FILES = 20;
	const ALLOWED_EXT = ['pdf', 'docx', 'xlsx', 'pptx', 'jpg', 'jpeg', 'png'];
	const FILE_ACCEPT = '.pdf,.docx,.xlsx,.pptx,.jpg,.jpeg,.png';

	const isOperator = $derived($user?.role === 'admin' || $user?.role === 'operator');
	const pageConfig = $derived(
		kategori === 'perpustakaan'
			? {
					title: 'Perpustakaan',
					subtitle: 'Koleksi dokumen, panduan, aturan, dan regulasi penting instansi.'
				}
			: {
					title: 'Papan Pengumuman',
					subtitle: 'Informasi, edaran, dan pengumuman terbaru instansi.'
				}
	);

	let items = $state.raw<Informasi[]>([]);
	let pagination = $state.raw<InformasiPagination | null>(null);
	let loading = $state(false);
	let loadingMore = $state(false);
	let errorMessage = $state<string | null>(null);
	let successMessage = $state<string | null>(null);
	let requestSeq = 0;

	let searchInput = $state('');
	let searchQuery = $state('');
	let reloadKey = $state(0);

	let isModalOpen = $state(false);
	let modalMode = $state<'tambah' | 'edit'>('tambah');
	let editingId = $state(0);
	let formJudul = $state('');
	let formDeskripsi = $state('');
	let formCatatan = $state('');
	let formError = $state('');
	let formSuccess = $state('');
	let isSubmitting = $state(false);
	let existingLampiran = $state.raw<InformasiLampiran[]>([]);
	let newFiles = $state.raw<File[]>([]);
	let fileInputKey = $state(0);
	let deletingLampiranId = $state<number | null>(null);
	let downloadingId = $state<string | null>(null);

	$effect(() => {
		const value = searchInput.trim();
		const timer = setTimeout(() => {
			searchQuery = value;
		}, 300);
		return () => clearTimeout(timer);
	});

	$effect(() => {
		const kat = kategori;
		const search = searchQuery;
		void reloadKey;
		const seq = ++requestSeq;
		loading = true;
		errorMessage = null;
		informasiService
			.getAll({ kategori: kat, search: search || undefined, page: 1, limit: PAGE_SIZE })
			.then((res) => {
				if (seq !== requestSeq) return;
				items = res.data;
				pagination = res.pagination;
			})
			.catch((err: unknown) => {
				if (seq !== requestSeq) return;
				items = [];
				pagination = null;
				errorMessage = err instanceof Error ? err.message : 'Gagal memuat data informasi.';
			})
			.finally(() => {
				if (seq === requestSeq) loading = false;
			});
	});

	async function loadMore() {
		if (!pagination || loadingMore || items.length >= pagination.total) return;
		const seq = requestSeq;
		loadingMore = true;
		try {
			const res = await informasiService.getAll({
				kategori,
				search: searchQuery || undefined,
				page: pagination.page + 1,
				limit: PAGE_SIZE
			});
			if (seq !== requestSeq) return;
			items = [...items, ...res.data];
			pagination = res.pagination;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal memuat data berikutnya.';
		} finally {
			loadingMore = false;
		}
	}

	function clearMessages() {
		errorMessage = null;
		successMessage = null;
	}

	function resetForm() {
		formJudul = '';
		formDeskripsi = '';
		formCatatan = '';
		formError = '';
		formSuccess = '';
		existingLampiran = [];
		newFiles = [];
		fileInputKey += 1;
	}

	function openCreate() {
		modalMode = 'tambah';
		editingId = 0;
		resetForm();
		isModalOpen = true;
	}

	function openEdit(item: Informasi) {
		modalMode = 'edit';
		editingId = item.id;
		resetForm();
		formJudul = item.judul;
		formDeskripsi = item.deskripsi ?? '';
		formCatatan = item.catatan ?? '';
		existingLampiran = item.lampiran ?? [];
		isModalOpen = true;
	}

	function closeModal() {
		if (isSubmitting) return;
		isModalOpen = false;
		formError = '';
		formSuccess = '';
	}

	function validateFile(file: File): string | null {
		const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
		if (!ALLOWED_EXT.includes(ext)) {
			return `${file.name}: format harus PDF, DOCX, XLSX, PPTX, JPG, atau PNG`;
		}
		if (file.size === 0) return `${file.name}: file kosong`;
		if (file.size > MAX_FILE_SIZE) return `${file.name}: ukuran maksimal 10 MB`;
		return null;
	}

	function handleFileSelect(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const chosen = Array.from(input.files ?? []);
		const errors: string[] = [];
		const valid: File[] = [];
		for (const file of chosen) {
			const err = validateFile(file);
			if (err) errors.push(err);
			else valid.push(file);
		}
		if (valid.length > 0) {
			if (existingLampiran.length + newFiles.length + valid.length > MAX_TOTAL_FILES) {
				errors.push(`Total lampiran maksimal ${MAX_TOTAL_FILES} file per dokumen`);
			} else if (valid.length > MAX_FILES) {
				errors.push(`Maksimal ${MAX_FILES} file per unggahan`);
			} else {
				newFiles = [...newFiles, ...valid];
			}
		}
		formError = errors.length > 0 ? errors.join('. ') : '';
		input.value = '';
		fileInputKey += 1;
	}

	function removeNewFile(index: number) {
		newFiles = newFiles.filter((_, i) => i !== index);
	}

	function validateForm(): string | null {
		const judul = formJudul.trim();
		if (judul.length < 3 || judul.length > 200) return 'Judul wajib diisi (3-200 karakter).';
		if (formDeskripsi.trim().length > 5000) return 'Deskripsi maksimal 5000 karakter.';
		if (formCatatan.trim().length > 1000) return 'Catatan maksimal 1000 karakter.';
		return null;
	}

	async function handleSubmit(event: Event) {
		event.preventDefault();
		if (isSubmitting) return;
		formError = '';
		const validationError = validateForm();
		if (validationError) {
			formError = validationError;
			return;
		}
		isSubmitting = true;
		try {
			const payload = {
				kategori,
				judul: formJudul.trim(),
				deskripsi: formDeskripsi.trim(),
				catatan: formCatatan.trim()
			};
			let saved: Informasi;
			if (modalMode === 'tambah') {
				saved = await informasiService.create(payload);
			} else {
				saved = await informasiService.update(editingId, payload);
			}

			let uploadError: string | null = null;
			if (newFiles.length > 0) {
				try {
					await informasiService.uploadLampiran(saved.id, newFiles);
				} catch (err: unknown) {
					uploadError = err instanceof Error ? err.message : 'Sebagian lampiran gagal diunggah.';
				}
			}

			isModalOpen = false;
			if (uploadError) {
				errorMessage = `Dokumen tersimpan, tetapi lampiran gagal diunggah: ${uploadError}`;
				successMessage = null;
			} else {
				successMessage =
					modalMode === 'tambah' ? 'Dokumen berhasil ditambahkan.' : 'Dokumen berhasil diperbarui.';
				errorMessage = null;
			}
			reloadKey += 1;
		} catch (err: unknown) {
			formError = err instanceof Error ? err.message : 'Gagal menyimpan dokumen.';
		} finally {
			isSubmitting = false;
		}
	}

	async function handleDelete(item: Informasi) {
		const ok = await confirmDialog.show(
			'Hapus Dokumen',
			`Hapus "${item.judul}"? Dokumen akan dihapus dari daftar informasi.`
		);
		if (!ok) return;
		clearMessages();
		try {
			await informasiService.delete(item.id);
			successMessage = 'Dokumen berhasil dihapus.';
			reloadKey += 1;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal menghapus dokumen.';
		}
	}

	async function handleDeleteLampiran(lampiran: InformasiLampiran) {
		if (deletingLampiranId !== null) return;
		const ok = await confirmDialog.show(
			'Hapus Lampiran',
			`Hapus lampiran "${lampiran.nama_asli}"? Tindakan ini tidak dapat dibatalkan.`
		);
		if (!ok) return;
		deletingLampiranId = lampiran.id;
		formError = '';
		try {
			await informasiService.deleteLampiran(editingId, lampiran.id);
			existingLampiran = existingLampiran.filter((l) => l.id !== lampiran.id);
			formSuccess = 'Lampiran berhasil dihapus.';
			reloadKey += 1;
		} catch (err: unknown) {
			formError = err instanceof Error ? err.message : 'Gagal menghapus lampiran.';
		} finally {
			deletingLampiranId = null;
		}
	}

	async function handleDownload(item: Informasi, lampiran: InformasiLampiran, preview = false) {
		const key = `${lampiran.id}:${preview ? 'preview' : 'download'}`;
		if (downloadingId !== null) return;
		downloadingId = key;
		errorMessage = null;
		try {
			const { blob, filename } = await informasiService.downloadLampiran(
				item.id,
				lampiran.id,
				preview
			);
			if (preview) {
				const url = window.URL.createObjectURL(blob);
				window.open(url, '_blank', 'noopener,noreferrer');
				setTimeout(() => window.URL.revokeObjectURL(url), 60000);
			} else {
				triggerDownload(blob, filename || lampiran.nama_asli);
			}
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengunduh lampiran.';
		} finally {
			downloadingId = null;
		}
	}

	function isPreviewable(mime: string): boolean {
		return mime === 'application/pdf' || mime === 'image/jpeg' || mime === 'image/png';
	}

	function formatUkuran(bytes: number): string {
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
		return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
	}

	function formatTanggalWaktu(value: string): string {
		const [datePart, timePart = ''] = value.split(' ');
		const date = formatTanggalPendek(datePart);
		return timePart ? `${date}, ${timePart.slice(0, 5)}` : date;
	}

	function fileBadgeClass(mime: string): string {
		if (mime === 'application/pdf') return 'bg-red-50 text-red-700 border-red-100';
		if (mime.startsWith('image/')) return 'bg-violet-50 text-violet-700 border-violet-100';
		if (mime.includes('spreadsheetml')) return 'bg-emerald-50 text-emerald-700 border-emerald-100';
		if (mime.includes('presentationml')) return 'bg-amber-50 text-amber-700 border-amber-100';
		return 'bg-blue-50 text-blue-700 border-blue-100';
	}

	function fileBadge(mime: string, nama: string): string {
		if (mime === 'application/pdf') return 'PDF';
		if (mime === 'image/jpeg' || mime === 'image/png') return 'IMG';
		const ext = nama.split('.').pop()?.toUpperCase() ?? 'DOC';
		return ext.slice(0, 4);
	}
</script>

{#snippet lampiranItem(item: Informasi, lampiran: InformasiLampiran)}
	<div
		class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-100 bg-gray-50/70 p-3"
	>
		<div class="flex min-w-0 items-center gap-3">
			<span
				class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-[10px] font-bold {fileBadgeClass(
					lampiran.mime_type
				)}"
			>
				{fileBadge(lampiran.mime_type, lampiran.nama_asli)}
			</span>
			<div class="min-w-0">
				<p class="truncate text-sm font-medium text-gray-800">{lampiran.nama_asli}</p>
				<p class="text-xs text-gray-500">{formatUkuran(lampiran.ukuran)}</p>
			</div>
		</div>
		<div class="flex items-center gap-2">
			{#if isPreviewable(lampiran.mime_type)}
				<button
					type="button"
					onclick={() => handleDownload(item, lampiran, true)}
					disabled={downloadingId !== null}
					class="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
				>
					{downloadingId === `${lampiran.id}:preview` ? 'Membuka...' : 'Lihat'}
				</button>
			{/if}
			<button
				type="button"
				onclick={() => handleDownload(item, lampiran, false)}
				disabled={downloadingId !== null}
				class="rounded-md bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50"
			>
				{downloadingId === `${lampiran.id}:download` ? 'Mengunduh...' : 'Unduh'}
			</button>
		</div>
	</div>
{/snippet}

<div class="mx-auto max-w-5xl p-4 md:p-6" data-testid="informasi-board">
	<div class="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
		<div>
			<h1 class="text-2xl font-bold text-gray-800">{pageConfig.title}</h1>
			<p class="mt-1 text-sm text-gray-500">{pageConfig.subtitle}</p>
		</div>
		{#if isOperator}
			<button
				type="button"
				onclick={openCreate}
				class="inline-flex w-fit items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					class="h-4 w-4"
					fill="none"
					viewBox="0 0 24 24"
					stroke="currentColor"
					stroke-width="2"
				>
					<path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
				</svg>
				Tambah Dokumen
			</button>
		{/if}
	</div>

	<div class="mb-4 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
		<div class="flex flex-col gap-2 sm:flex-row">
			<input
				type="search"
				bind:value={searchInput}
				placeholder="Cari judul, deskripsi, atau catatan..."
				aria-label="Cari dokumen"
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			/>
		</div>
		{#if pagination && !loading}
			<p class="mt-2 text-xs text-gray-500">
				Menampilkan {items.length} dari {pagination.total} dokumen
			</p>
		{/if}
	</div>

	{#if errorMessage}
		<div
			class="mb-4 rounded-lg border-l-4 border-red-500 bg-red-50 p-4 text-sm text-red-700"
			role="alert"
		>
			{errorMessage}
		</div>
	{/if}
	{#if successMessage}
		<div
			class="mb-4 rounded-lg border-l-4 border-emerald-500 bg-emerald-50 p-4 text-sm text-emerald-700"
		>
			{successMessage}
		</div>
	{/if}

	{#if loading}
		<div
			class="rounded-xl border border-gray-100 bg-white p-12 text-center text-sm text-gray-500 shadow-sm"
		>
			Memuat data {pageConfig.title.toLowerCase()}...
		</div>
	{:else if items.length === 0}
		<div class="rounded-xl border border-gray-100 bg-white p-12 text-center shadow-sm">
			<svg
				xmlns="http://www.w3.org/2000/svg"
				class="mx-auto mb-3 h-12 w-12 text-gray-300"
				fill="none"
				viewBox="0 0 24 24"
				stroke="currentColor"
				stroke-width="1.8"
			>
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
				/>
			</svg>
			<p class="text-sm text-gray-500">
				{#if searchQuery}
					Tidak ada dokumen yang cocok dengan pencarian "{searchQuery}".
				{:else}
					Belum ada dokumen di {pageConfig.title}.
				{/if}
			</p>
		</div>
	{:else}
		<div class="space-y-4" data-testid="informasi-list">
			{#each items as item (item.id)}
				<article
					class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm"
					data-testid="informasi-card"
				>
					<div class="flex flex-col gap-3">
						<div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
							<div class="min-w-0">
								<div class="mb-2 flex flex-wrap items-center gap-2">
									<span
										class="rounded-full px-2.5 py-0.5 text-xs font-medium {kategori ===
										'perpustakaan'
											? 'bg-amber-100 text-amber-700'
											: 'bg-blue-100 text-blue-700'}"
									>
										{kategori === 'perpustakaan' ? 'Perpustakaan' : 'Pengumuman'}
									</span>
									<span class="text-xs text-gray-500">
										{item.pembuat || 'Admin'} · {formatTanggalWaktu(item.created_at)}
									</span>
								</div>
								<h2 class="text-lg font-semibold text-gray-800">{item.judul}</h2>
								{#if item.deskripsi}
									<p class="mt-2 text-sm whitespace-pre-line text-gray-600">{item.deskripsi}</p>
								{/if}
							</div>
							{#if isOperator}
								<div class="flex shrink-0 items-center gap-2">
									<button
										type="button"
										onclick={() => openEdit(item)}
										class="rounded-md bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
									>
										Edit
									</button>
									<button
										type="button"
										onclick={() => handleDelete(item)}
										class="rounded-md bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
									>
										Hapus
									</button>
								</div>
							{/if}
						</div>

						{#if item.catatan}
							<div
								class="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm whitespace-pre-line text-amber-800"
							>
								<span class="font-semibold">Catatan:</span>
								{item.catatan}
							</div>
						{/if}

						<div class="border-t border-gray-100 pt-3">
							<p class="mb-2 text-xs font-semibold tracking-wider text-gray-400 uppercase">
								Lampiran ({item.lampiran?.length ?? 0})
							</p>
							{#if item.lampiran && item.lampiran.length > 0}
								<div class="space-y-2">
									{#each item.lampiran as lampiran (lampiran.id)}
										{@render lampiranItem(item, lampiran)}
									{/each}
								</div>
							{:else}
								<p class="text-xs text-gray-400 italic">Tidak ada lampiran.</p>
							{/if}
						</div>
					</div>
				</article>
			{/each}
		</div>

		{#if pagination && items.length < pagination.total}
			<div class="mt-6 flex justify-center">
				<button
					type="button"
					onclick={loadMore}
					disabled={loadingMore}
					class="rounded-full border border-gray-200 bg-white px-6 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition-colors hover:bg-gray-50 disabled:opacity-50"
				>
					{loadingMore ? 'Memuat...' : 'Tampilkan Lebih Banyak'}
				</button>
			</div>
		{/if}
	{/if}
</div>

<Modal
	isOpen={isModalOpen}
	title={modalMode === 'tambah' ? 'Tambah Dokumen' : 'Edit Dokumen'}
	onClose={closeModal}
	canCloseByBackdrop={false}
	maxWidth="max-w-2xl"
>
	<form onsubmit={handleSubmit} class="space-y-4">
		{#if formError}
			<div class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
				{formError}
			</div>
		{/if}
		{#if formSuccess}
			<div class="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
				{formSuccess}
			</div>
		{/if}

		<div>
			<label for="informasi_judul" class="mb-1 block text-sm font-medium text-gray-700">
				Judul <span class="text-red-500">*</span>
			</label>
			<input
				id="informasi_judul"
				type="text"
				bind:value={formJudul}
				required
				maxlength="200"
				placeholder="Contoh: Undangan Rapat Koordinasi"
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			/>
		</div>

		<div>
			<label for="informasi_deskripsi" class="mb-1 block text-sm font-medium text-gray-700">
				Deskripsi
			</label>
			<textarea
				id="informasi_deskripsi"
				bind:value={formDeskripsi}
				rows="4"
				maxlength="5000"
				placeholder="Tuliskan keterangan detail di sini..."
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			></textarea>
		</div>

		<div>
			<label for="informasi_catatan" class="mb-1 block text-sm font-medium text-gray-700">
				Catatan Singkat <span class="text-xs font-normal text-gray-400">(opsional)</span>
			</label>
			<textarea
				id="informasi_catatan"
				bind:value={formCatatan}
				rows="2"
				maxlength="1000"
				placeholder="Contoh: Wajib dibawa saat rapat hari Senin!"
				class="w-full rounded-lg border border-amber-200 bg-amber-50/30 px-3 py-2 text-sm focus:ring-2 focus:ring-amber-400 focus:outline-none"
			></textarea>
			<p class="mt-1 text-xs text-gray-500">
				Ditampilkan sebagai kotak highlight pada kartu dokumen.
			</p>
		</div>

		{#if modalMode === 'edit' && existingLampiran.length > 0}
			<div>
				<p class="mb-2 text-sm font-medium text-gray-700">Lampiran Saat Ini</p>
				<div class="space-y-2">
					{#each existingLampiran as lampiran (lampiran.id)}
						<div
							class="flex items-center justify-between gap-2 rounded-lg border border-gray-100 bg-gray-50 p-2.5"
						>
							<div class="min-w-0">
								<p class="truncate text-sm text-gray-700">{lampiran.nama_asli}</p>
								<p class="text-xs text-gray-500">{formatUkuran(lampiran.ukuran)}</p>
							</div>
							<button
								type="button"
								onclick={() => handleDeleteLampiran(lampiran)}
								disabled={deletingLampiranId === lampiran.id}
								class="rounded-md bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
							>
								{deletingLampiranId === lampiran.id ? 'Menghapus...' : 'Hapus'}
							</button>
						</div>
					{/each}
				</div>
			</div>
		{/if}

		<div>
			<label for="informasi_files" class="mb-1 block text-sm font-medium text-gray-700">
				{#if modalMode === 'edit'}Tambah Lampiran Baru{:else}Lampiran{/if}
			</label>
			{#key fileInputKey}
				<input
					id="informasi_files"
					type="file"
					multiple
					accept={FILE_ACCEPT}
					onchange={handleFileSelect}
					class="block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
				/>
			{/key}
			<p class="mt-1 text-xs text-gray-500">
				PDF, DOCX, XLSX, PPTX, JPG, atau PNG. Maksimal 10 MB per file dan 10 file per unggahan.
			</p>
			{#if newFiles.length > 0}
				<ul class="mt-2 space-y-1.5">
					{#each newFiles as file, index (`${file.name}-${index}`)}
						<li
							class="flex items-center justify-between gap-2 rounded-md border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs text-blue-800"
						>
							<span class="truncate">{file.name} ({formatUkuran(file.size)})</span>
							<button
								type="button"
								onclick={() => removeNewFile(index)}
								class="font-medium text-red-600 hover:text-red-800"
							>
								Batal
							</button>
						</li>
					{/each}
				</ul>
			{/if}
		</div>

		<div class="flex justify-end gap-3 border-t border-gray-100 pt-4">
			<button
				type="button"
				onclick={closeModal}
				disabled={isSubmitting}
				class="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 disabled:opacity-50"
			>
				Batal
			</button>
			<button
				type="submit"
				disabled={isSubmitting}
				class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
			>
				{isSubmitting ? 'Menyimpan...' : 'Simpan'}
			</button>
		</div>
	</form>
</Modal>

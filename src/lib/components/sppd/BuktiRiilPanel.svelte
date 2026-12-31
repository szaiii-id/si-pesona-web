<script lang="ts">
	import { confirmDialog } from '$lib/stores/confirm.svelte';
	import { triggerDownload } from '$lib/api/client';
	import { sppdService } from '$lib/services/sppdService';
	import type { BuktiPerjalanan } from '$lib/types/perjalananDinas';

	interface Props {
		sppdId: number;
		suratTugasId?: number | null;
		canMutate?: boolean;
	}

	let { sppdId, suratTugasId = null, canMutate = false }: Props = $props();

	let items = $state.raw<BuktiPerjalanan[]>([]);
	let loading = $state(false);
	let uploading = $state(false);
	let errorMessage = $state<string | null>(null);
	let successMessage = $state<string | null>(null);
	let fileInput = $state<HTMLInputElement | null>(null);
	let selectedFile = $state<File | null>(null);
	let form = $state({
		keterangan_bukti: '',
		tanggal_bukti: '',
		nominal_bukti: '',
		nomor_referensi: ''
	});
	let initialized = $state(false);

	async function load() {
		loading = true;
		errorMessage = null;
		try {
			items = await sppdService.listBukti(sppdId);
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal memuat bukti riil.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		if (!initialized) {
			initialized = true;
			void load();
		}
	});

	function pilihFile(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		selectedFile = input.files?.[0] ?? null;
	}

	async function handleUpload(event: Event) {
		event.preventDefault();
		if (uploading) return;
		if (!selectedFile) {
			errorMessage = 'File bukti wajib dipilih.';
			return;
		}
		if (!form.keterangan_bukti.trim()) {
			errorMessage = 'Keterangan bukti wajib diisi.';
			return;
		}
		uploading = true;
		errorMessage = null;
		successMessage = null;
		try {
			const res = await sppdService.uploadBukti([sppdId], selectedFile, {
				keterangan_bukti: form.keterangan_bukti.trim(),
				tanggal_bukti: form.tanggal_bukti || undefined,
				nominal_bukti: form.nominal_bukti.trim() ? Number(form.nominal_bukti) : null,
				nomor_referensi: form.nomor_referensi.trim(),
				surat_tugas_id: suratTugasId,
				sppd_ids: [sppdId]
			});
			successMessage = 'Bukti riil berhasil diunggah.';
			if (res.warnings && res.warnings.length > 0) {
				successMessage += ` Peringatan: ${res.warnings.join(' ')}`;
			}
			form = { keterangan_bukti: '', tanggal_bukti: '', nominal_bukti: '', nomor_referensi: '' };
			selectedFile = null;
			if (fileInput) fileInput.value = '';
			await load();
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengunggah bukti.';
		} finally {
			uploading = false;
		}
	}

	async function handleDownload(item: BuktiPerjalanan, preview = false) {
		errorMessage = null;
		try {
			const { blob, filename } = await sppdService.downloadBukti(item.id, preview);
			if (preview) {
				const url = URL.createObjectURL(blob);
				window.open(url, '_blank', 'noopener');
				setTimeout(() => URL.revokeObjectURL(url), 10000);
			} else {
				triggerDownload(blob, filename || item.nama_asli || 'bukti_perjalanan');
			}
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengunduh bukti.';
		}
	}

	async function handleDelete(item: BuktiPerjalanan) {
		const ok = await confirmDialog.show(
			'Hapus Bukti Riil',
			`Hapus bukti "${item.keterangan_bukti}"?`
		);
		if (!ok) return;
		errorMessage = null;
		try {
			await sppdService.deleteBukti(item.id);
			successMessage = 'Bukti riil berhasil dihapus.';
			await load();
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal menghapus bukti.';
		}
	}

	function formatRupiah(n: number): string {
		return `Rp ${new Intl.NumberFormat('id-ID').format(n)}`;
	}

	function fmtTanggal(value: string): string {
		return value || '-';
	}

	function formatUkuran(bytes: number): string {
		if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
		return `${Math.max(1, Math.round(bytes / 1024))} KB`;
	}
</script>

<div class="space-y-4" data-testid="bukti-riil-panel">
	{#if errorMessage}
		<div class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
			{errorMessage}
		</div>
	{/if}
	{#if successMessage}
		<div class="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
			{successMessage}
		</div>
	{/if}

	{#if canMutate}
		<form
			onsubmit={handleUpload}
			class="space-y-3 rounded-xl border border-gray-100 bg-white p-5 shadow-sm"
		>
			<h3 class="text-sm font-semibold tracking-wider text-gray-400 uppercase">
				Unggah Bukti Riil
			</h3>
			<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
				<div class="sm:col-span-2">
					<label for="bukti_file" class="mb-1 block text-sm font-medium text-gray-700"
						>File Bukti (PDF/JPG/PNG, maks 10 MB)</label
					>
					<input
						id="bukti_file"
						bind:this={fileInput}
						type="file"
						accept=".pdf,.jpg,.jpeg,.png"
						onchange={pilihFile}
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div class="sm:col-span-2">
					<label for="bukti_keterangan" class="mb-1 block text-sm font-medium text-gray-700"
						>Keterangan Bukti</label
					>
					<textarea
						id="bukti_keterangan"
						bind:value={form.keterangan_bukti}
						rows="2"
						required
						maxlength="5000"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"></textarea>
				</div>
				<div>
					<label for="bukti_tanggal" class="mb-1 block text-sm font-medium text-gray-700"
						>Tanggal Bukti</label
					>
					<input
						id="bukti_tanggal"
						type="date"
						bind:value={form.tanggal_bukti}
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="bukti_nominal" class="mb-1 block text-sm font-medium text-gray-700"
						>Nominal Bukti</label
					>
					<input
						id="bukti_nominal"
						type="number"
						min="0"
						bind:value={form.nominal_bukti}
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div class="sm:col-span-2">
					<label for="bukti_referensi" class="mb-1 block text-sm font-medium text-gray-700"
						>Nomor Referensi</label
					>
					<input
						id="bukti_referensi"
						type="text"
						bind:value={form.nomor_referensi}
						maxlength="200"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
			</div>
			<div class="flex justify-end">
				<button
					type="submit"
					disabled={uploading}
					class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
				>
					{uploading ? 'Mengunggah...' : 'Unggah Bukti'}
				</button>
			</div>
		</form>
	{/if}

	<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
		<h3 class="mb-3 text-sm font-semibold tracking-wider text-gray-400 uppercase">Daftar Bukti</h3>
		{#if loading}
			<p class="text-sm text-gray-500">Memuat bukti...</p>
		{:else if items.length === 0}
			<p class="text-sm text-gray-400 italic">Belum ada bukti riil.</p>
		{:else}
			<div class="space-y-3">
				{#each items as item (item.id)}
					<div class="rounded-lg border border-gray-100 p-3 text-sm">
						<div class="flex flex-wrap items-start justify-between gap-2">
							<div>
								<p class="font-medium text-gray-800">{item.keterangan_bukti}</p>
								<p class="mt-1 text-xs text-gray-500">
									{fmtTanggal(item.tanggal_bukti)} • {item.nomor_referensi || '-'} • {formatUkuran(
										item.ukuran_bytes
									)}
								</p>
								{#if item.nominal_bukti !== null}
									<p class="mt-1 text-xs text-gray-600">
										Nominal: {formatRupiah(item.nominal_bukti)}
									</p>
								{/if}
								<p class="mt-1 text-xs text-gray-400">
									SPPD tertaut: {item.sppd_ids.join(', ') || '-'}
								</p>
								{#if item.warnings && item.warnings.length > 0}
									<p class="mt-1 text-xs text-amber-700">{item.warnings.join(' ')}</p>
								{/if}
							</div>
							<div class="flex flex-wrap gap-1.5">
								<button
									type="button"
									onclick={() => handleDownload(item, false)}
									class="rounded-md bg-gray-100 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200"
									>Unduh</button
								>
								{#if item.mime_type.startsWith('image/') || item.mime_type === 'application/pdf'}
									<button
										type="button"
										onclick={() => handleDownload(item, true)}
										class="rounded-md bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
										>Pratinjau</button
									>
								{/if}
								{#if canMutate}
									<button
										type="button"
										onclick={() => handleDelete(item)}
										class="rounded-md bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
										>Hapus</button
									>
								{/if}
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>

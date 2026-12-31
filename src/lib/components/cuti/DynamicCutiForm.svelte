<script lang="ts">
	import { untrack } from 'svelte';
	import { pengajuanCutiService } from '$lib/services/pengajuanCutiService';
	import { hariLiburService } from '$lib/services/hariLiburService';
	import { user } from '$lib/stores/authStore';
	import type {
		CutiFormSchema,
		DataTambahan,
		LampiranCuti,
		LampiranFileInput,
		PreviewDurasiResponse
	} from '$lib/types/cuti_form';

	interface Props {
		jenisCutiId: number;
		jenisCutiNama?: string;
		tanggalMulai?: string;
		tanggalSelesai?: string;
		dataTambahan?: DataTambahan;
		lampiranFiles?: LampiranFileInput[];
		existingLampiran?: LampiranCuti[];
		onSchemaLoaded?: (schema: CutiFormSchema | null) => void;
		onHolidaysSynced?: () => void;
	}

	let {
		jenisCutiId,
		jenisCutiNama = '',
		tanggalMulai = '',
		tanggalSelesai = '',
		dataTambahan = $bindable<DataTambahan>({}),
		lampiranFiles = $bindable<LampiranFileInput[]>([]),
		existingLampiran = [],
		onSchemaLoaded,
		onHolidaysSynced
	}: Props = $props();

	const MAX_FILE_SIZE = 5 * 1024 * 1024;
	const ALLOWED_EXT = ['pdf', 'jpg', 'jpeg', 'png'];

	let schema = $state.raw<CutiFormSchema | null>(null);
	let schemaLoading = $state(false);
	let schemaError = $state<string | null>(null);
	let schemaSeq = 0;

	let preview = $state.raw<PreviewDurasiResponse | null>(null);
	let previewLoading = $state(false);
	let previewError = $state<string | null>(null);
	let previewSeq = 0;
	let syncReload = $state(0);
	let syncLoading = $state(false);
	let syncError = $state<string | null>(null);

	let uploadError = $state<string | null>(null);
	let isOperator = $derived($user?.role === 'admin' || $user?.role === 'operator');

	$effect(() => {
		const id = jenisCutiId;
		const seq = ++schemaSeq;
		if (!id) {
			schema = null;
			schemaError = null;
			schemaLoading = false;
			untrack(() => onSchemaLoaded?.(null));
			return;
		}
		schemaLoading = true;
		schemaError = null;
		pengajuanCutiService
			.getFormSchema(id)
			.then((res) => {
				if (seq !== schemaSeq) return;
				schema = res;
				untrack(() => onSchemaLoaded?.(res));
				const allowedFields = new Set(res.fields.map((f) => f.key));
				const allowedAttachments = new Set(res.attachments.map((a) => a.kategori));
				untrack(() => {
					const current = dataTambahan ?? {};
					const next: DataTambahan = {};
					for (const [key, value] of Object.entries(current)) {
						if (allowedFields.has(key)) next[key] = value;
					}
					dataTambahan = next;
					lampiranFiles = lampiranFiles.filter((f) => allowedAttachments.has(f.kategori));
				});
			})
			.catch((err: unknown) => {
				if (seq !== schemaSeq) return;
				schema = null;
				schemaError = err instanceof Error ? err.message : 'Gagal memuat aturan form cuti.';
				untrack(() => onSchemaLoaded?.(null));
			})
			.finally(() => {
				if (seq === schemaSeq) schemaLoading = false;
			});
	});

	$effect(() => {
		const id = jenisCutiId;
		const mulai = tanggalMulai;
		const selesai = tanggalSelesai;
		void syncReload;
		const seq = ++previewSeq;
		if (!schema || !id || !mulai || !selesai) {
			preview = null;
			previewError = null;
			previewLoading = false;
			return;
		}
		previewLoading = true;
		previewError = null;
		const timer = setTimeout(() => {
			pengajuanCutiService
				.previewDurasi({
					jenis_cuti_id: id,
					tanggal_mulai: mulai,
					tanggal_selesai: selesai
				})
				.then((res) => {
					if (seq !== previewSeq) return;
					preview = res;
					previewError = res.valid ? null : res.error || 'Durasi tidak valid.';
				})
				.catch((err: unknown) => {
					if (seq !== previewSeq) return;
					preview = null;
					previewError = err instanceof Error ? err.message : 'Gagal menghitung durasi.';
				})
				.finally(() => {
					if (seq === previewSeq) previewLoading = false;
				});
		}, 250);
		return () => clearTimeout(timer);
	});

	async function handleSyncLibur() {
		if (syncLoading) return;
		syncLoading = true;
		syncError = null;
		try {
			const years = preview?.tahun_tanpa_libur?.length ? preview.tahun_tanpa_libur : undefined;
			const res = await hariLiburService.sync(years);
			if (res.status !== 'success') {
				syncError = res.pesan_error || 'Sinkronisasi hari libur gagal.';
				syncReload += 1;
				return;
			}
			syncReload += 1;
			onHolidaysSynced?.();
		} catch (err: unknown) {
			syncError = err instanceof Error ? err.message : 'Gagal sinkronisasi hari libur.';
		} finally {
			syncLoading = false;
		}
	}

	function existingFor(kategori: string): LampiranCuti[] {
		return existingLampiran.filter((l) => l.kategori === kategori);
	}

	function validateFile(file: File): string | null {
		const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
		if (!ALLOWED_EXT.includes(ext)) {
			return `${file.name}: format harus PDF, JPG, atau PNG`;
		}
		if (file.size > MAX_FILE_SIZE) {
			return `${file.name}: ukuran maksimal 5 MB`;
		}
		if (file.size === 0) {
			return `${file.name}: file kosong`;
		}
		return null;
	}

	function handleFiles(kategori: string, event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const chosen = Array.from(input.files ?? []);
		const errors: string[] = [];
		const valid: LampiranFileInput[] = [];
		for (const file of chosen) {
			const err = validateFile(file);
			if (err) errors.push(err);
			else valid.push({ kategori, file });
		}
		uploadError = errors.length > 0 ? errors.join('. ') : null;
		if (valid.length > 0) {
			lampiranFiles = [...lampiranFiles, ...valid];
		}
		input.value = '';
	}

	function removeFile(target: LampiranFileInput) {
		lampiranFiles = lampiranFiles.filter((item) => item !== target);
	}

	function formatUkuran(bytes: number): string {
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
		return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
	}

	const acceptAttr = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';
</script>

{#if jenisCutiId}
	{#if schemaLoading}
		<div class="rounded-lg border border-gray-100 bg-gray-50 p-3 text-sm text-gray-500">
			Memuat aturan form {jenisCutiNama || 'cuti'}...
		</div>
	{:else if schemaError}
		<div class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
			{schemaError}
		</div>
	{/if}

	{#if previewLoading || preview || previewError}
		<div
			class="rounded-lg border p-3 text-sm"
			class:border-blue-100={!previewError}
			class:bg-blue-50={!previewError}
			class:text-blue-700={!previewError}
			class:border-red-200={!!previewError}
			class:bg-red-50={!!previewError}
			class:text-red-700={!!previewError}
		>
			{#if previewLoading}
				Menghitung durasi cuti...
			{:else if previewError}
				{previewError}
			{:else if preview}
				Durasi cuti: <strong>{preview.label}</strong>
				{#if preview.satuan_durasi === 'hari_kerja'}
					<span class="block text-xs text-blue-600">
						Sudah memperhitungkan akhir pekan dan hari libur nasional.
					</span>
				{:else if preview.satuan_durasi === 'hari_kalender'}
					<span class="block text-xs text-blue-600">
						Dihitung sebagai hari kalender inklusif.
					</span>
				{:else if preview.satuan_durasi === 'bulan'}
					<span class="block text-xs text-blue-600">
						Dihitung sebagai bulan kalender inklusif, tanpa memotong hari libur.
					</span>
				{:else}
					<span class="block text-xs text-blue-600">
						Dihitung sebagai tahun kalender inklusif, tanpa memotong hari libur.
					</span>
				{/if}
			{/if}
		</div>
	{/if}

	{#if preview && preview.valid && preview.libur_belum_tersedia}
		<div
			role="alert"
			class="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
		>
			<p class="font-medium">
				Data hari libur
				{preview.tahun_tanpa_libur?.length
					? `tahun ${preview.tahun_tanpa_libur.join(', ')}`
					: 'tahun terkait'}
				belum tersedia.
			</p>
			<p class="mt-1 text-xs text-amber-700">
				Perhitungan hari kerja dapat berbeda sampai data hari libur dilengkapi.
				{#if isOperator}
					Silakan sinkronkan atau lengkapi di halaman Hari Libur.
				{:else}
					Silakan hubungi admin atau operator untuk melengkapi data hari libur.
				{/if}
			</p>
			{#if isOperator}
				<div class="mt-2 flex flex-wrap items-center gap-2">
					<button
						type="button"
						onclick={handleSyncLibur}
						disabled={syncLoading}
						class="rounded-md bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
					>
						{syncLoading ? 'Menyinkronkan...' : 'Sync Hari Libur'}
					</button>
					<a
						href="/master-hari-libur"
						class="text-xs font-medium text-amber-800 underline hover:text-amber-900"
					>
						Kelola Hari Libur
					</a>
				</div>
				{#if syncError}
					<p class="mt-1 text-xs text-red-600">{syncError}</p>
				{/if}
			{/if}
		</div>
	{/if}

	{#if schema && (schema.fields.length > 0 || schema.attachments.length > 0)}
		<div class="space-y-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<div>
				<h2 class="text-sm font-semibold tracking-wider text-gray-400 uppercase">
					Data Khusus {schema.nama}
				</h2>
				<p class="mt-1 text-xs text-gray-500">
					Field di bawah ini menyesuaikan jenis cuti yang dipilih.
				</p>
			</div>

			{#each schema.fields as field (field.key)}
				<div>
					<label for={`tambahan_${field.key}`} class="mb-1 block text-sm font-medium text-gray-700">
						{field.label}
						{#if field.required}<span class="text-red-500">*</span>{/if}
					</label>

					{#if field.type === 'select'}
						<select
							id={`tambahan_${field.key}`}
							bind:value={dataTambahan[field.key]}
							required={field.required}
							class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
						>
							<option value="">Pilih {field.label.toLowerCase()}</option>
							{#each field.options ?? [] as opt (opt.value)}
								<option value={opt.value}>{opt.label}</option>
							{/each}
						</select>
					{:else if field.type === 'textarea'}
						<textarea
							id={`tambahan_${field.key}`}
							bind:value={dataTambahan[field.key]}
							required={field.required}
							rows="3"
							placeholder={field.placeholder ?? ''}
							class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
						></textarea>
					{:else}
						<input
							id={`tambahan_${field.key}`}
							type={field.type === 'date' ? 'date' : 'text'}
							bind:value={dataTambahan[field.key]}
							required={field.required}
							placeholder={field.placeholder ?? ''}
							class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
						/>
					{/if}
					{#if field.help}
						<p class="mt-1 text-xs text-gray-500">{field.help}</p>
					{/if}
				</div>
			{/each}

			{#if uploadError}
				<div class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
					{uploadError}
				</div>
			{/if}

			{#each schema.attachments as att (att.kategori)}
				{@const existing = existingFor(att.kategori)}
				{@const selected = lampiranFiles.filter((f) => f.kategori === att.kategori)}
				<div>
					<label
						for={`lampiran_${att.kategori}`}
						class="mb-1 block text-sm font-medium text-gray-700"
					>
						{att.label}
						{#if att.required}
							<span class="text-red-500">*</span>
						{:else}
							<span class="text-xs font-normal text-gray-400">(opsional)</span>
						{/if}
					</label>
					<p class="mb-2 text-xs text-gray-500">
						PDF, JPG, atau PNG. Maksimal {att.max_size_mb} MB.
					</p>

					{#if existing.length > 0}
						<ul class="mb-2 space-y-1">
							{#each existing as item (item.id)}
								<li class="rounded-md bg-green-50 px-3 py-1.5 text-xs text-green-700">
									Tersimpan: {item.nama_asli} ({formatUkuran(item.ukuran)})
								</li>
							{/each}
						</ul>
					{/if}

					<input
						id={`lampiran_${att.kategori}`}
						type="file"
						accept={acceptAttr}
						multiple
						onchange={(e) => handleFiles(att.kategori, e)}
						class="block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
					/>

					{#if selected.length > 0}
						<ul class="mt-2 space-y-1">
							{#each selected as item (item)}
								<li
									class="flex items-center justify-between rounded-md border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs text-blue-800"
								>
									<span>{item.file.name} ({formatUkuran(item.file.size)})</span>
									<button
										type="button"
										onclick={() => removeFile(item)}
										class="font-medium text-red-600 hover:text-red-800"
									>
										Hapus
									</button>
								</li>
							{/each}
						</ul>
					{/if}
				</div>
			{/each}
		</div>
	{/if}
{/if}

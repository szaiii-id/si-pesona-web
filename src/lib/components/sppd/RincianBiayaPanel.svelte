<script lang="ts">
	import Modal from '$lib/components/ui/Modal.svelte';
	import { triggerDownload } from '$lib/api/client';
	import { sppdService } from '$lib/services/sppdService';
	import type {
		RincianBiayaItem,
		RincianBiayaPayload,
		RincianBiayaResponse
	} from '$lib/types/perjalananDinas';

	interface Props {
		sppdId: number;
		canMutate?: boolean;
	}

	let { sppdId, canMutate = false }: Props = $props();

	type FormItem = RincianBiayaItem & { qtyInput: string; tarifInput: string };

	let rincian = $state<RincianBiayaResponse | null>(null);
	let loading = $state(false);
	let saving = $state(false);
	let errorMessage = $state<string | null>(null);
	let successMessage = $state<string | null>(null);
	let downloading = $state<string | null>(null);
	let revisiOpen = $state(false);
	let catatanRevisi = $state('');
	let revisiError = $state('');

	let form = $state({
		tanggal_lampiran: '',
		uang_dibayar_semula: '0',
		kota_tanda_terima: '',
		tanggal_tanda_terima: '',
		bendahara_pegawai_id: null as number | null,
		bendahara_nama: '',
		bendahara_nip: '',
		penerima_pegawai_id: null as number | null,
		penerima_nama: '',
		penerima_label_identitas: 'NIP',
		penerima_nomor_identitas: '',
		penerima_pangkat_golongan: '',
		pa_label: '',
		pa_nama: '',
		pa_pangkat_golongan: '',
		pa_nip: ''
	});
	let items = $state<FormItem[]>([]);
	let initialized = $state(false);

	function isiForm(data: RincianBiayaResponse) {
		form = {
			tanggal_lampiran: data.tanggal_lampiran || new Date().toISOString().slice(0, 10),
			uang_dibayar_semula: String(data.uang_dibayar_semula ?? 0),
			kota_tanda_terima: data.kota_tanda_terima ?? '',
			tanggal_tanda_terima: data.tanggal_tanda_terima ?? '',
			bendahara_pegawai_id: data.bendahara_pegawai_id,
			bendahara_nama: data.bendahara_nama ?? '',
			bendahara_nip: data.bendahara_nip ?? '',
			penerima_pegawai_id: data.penerima_pegawai_id,
			penerima_nama: data.penerima_nama ?? '',
			penerima_label_identitas: data.penerima_label_identitas || 'NIP',
			penerima_nomor_identitas: data.penerima_nomor_identitas ?? '',
			penerima_pangkat_golongan: data.penerima_pangkat_golongan ?? '',
			pa_label: data.pa_label ?? '',
			pa_nama: data.pa_nama ?? '',
			pa_pangkat_golongan: data.pa_pangkat_golongan ?? '',
			pa_nip: data.pa_nip ?? ''
		};
		items = (data.items ?? []).map((it) => ({
			...it,
			is_pengeluaran_riil: Boolean(it.is_pengeluaran_riil),
			qtyInput: String(it.qty ?? 1),
			tarifInput: String(it.tarif_satuan ?? 0)
		}));
	}

	async function load() {
		loading = true;
		errorMessage = null;
		try {
			const data = await sppdService.getRincianBiaya(sppdId);
			rincian = data;
			isiForm(data);
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal memuat rincian biaya.';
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

	function tambahItem() {
		items = [
			...items,
			{
				uraian_biaya: '',
				qty: 1,
				qtyInput: '1',
				satuan: '',
				tarif_satuan: 0,
				tarifInput: '0',
				nilai_bukti_riil: null,
				keterangan: '',
				is_pengeluaran_riil: false
			}
		];
	}

	function hapusItem(index: number) {
		items = items.filter((_, i) => i !== index);
	}

	function formatRupiah(n: number): string {
		return `Rp ${new Intl.NumberFormat('id-ID').format(Number.isFinite(n) ? n : 0)}`;
	}

	function buildPayload(): RincianBiayaPayload {
		return {
			tanggal_lampiran: form.tanggal_lampiran,
			uang_dibayar_semula: Number(form.uang_dibayar_semula) || 0,
			kota_tanda_terima: form.kota_tanda_terima.trim(),
			tanggal_tanda_terima: form.tanggal_tanda_terima,
			bendahara_pegawai_id: form.bendahara_pegawai_id,
			bendahara_nama: form.bendahara_nama.trim(),
			bendahara_nip: form.bendahara_nip.trim(),
			penerima_pegawai_id: form.penerima_pegawai_id,
			penerima_nama: form.penerima_nama.trim(),
			penerima_label_identitas: form.penerima_label_identitas.trim(),
			penerima_nomor_identitas: form.penerima_nomor_identitas.trim(),
			penerima_pangkat_golongan: form.penerima_pangkat_golongan.trim() || null,
			pa_label: form.pa_label.trim(),
			pa_nama: form.pa_nama.trim(),
			pa_pangkat_golongan: form.pa_pangkat_golongan.trim() || null,
			pa_nip: form.pa_nip.trim(),
			items: items.map((it) => ({
				uraian_biaya: it.uraian_biaya.trim(),
				qty: Number(it.qtyInput),
				satuan: it.satuan.trim(),
				tarif_satuan: Number(it.tarifInput) || 0,
				nilai_bukti_riil: it.nilai_bukti_riil,
				keterangan: it.keterangan.trim(),
				is_pengeluaran_riil: Boolean(it.is_pengeluaran_riil)
			}))
		};
	}

	async function handleSave(event: Event) {
		event.preventDefault();
		if (saving) return;
		saving = true;
		errorMessage = null;
		successMessage = null;
		try {
			const data = await sppdService.saveRincianBiaya(sppdId, buildPayload());
			rincian = data;
			isiForm(data);
			successMessage = 'Rincian biaya berhasil disimpan.';
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal menyimpan rincian biaya.';
		} finally {
			saving = false;
		}
	}

	async function handleAction(action: 'ajukan' | 'setujui') {
		if (saving) return;
		saving = true;
		errorMessage = null;
		successMessage = null;
		try {
			const data =
				action === 'ajukan'
					? await sppdService.ajukanRincianBiaya(sppdId)
					: await sppdService.setujuiRincianBiaya(sppdId);
			rincian = data;
			isiForm(data);
			successMessage =
				action === 'ajukan'
					? 'Rincian biaya berhasil diajukan.'
					: 'Rincian biaya berhasil disetujui.';
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Aksi rincian biaya gagal.';
		} finally {
			saving = false;
		}
	}

	async function submitRevisi(event: Event) {
		event.preventDefault();
		if (saving) return;
		if (!catatanRevisi.trim()) {
			revisiError = 'Catatan revisi wajib diisi.';
			return;
		}
		saving = true;
		revisiError = '';
		try {
			const data = await sppdService.revisiRincianBiaya(sppdId, catatanRevisi.trim());
			rincian = data;
			isiForm(data);
			revisiOpen = false;
			successMessage = 'Rincian biaya dikembalikan untuk revisi.';
		} catch (err: unknown) {
			revisiError = err instanceof Error ? err.message : 'Gagal merevisi rincian biaya.';
		} finally {
			saving = false;
		}
	}

	async function handleDokumen(format: 'docx' | 'pdf') {
		downloading = format;
		errorMessage = null;
		try {
			const { blob, filename } = await sppdService.dokumenRincianBiaya(sppdId, format);
			triggerDownload(blob, filename || `rincian_biaya.${format}`);
			successMessage = `Dokumen rincian biaya ${format.toUpperCase()} berhasil diunduh.`;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengunduh rincian biaya.';
		} finally {
			downloading = null;
		}
	}

	async function handleDokumenDPR(format: 'docx' | 'pdf') {
		downloading = `dpr-${format}`;
		errorMessage = null;
		try {
			const { blob, filename } = await sppdService.dokumenDPR(sppdId, format);
			triggerDownload(blob, filename || `dpr.${format}`);
			successMessage = `Dokumen DPR ${format.toUpperCase()} berhasil diunduh.`;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengunduh DPR.';
		} finally {
			downloading = null;
		}
	}

	const readOnly = $derived(!canMutate || (rincian?.status ?? 'draft') !== 'draft');
	const jumlahItemRiil = $derived(
		(rincian?.items ?? []).filter((it) => Boolean(it.is_pengeluaran_riil)).length
	);
	const hasItemRiil = $derived(jumlahItemRiil > 0);
</script>

<div class="space-y-4" data-testid="rincian-biaya-panel">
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
	{#if loading}
		<p class="text-sm text-gray-500">Memuat rincian biaya...</p>
	{:else}
		<div
			class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm"
		>
			<div>
				<p class="text-sm font-semibold text-gray-800">
					Status:
					<span class="ml-1 rounded-full bg-blue-50 px-2 py-1 text-xs text-blue-700">
						{rincian?.status ?? 'draft'}
					</span>
				</p>
				<p class="mt-1 text-sm text-gray-600">
					Total: <strong>{formatRupiah(rincian?.total_biaya ?? 0)}</strong>
				</p>
				{#if rincian?.catatan_revisi}
					<p class="mt-1 text-xs text-amber-700">Catatan revisi: {rincian.catatan_revisi}</p>
				{/if}
				{#if rincian?.kwitansi_id}
					<p class="mt-1 text-xs text-emerald-700">
						Tertaut Kwitansi #{rincian.kwitansi_id}
					</p>
				{/if}
			</div>
			<div class="flex flex-wrap gap-2">
				<button
					type="button"
					onclick={() => handleDokumen('docx')}
					disabled={downloading !== null}
					class="rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
				>
					{downloading === 'docx' ? 'Menyiapkan...' : 'Cetak Word (.docx)'}
				</button>
				<button
					type="button"
					onclick={() => handleDokumen('pdf')}
					disabled={downloading !== null}
					class="rounded-lg bg-rose-600 px-3 py-2 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50"
				>
					{downloading === 'pdf' ? 'Menyiapkan...' : 'Cetak PDF (.pdf)'}
				</button>
				<button
					type="button"
					onclick={() => handleDokumenDPR('docx')}
					disabled={downloading !== null || !hasItemRiil}
					title={!hasItemRiil ? 'Belum ada item pengeluaran riil' : undefined}
					class="rounded-lg bg-amber-600 px-3 py-2 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
				>
					{downloading === 'dpr-docx' ? 'Menyiapkan...' : 'Cetak DPR Word (.docx)'}
				</button>
				<button
					type="button"
					onclick={() => handleDokumenDPR('pdf')}
					disabled={downloading !== null || !hasItemRiil}
					title={!hasItemRiil ? 'Belum ada item pengeluaran riil' : undefined}
					class="rounded-lg bg-amber-600 px-3 py-2 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
				>
					{downloading === 'dpr-pdf' ? 'Menyiapkan...' : 'Cetak DPR PDF (.pdf)'}
				</button>
				{#if !hasItemRiil}
					<p class="w-full text-xs text-gray-400">
						Tandai minimal 1 item pengeluaran riil untuk mencetak DPR.
					</p>
				{/if}
			</div>
		</div>

		<form onsubmit={handleSave} class="space-y-4">
			<div
				class="grid grid-cols-1 gap-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm sm:grid-cols-2"
			>
				<div>
					<label for="rincian_tanggal_lampiran" class="mb-1 block text-sm font-medium text-gray-700"
						>Tanggal Lampiran</label
					>
					<input
						id="rincian_tanggal_lampiran"
						type="date"
						bind:value={form.tanggal_lampiran}
						disabled={readOnly}
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="rincian_uang_semula" class="mb-1 block text-sm font-medium text-gray-700"
						>Uang Dibayar Semula</label
					>
					<input
						id="rincian_uang_semula"
						type="number"
						min="0"
						bind:value={form.uang_dibayar_semula}
						disabled={readOnly}
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="rincian_kota_tt" class="mb-1 block text-sm font-medium text-gray-700"
						>Kota Tanda Terima</label
					>
					<input
						id="rincian_kota_tt"
						type="text"
						bind:value={form.kota_tanda_terima}
						disabled={readOnly}
						maxlength="200"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="rincian_tanggal_tt" class="mb-1 block text-sm font-medium text-gray-700"
						>Tanggal Tanda Terima</label
					>
					<input
						id="rincian_tanggal_tt"
						type="date"
						bind:value={form.tanggal_tanda_terima}
						disabled={readOnly}
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
			</div>

			<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
				<div class="mb-3 flex items-center justify-between">
					<h3 class="text-sm font-semibold tracking-wider text-gray-400 uppercase">
						Item Rincian Biaya
					</h3>
					{#if !readOnly}
						<button
							type="button"
							onclick={tambahItem}
							class="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
						>
							+ Tambah Item
						</button>
					{/if}
				</div>
				{#if items.length === 0}
					<p class="text-sm text-gray-400 italic">Belum ada item.</p>
				{:else}
					<div class="space-y-3">
						{#each items as _, index (index)}
							<div
								class="grid grid-cols-1 gap-2 rounded-lg border border-gray-100 p-3 sm:grid-cols-12"
							>
								<input
									type="text"
									aria-label={`Uraian biaya ${index + 1}`}
									placeholder="Uraian biaya"
									bind:value={items[index].uraian_biaya}
									disabled={readOnly}
									maxlength="5000"
									class="rounded-lg border border-gray-200 px-3 py-2 text-sm sm:col-span-5"
								/>
								<input
									type="number"
									aria-label={`Qty ${index + 1}`}
									step="0.01"
									min="0.01"
									bind:value={items[index].qtyInput}
									disabled={readOnly}
									class="rounded-lg border border-gray-200 px-3 py-2 text-sm sm:col-span-2"
								/>
								<input
									type="text"
									aria-label={`Satuan ${index + 1}`}
									placeholder="Satuan"
									bind:value={items[index].satuan}
									disabled={readOnly}
									maxlength="100"
									class="rounded-lg border border-gray-200 px-3 py-2 text-sm sm:col-span-2"
								/>
								<input
									type="number"
									aria-label={`Tarif satuan ${index + 1}`}
									min="0"
									bind:value={items[index].tarifInput}
									disabled={readOnly}
									class="rounded-lg border border-gray-200 px-3 py-2 text-sm sm:col-span-2"
								/>
								{#if !readOnly}
									<button
										type="button"
										onclick={() => hapusItem(index)}
										class="rounded-lg bg-red-50 px-2 py-2 text-xs font-medium text-red-700 sm:col-span-1"
										>Hapus</button
									>
								{/if}
								<input
									type="text"
									aria-label={`Keterangan item ${index + 1}`}
									placeholder="Keterangan"
									bind:value={items[index].keterangan}
									disabled={readOnly}
									maxlength="2000"
									class="rounded-lg border border-gray-200 px-3 py-2 text-sm sm:col-span-12"
								/>
								<div class="rounded-lg border border-gray-100 bg-gray-50 p-2 sm:col-span-12">
									<label class="flex items-start gap-2 text-xs text-gray-700">
										<input
											type="checkbox"
											aria-label={`Pengeluaran riil item ${index + 1}`}
											bind:checked={items[index].is_pengeluaran_riil}
											disabled={readOnly}
											class="mt-0.5 rounded border-gray-300"
										/>
										<span class="flex flex-wrap items-center gap-2">
											<span class="font-medium">Pengeluaran riil (tanpa nota / masuk DPR)</span>
											{#if items[index].is_pengeluaran_riil}
												<span
													data-testid="badge-dpr"
													class="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800"
												>
													DPR
												</span>
											{/if}
											<span class="block w-full text-[11px] text-gray-500">
												Centang hanya untuk biaya tanpa nota/struk (mis. taksi konvensional atau
												angkutan lokal). Jangan dicentang untuk uang harian lumpsum atau biaya
												ber-invoice.
											</span>
										</span>
									</label>
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</div>

			<div
				class="grid grid-cols-1 gap-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm sm:grid-cols-2"
			>
				<div>
					<label for="rincian_bendahara_nama" class="mb-1 block text-sm font-medium text-gray-700"
						>Bendahara Nama</label
					>
					<input
						id="rincian_bendahara_nama"
						type="text"
						bind:value={form.bendahara_nama}
						disabled={readOnly}
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="rincian_bendahara_nip" class="mb-1 block text-sm font-medium text-gray-700"
						>Bendahara NIP</label
					>
					<input
						id="rincian_bendahara_nip"
						type="text"
						bind:value={form.bendahara_nip}
						disabled={readOnly}
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="rincian_penerima_nama" class="mb-1 block text-sm font-medium text-gray-700"
						>Penerima Nama</label
					>
					<input
						id="rincian_penerima_nama"
						type="text"
						bind:value={form.penerima_nama}
						disabled={readOnly}
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="rincian_penerima_label" class="mb-1 block text-sm font-medium text-gray-700"
						>Label Identitas Penerima</label
					>
					<input
						id="rincian_penerima_label"
						type="text"
						bind:value={form.penerima_label_identitas}
						disabled={readOnly}
						maxlength="100"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="rincian_penerima_nomor" class="mb-1 block text-sm font-medium text-gray-700"
						>Nomor Identitas Penerima</label
					>
					<input
						id="rincian_penerima_nomor"
						type="text"
						bind:value={form.penerima_nomor_identitas}
						disabled={readOnly}
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="rincian_penerima_pangkat" class="mb-1 block text-sm font-medium text-gray-700"
						>Pangkat/Golongan Penerima</label
					>
					<input
						id="rincian_penerima_pangkat"
						type="text"
						bind:value={form.penerima_pangkat_golongan}
						disabled={readOnly}
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="rincian_pa_label" class="mb-1 block text-sm font-medium text-gray-700"
						>Label PA</label
					>
					<input
						id="rincian_pa_label"
						type="text"
						bind:value={form.pa_label}
						disabled={readOnly}
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="rincian_pa_nama" class="mb-1 block text-sm font-medium text-gray-700"
						>Nama PA</label
					>
					<input
						id="rincian_pa_nama"
						type="text"
						bind:value={form.pa_nama}
						disabled={readOnly}
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="rincian_pa_pangkat" class="mb-1 block text-sm font-medium text-gray-700"
						>Pangkat PA</label
					>
					<input
						id="rincian_pa_pangkat"
						type="text"
						bind:value={form.pa_pangkat_golongan}
						disabled={readOnly}
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="rincian_pa_nip" class="mb-1 block text-sm font-medium text-gray-700"
						>NIP PA</label
					>
					<input
						id="rincian_pa_nip"
						type="text"
						bind:value={form.pa_nip}
						disabled={readOnly}
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
			</div>

			{#if canMutate}
				<div class="flex flex-wrap justify-end gap-2">
					{#if rincian?.status === 'draft'}
						<button
							type="submit"
							disabled={saving}
							class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
						>
							{saving ? 'Menyimpan...' : 'Simpan Rincian Biaya'}
						</button>
						<button
							type="button"
							onclick={() => handleAction('ajukan')}
							disabled={saving}
							class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
						>
							Ajukan
						</button>
					{/if}
					{#if rincian?.status === 'diajukan'}
						<button
							type="button"
							onclick={() => handleAction('setujui')}
							disabled={saving}
							class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
						>
							Setujui
						</button>
					{/if}
					{#if rincian?.status === 'diajukan' || rincian?.status === 'disetujui'}
						<button
							type="button"
							onclick={() => {
								revisiOpen = true;
								catatanRevisi = '';
								revisiError = '';
							}}
							class="rounded-lg bg-amber-50 px-4 py-2 text-sm font-medium text-amber-700 hover:bg-amber-100"
						>
							Revisi
						</button>
					{/if}
				</div>
			{/if}
		</form>
	{/if}
</div>

<Modal
	isOpen={revisiOpen}
	title="Revisi Rincian Biaya"
	onClose={() => (revisiOpen = false)}
	maxWidth="max-w-lg"
>
	<form onsubmit={submitRevisi} class="space-y-4">
		{#if revisiError}<div
				class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
			>
				{revisiError}
			</div>{/if}
		<div>
			<label for="rincian_catatan_revisi" class="mb-1 block text-sm font-medium text-gray-700"
				>Catatan Revisi</label
			>
			<textarea
				id="rincian_catatan_revisi"
				bind:value={catatanRevisi}
				rows="3"
				required
				maxlength="5000"
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"></textarea>
		</div>
		<div class="flex justify-end gap-3">
			<button
				type="button"
				onclick={() => (revisiOpen = false)}
				class="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700">Tutup</button
			>
			<button
				type="submit"
				disabled={saving}
				class="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
				>Simpan Revisi</button
			>
		</div>
	</form>
</Modal>

<script lang="ts">
	import type { PageData } from './$types';
	import { user } from '$lib/stores/authStore';
	import Modal from '$lib/components/ui/Modal.svelte';
	import { triggerDownload } from '$lib/api/client';
	import { kwitansiService } from '$lib/services/kwitansiService';
	import { formatNIPIndo } from '$lib/utils/suratTugas';

	let { data }: { data: PageData } = $props();

	let kwitansi = $state(data.kwitansi);
	let errorMessage = $state<string | null>(null);
	let successMessage = $state<string | null>(null);
	let actionLoading = $state<string | null>(null);
	let downloading = $state<'docx' | 'pdf' | null>(null);
	let lunasOpen = $state(false);
	let lunasForm = $state({ no_bku: '', tanggal_bku: '', tanggal_lunas: '' });
	let lunasError = $state('');
	let batalOpen = $state(false);
	let batalReason = $state('');
	let batalError = $state('');

	const isOperator = $derived($user?.role === 'admin' || $user?.role === 'operator');

	async function doAction(action: 'verifikasi' | 'setujui' | 'batal' | 'lunas', event?: Event) {
		if (event) event.preventDefault();
		if (actionLoading) return;
		actionLoading = action;
		errorMessage = null;
		try {
			if (action === 'verifikasi') {
				kwitansi = await kwitansiService.verifikasiPPK(kwitansi.id);
				successMessage = 'Kwitansi diverifikasi PPK.';
			} else if (action === 'setujui') {
				kwitansi = await kwitansiService.setujuiPA(kwitansi.id);
				successMessage = 'Kwitansi disetujui PA.';
			} else if (action === 'lunas') {
				if (!lunasForm.no_bku.trim() || !lunasForm.tanggal_bku) {
					lunasError = 'No. BKU dan tanggal BKU wajib diisi.';
					return;
				}
				kwitansi = await kwitansiService.lunaskan(
					kwitansi.id,
					lunasForm.no_bku.trim(),
					lunasForm.tanggal_bku,
					lunasForm.tanggal_lunas
				);
				lunasOpen = false;
				successMessage = 'Kwitansi dilunaskan.';
			} else {
				if (!batalReason.trim()) {
					batalError = 'Alasan batal wajib diisi.';
					return;
				}
				kwitansi = await kwitansiService.batal(kwitansi.id, batalReason.trim());
				batalOpen = false;
				successMessage = 'Kwitansi dibatalkan.';
			}
		} catch (err: unknown) {
			const msg = err instanceof Error ? err.message : 'Aksi kwitansi gagal.';
			if (action === 'lunas') lunasError = msg;
			else if (action === 'batal') batalError = msg;
			else errorMessage = msg;
		} finally {
			actionLoading = null;
		}
	}

	async function handleDokumen(format: 'docx' | 'pdf') {
		downloading = format;
		errorMessage = null;
		try {
			const { blob, filename } = await kwitansiService.dokumen(kwitansi.id, format);
			triggerDownload(blob, filename || `kwitansi_${kwitansi.id}.${format}`);
			successMessage = `Dokumen kwitansi ${format.toUpperCase()} berhasil diunduh.`;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengunduh kwitansi.';
		} finally {
			downloading = null;
		}
	}

	function formatRupiah(n: number): string {
		return `Rp ${new Intl.NumberFormat('id-ID').format(n)}`;
	}
</script>

<svelte:head>
	<title>Detail Kwitansi — SI-PESONA</title>
</svelte:head>

<div class="mx-auto max-w-5xl p-4 md:p-6" data-testid="kwitansi-detail">
	<div class="mb-6 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
		<div>
			<a href="/kwitansi" class="text-sm text-gray-500 hover:text-gray-700"
				>← Kembali ke Daftar Kwitansi</a
			>
			<h1 class="mt-2 text-2xl font-bold text-gray-800">Detail Kwitansi</h1>
			<p class="mt-1 text-sm text-gray-500">ID #{kwitansi.id} • Status {kwitansi.status}</p>
		</div>
		<div class="flex flex-wrap gap-2">
			<button
				type="button"
				onclick={() => handleDokumen('docx')}
				disabled={downloading !== null}
				class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
				>{downloading === 'docx' ? 'Menyiapkan...' : 'Cetak Word (.docx)'}</button
			>
			<button
				type="button"
				onclick={() => handleDokumen('pdf')}
				disabled={downloading !== null}
				class="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
				>{downloading === 'pdf' ? 'Menyiapkan...' : 'Cetak PDF (.pdf)'}</button
			>
			{#if isOperator && kwitansi.status !== 'batal' && kwitansi.status !== 'lunas'}
				<a
					href={`/kwitansi/${kwitansi.id}/edit`}
					class="rounded-lg bg-amber-50 px-4 py-2 text-sm font-medium text-amber-700">Edit</a
				>
			{/if}
		</div>
	</div>

	{#if errorMessage}<div
			class="mb-4 rounded-lg border-l-4 border-red-500 bg-red-50 p-4 text-sm text-red-700"
			role="alert"
		>
			{errorMessage}
		</div>{/if}
	{#if successMessage}<div
			class="mb-4 rounded-lg border-l-4 border-emerald-500 bg-emerald-50 p-4 text-sm text-emerald-700"
		>
			{successMessage}
		</div>{/if}

	{#if isOperator}
		<div class="mb-4 flex flex-wrap gap-2 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
			{#if kwitansi.status === 'draft'}
				<button
					type="button"
					onclick={() => doAction('verifikasi')}
					disabled={actionLoading !== null}
					class="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
					>Verifikasi PPK</button
				>
			{/if}
			{#if kwitansi.status === 'verifikasi_ppk'}
				<button
					type="button"
					onclick={() => doAction('setujui')}
					disabled={actionLoading !== null}
					class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
					>Setujui PA</button
				>
			{/if}
			{#if kwitansi.status === 'disetujui_pa'}
				<button
					type="button"
					onclick={() => {
						lunasForm = {
							no_bku: kwitansi.no_bku || '',
							tanggal_bku: kwitansi.tanggal_bku || '',
							tanggal_lunas: kwitansi.tanggal_lunas || ''
						};
						lunasError = '';
						lunasOpen = true;
					}}
					disabled={actionLoading !== null}
					class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
					>Lunaskan</button
				>
			{/if}
			{#if kwitansi.status !== 'batal'}
				<button
					type="button"
					onclick={() => {
						batalReason = '';
						batalError = '';
						batalOpen = true;
					}}
					disabled={actionLoading !== null}
					class="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
					>Batalkan</button
				>
			{/if}
		</div>
	{/if}

	<div class="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
		<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
				Data Kwitansi
			</h2>
			<dl class="space-y-2 text-sm">
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">Tahun Anggaran</dt>
					<dd class="font-medium text-gray-800">{kwitansi.tahun_anggaran}</dd>
				</div>
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">Kode Rekening</dt>
					<dd class="font-medium text-gray-800">{kwitansi.kode_rekening || '-'}</dd>
				</div>
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">Kode Sub Kegiatan</dt>
					<dd class="font-medium text-gray-800">{kwitansi.kode_sub_kegiatan || '-'}</dd>
				</div>
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">Nama Sub Kegiatan</dt>
					<dd class="text-right font-medium text-gray-800">{kwitansi.nama_sub_kegiatan || '-'}</dd>
				</div>
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">No. BKU</dt>
					<dd class="font-medium text-gray-800">{kwitansi.no_bku || '-'}</dd>
				</div>
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">Tanggal BKU</dt>
					<dd class="font-medium text-gray-800">{kwitansi.tanggal_bku || '-'}</dd>
				</div>
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">Kota / Tanggal Kwitansi</dt>
					<dd class="text-right font-medium text-gray-800">
						{kwitansi.kota_kwitansi || '-'}, {kwitansi.tanggal_kwitansi || '-'}
					</dd>
				</div>
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">Tanggal Lunas</dt>
					<dd class="font-medium text-gray-800">{kwitansi.tanggal_lunas || '-'}</dd>
				</div>
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">Rincian Biaya Tertaut</dt>
					<dd class="font-medium text-gray-800">{kwitansi.rincian_biaya_ids.join(', ') || '-'}</dd>
				</div>
			</dl>
		</div>
		<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
				Keuangan &amp; Pihak
			</h2>
			<dl class="space-y-2 text-sm">
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">Sudah Terima Dari</dt>
					<dd class="text-right text-gray-800">{kwitansi.sudah_terima_dari || '-'}</dd>
				</div>
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">Keperluan</dt>
					<dd class="text-right text-gray-800">{kwitansi.keperluan || '-'}</dd>
				</div>
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">Jumlah Uang</dt>
					<dd class="font-medium text-gray-800">{formatRupiah(kwitansi.jumlah_uang)}</dd>
				</div>
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">PPN</dt>
					<dd class="text-gray-800">{formatRupiah(kwitansi.ppn)}</dd>
				</div>
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">Sisa</dt>
					<dd class="text-gray-800">{formatRupiah(kwitansi.sisa)}</dd>
				</div>
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">PPh</dt>
					<dd class="text-gray-800">{formatRupiah(kwitansi.pph)}</dd>
				</div>
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">Jumlah Dibayarkan</dt>
					<dd class="font-semibold text-gray-800">{formatRupiah(kwitansi.jumlah_dibayarkan)}</dd>
				</div>
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">Bendahara</dt>
					<dd class="text-right text-gray-800">
						{kwitansi.bendahara_nama || '-'}
						<span class="font-mono text-xs">{kwitansi.bendahara_nip}</span>
					</dd>
				</div>
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">Penerima</dt>
					<dd class="text-right text-gray-800">
						{kwitansi.penerima_nama || '-'}
						<span class="text-xs"
							>{kwitansi.penerima_label_identitas}
							{formatNIPIndo(kwitansi.penerima_nomor_identitas)}</span
						>
					</dd>
				</div>
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">PA</dt>
					<dd class="text-right text-gray-800">
						{kwitansi.pa_label || 'Pengguna Anggaran'} — {kwitansi.pa_nama || '-'}
					</dd>
				</div>
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">PPTK</dt>
					<dd class="text-right text-gray-800">
						{kwitansi.pptk_nama || '-'} <span class="font-mono text-xs">{kwitansi.pptk_nip}</span>
					</dd>
				</div>
			</dl>
		</div>
	</div>

	{#if kwitansi.alasan_batal}
		<div class="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
			[BATAL] Alasan: {kwitansi.alasan_batal}
		</div>
	{/if}
</div>

<Modal
	isOpen={lunasOpen}
	title="Lunaskan Kwitansi"
	onClose={() => (lunasOpen = false)}
	maxWidth="max-w-lg"
>
	<form onsubmit={(e) => doAction('lunas', e)} class="space-y-4">
		{#if lunasError}<div
				class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
			>
				{lunasError}
			</div>{/if}
		<div>
			<label for="kwitansi_lunas_no_bku" class="mb-1 block text-sm font-medium text-gray-700"
				>No. BKU <span class="text-red-500">*</span></label
			>
			<input
				id="kwitansi_lunas_no_bku"
				type="text"
				bind:value={lunasForm.no_bku}
				required
				maxlength="200"
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
			/>
		</div>
		<div>
			<label for="kwitansi_lunas_tanggal_bku" class="mb-1 block text-sm font-medium text-gray-700"
				>Tanggal BKU <span class="text-red-500">*</span></label
			>
			<input
				id="kwitansi_lunas_tanggal_bku"
				type="date"
				bind:value={lunasForm.tanggal_bku}
				required
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
			/>
		</div>
		<div>
			<label for="kwitansi_lunas_tanggal" class="mb-1 block text-sm font-medium text-gray-700"
				>Tanggal Lunas</label
			>
			<input
				id="kwitansi_lunas_tanggal"
				type="date"
				bind:value={lunasForm.tanggal_lunas}
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
			/>
		</div>
		<div class="flex justify-end gap-3">
			<button
				type="button"
				onclick={() => (lunasOpen = false)}
				class="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700">Tutup</button
			>
			<button
				type="submit"
				disabled={actionLoading !== null}
				class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
				>Lunaskan</button
			>
		</div>
	</form>
</Modal>

<Modal
	isOpen={batalOpen}
	title="Batalkan Kwitansi"
	onClose={() => (batalOpen = false)}
	maxWidth="max-w-lg"
>
	<form onsubmit={(e) => doAction('batal', e)} class="space-y-4">
		{#if batalError}<div
				class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
			>
				{batalError}
			</div>{/if}
		<div>
			<label for="kwitansi_batal_alasan" class="mb-1 block text-sm font-medium text-gray-700"
				>Alasan Batal <span class="text-red-500">*</span></label
			>
			<textarea
				id="kwitansi_batal_alasan"
				bind:value={batalReason}
				rows="3"
				required
				maxlength="2000"
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"></textarea>
		</div>
		<div class="flex justify-end gap-3">
			<button
				type="button"
				onclick={() => (batalOpen = false)}
				class="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700">Tutup</button
			>
			<button
				type="submit"
				disabled={actionLoading !== null}
				class="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
				>Batalkan Kwitansi</button
			>
		</div>
	</form>
</Modal>

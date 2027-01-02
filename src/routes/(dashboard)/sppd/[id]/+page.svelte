<script lang="ts">
	import { goto } from '$app/navigation';
	import type { PageData } from './$types';
	import { user } from '$lib/stores/authStore';
	import { confirmDialog } from '$lib/stores/confirm.svelte';
	import Modal from '$lib/components/ui/Modal.svelte';
	import { sppdDokumenFilename, sppdService } from '$lib/services/sppdService';
	import type { SppdLembar } from '$lib/types/sppd';
	import RincianBiayaPanel from '$lib/components/sppd/RincianBiayaPanel.svelte';
	import BuktiRiilPanel from '$lib/components/sppd/BuktiRiilPanel.svelte';
	import KwitansiSppdPanel from '$lib/components/sppd/KwitansiSppdPanel.svelte';
	import BundleSpjModal from '$lib/components/spj/BundleSpjModal.svelte';
	import { bundleSpjService } from '$lib/services/bundleSpjService';
	import type { BundleSpjCheckResponse } from '$lib/types/bundleSpj';
	import { triggerDownload } from '$lib/api/client';
	import { formatNIPIndo } from '$lib/utils/suratTugas';
	import { formatTanggalPendek } from '$lib/utils/tanggal';

	let { data }: { data: PageData } = $props();

	let sppd = $state(data.sppd);
	let errorMessage = $state<string | null>(null);
	let successMessage = $state<string | null>(null);
	let downloading = $state<string | null>(null);
	let actionLoading = $state<string | null>(null);
	let isDeleting = $state(false);
	let exporting = $state(false);
	let cancelOpen = $state(false);
	let cancelReason = $state('');
	let cancelError = $state('');
	let bundleOpen = $state(false);
	let bundleLoading = $state(false);
	let bundleDownloading = $state(false);
	let bundleCheck = $state<BundleSpjCheckResponse | null>(null);
	let bundleError = $state('');
	let activeTab = $state<'detail' | 'rincian' | 'bukti' | 'kwitansi'>('detail');

	const isOperator = $derived($user?.role === 'admin' || $user?.role === 'operator');
	const isPegawai = $derived($user?.role === 'pegawai');
	const canExport = $derived(isOperator || $user?.role === 'pimpinan');
	const canPrint = $derived(isOperator || $user?.role === 'pimpinan');

	const lembarOptions: { value: SppdLembar; label: string }[] = [
		{ value: '1', label: 'Lembar 1' },
		{ value: '2', label: 'Lembar 2 (Visum)' },
		{ value: 'all', label: 'Lengkap (1+2)' }
	];

	function lembarLabel(lembar: SppdLembar): string {
		return lembar === '2' ? 'Lembar 2 (Visum)' : lembar === 'all' ? 'Lengkap' : 'Lembar 1';
	}

	async function handleCetak(format: 'docx' | 'pdf', lembar: SppdLembar = '1') {
		if (downloading) return;
		const key = `${format}-${lembar}`;
		downloading = key;
		errorMessage = null;
		try {
			const { blob, filename } = await sppdService.dokumen(sppd.id, format, lembar);
			const fallback = sppdDokumenFilename(sppd.nomor_urut ?? sppd.id, format, lembar);
			triggerDownload(blob, filename || fallback);
			successMessage = `Dokumen ${format.toUpperCase()} ${lembarLabel(lembar)} berhasil diunduh.`;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengunduh dokumen SPPD.';
		} finally {
			downloading = null;
		}
	}

	async function handleExport() {
		if (exporting) return;
		exporting = true;
		errorMessage = null;
		try {
			const tahun = sppd.tahun_surat || new Date().getFullYear();
			await sppdService.exportExcel(tahun, true);
			successMessage = `Export Excel SPPD_${tahun}.xlsx berhasil diunduh.`;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal export Excel SPPD.';
		} finally {
			exporting = false;
		}
	}

	async function openBundleSpj() {
		bundleOpen = true;
		bundleLoading = true;
		bundleError = '';
		bundleCheck = null;
		try {
			bundleCheck = await bundleSpjService.checkSppd(sppd.id);
		} catch (err: unknown) {
			bundleError = err instanceof Error ? err.message : 'Gagal memeriksa kelengkapan bundel SPJ.';
		} finally {
			bundleLoading = false;
		}
	}

	async function handleDownloadBundleSpj() {
		if (bundleDownloading || !bundleCheck?.siap) return;
		bundleDownloading = true;
		bundleError = '';
		try {
			const { blob, filename } = await bundleSpjService.downloadSppd(sppd.id);
			triggerDownload(blob, filename || bundleCheck.nama_file || `SPJ_SPPD_${sppd.id}.pdf`);
			successMessage = 'Bundel PDF SPJ berhasil diunduh.';
			bundleOpen = false;
		} catch (err: unknown) {
			bundleError = err instanceof Error ? err.message : 'Gagal mengunduh bundel PDF SPJ.';
		} finally {
			bundleDownloading = false;
		}
	}

	async function handlePublish() {
		if (actionLoading) return;
		actionLoading = 'terbitkan';
		errorMessage = null;
		try {
			const alasan =
				window
					.prompt('Catatan internal (wajib untuk backdate/susulan):', sppd.alasan_audit ?? '')
					?.trim() ?? '';
			sppd = await sppdService.publish(sppd.id, { alasan_audit: alasan });
			successMessage = 'SPPD berhasil diterbitkan.';
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal menerbitkan SPPD.';
		} finally {
			actionLoading = null;
		}
	}

	async function handleSubmitDraft() {
		errorMessage = null;
		try {
			const alasan =
				window
					.prompt('Catatan internal (wajib untuk backdate/susulan):', sppd.alasan_audit ?? '')
					?.trim() ?? '';
			sppd = await sppdService.submit(sppd.id, alasan);
			successMessage = 'SPPD berhasil diajukan ke TU.';
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengajukan SPPD.';
		}
	}

	async function handleReturnDraft() {
		errorMessage = null;
		try {
			const catatan = window.prompt('Catatan revisi wajib:', '')?.trim() ?? '';
			if (!catatan) return;
			sppd = await sppdService.returnToDraft(sppd.id, catatan);
			successMessage = 'SPPD dikembalikan ke draft.';
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengembalikan draft SPPD.';
		}
	}

	async function handleFinish() {
		if (actionLoading) return;
		actionLoading = 'selesai';
		errorMessage = null;
		try {
			sppd = await sppdService.finish(sppd.id);
			successMessage = 'SPPD berhasil ditandai selesai.';
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal menyelesaikan SPPD.';
		} finally {
			actionLoading = null;
		}
	}

	function openCancel() {
		cancelReason = '';
		cancelError = '';
		cancelOpen = true;
	}

	async function submitCancel(event: Event) {
		event.preventDefault();
		if (actionLoading) return;
		if (!cancelReason.trim()) {
			cancelError = 'Alasan batal wajib diisi.';
			return;
		}
		actionLoading = 'batal';
		cancelError = '';
		try {
			sppd = await sppdService.cancel(sppd.id, cancelReason.trim());
			successMessage = 'SPPD berhasil dibatalkan.';
			cancelOpen = false;
		} catch (err: unknown) {
			cancelError = err instanceof Error ? err.message : 'Gagal membatalkan SPPD.';
		} finally {
			actionLoading = null;
		}
	}

	async function handleDelete() {
		if (isDeleting) return;
		const ok = await confirmDialog.show(
			'Hapus Draft SPPD',
			`Hapus draft SPPD "${sppd.perihal}"? Data akan dihapus dari daftar SPPD.`
		);
		if (!ok) return;
		isDeleting = true;
		errorMessage = null;
		try {
			await sppdService.delete(sppd.id);
			await goto('/sppd');
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal menghapus SPPD.';
		} finally {
			isDeleting = false;
		}
	}

	function statusBadge(status: string): string {
		if (status === 'terbit') return 'bg-emerald-100 text-emerald-700';
		if (status === 'selesai') return 'bg-blue-100 text-blue-700';
		if (status === 'batal') return 'bg-red-100 text-red-700';
		return 'bg-amber-100 text-amber-700';
	}
</script>

<svelte:head>
	<title>Detail SPPD — SI-PESONA</title>
</svelte:head>

<div class="mx-auto max-w-5xl p-4 md:p-6" data-testid="sppd-detail">
	<div class="mb-6">
		<a href="/sppd" class="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
			<svg
				xmlns="http://www.w3.org/2000/svg"
				class="h-4 w-4"
				fill="none"
				viewBox="0 0 24 24"
				stroke="currentColor"
				stroke-width="2"
			>
				<path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
			</svg>
			Kembali ke Daftar SPPD
		</a>
		<div class="mt-2 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
			<div>
				<h1 class="text-2xl font-bold text-gray-800">Detail SPPD</h1>
				<p class="mt-1 text-sm text-gray-500">
					{sppd.nomor_lengkap || 'Belum bernomor'} — {sppd.pegawai_nama}
				</p>
				<span class="mt-2 inline-block rounded-full px-2.5 py-1 text-xs {statusBadge(sppd.status)}">
					{sppd.status}
				</span>
			</div>
			<div class="flex flex-col gap-2 md:items-end">
				<div class="flex flex-wrap gap-2">
					{#if canPrint}
						<button
							type="button"
							onclick={() => handleCetak('docx', '1')}
							disabled={downloading !== null}
							class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
						>
							{downloading === 'docx-1' ? 'Menyiapkan...' : 'Cetak Word (.docx)'}
						</button>
						<button
							type="button"
							onclick={() => handleCetak('pdf', '1')}
							disabled={downloading !== null}
							class="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
						>
							{downloading === 'pdf-1' ? 'Menyiapkan...' : 'Cetak PDF (.pdf)'}
						</button>
					{/if}
					{#if canPrint}
						<button
							type="button"
							onclick={openBundleSpj}
							disabled={bundleLoading}
							class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
						>
							{bundleLoading ? 'Memeriksa...' : 'Bundel PDF SPJ'}
						</button>
					{/if}
					{#if canExport}
						<button
							type="button"
							onclick={handleExport}
							disabled={exporting}
							class="rounded-lg bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
						>
							{exporting ? 'Mengekspor...' : 'Export Excel'}
						</button>
					{/if}
					{#if (isOperator || isPegawai) && sppd.status === 'draft' && !sppd.submitted_at && (isOperator || sppd.created_by === $user?.id)}
						<a
							href={`/sppd/${sppd.id}/edit`}
							class="rounded-lg bg-amber-50 px-4 py-2 text-sm font-medium text-amber-700 hover:bg-amber-100"
						>
							Edit
						</a>
					{/if}
				</div>
				{#if canPrint}
					<div
						class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-gray-100 bg-white px-3 py-2 shadow-sm"
						data-testid="sppd-opsi-lembar"
					>
						<span class="text-xs font-medium text-gray-500">Opsi cetak lembar:</span>
						{#each lembarOptions as opt (opt.value)}
							<div class="flex items-center gap-1">
								<span class="text-xs text-gray-500">{opt.label}</span>
								<button
									type="button"
									onclick={() => handleCetak('docx', opt.value)}
									disabled={downloading !== null}
									aria-label={`Cetak ${opt.label} DOCX`}
									class="rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-200 disabled:opacity-50"
								>
									Word
								</button>
								<button
									type="button"
									onclick={() => handleCetak('pdf', opt.value)}
									disabled={downloading !== null}
									aria-label={`Cetak ${opt.label} PDF`}
									class="rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-200 disabled:opacity-50"
								>
									PDF
								</button>
							</div>
						{/each}
					</div>
				{/if}
			</div>
		</div>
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
	{#if sppd.warnings && sppd.warnings.length > 0}
		<div class="mb-4 rounded-lg border-l-4 border-amber-500 bg-amber-50 p-4 text-sm text-amber-800">
			<p class="mb-1 font-semibold">Peringatan non-blocking</p>
			<ul class="list-disc space-y-0.5 pl-5">
				{#each sppd.warnings as warning (warning)}
					<li>{warning}</li>
				{/each}
			</ul>
		</div>
	{/if}
	{#if sppd.alasan_audit || sppd.published_at || sppd.submitted_at || sppd.catatan_revisi}
		<div class="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
			<p class="font-semibold text-slate-700">Catatan internal (tidak tercetak)</p>
			{#if sppd.submitted_at}<span class="mr-2">Diajukan: {sppd.submitted_at}</span>{/if}
			{#if sppd.published_at}<span>Dipublikasikan: {sppd.published_at}</span>{/if}
			{#if sppd.alasan_audit}<p class="mt-1">Alasan: {sppd.alasan_audit}</p>{/if}
			{#if sppd.catatan_revisi}<p class="mt-1">Revisi: {sppd.catatan_revisi}</p>{/if}
		</div>
	{/if}
	{#if sppd.status === 'batal' && sppd.alasan_batal}
		<div class="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
			<p class="font-semibold">[BATAL]</p>
			<p>Alasan: {sppd.alasan_batal}</p>
		</div>
	{/if}

	{#if isOperator || isPegawai}
		<div class="mb-4 flex flex-wrap gap-2 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
			{#if isPegawai && sppd.status === 'draft' && !sppd.submitted_at}
				<button
					type="button"
					onclick={handleSubmitDraft}
					class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
				>
					Ajukan ke TU
				</button>
			{/if}
			{#if isOperator && sppd.status === 'draft'}
				<button
					type="button"
					onclick={handlePublish}
					disabled={actionLoading !== null}
					class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
				>
					{actionLoading === 'terbitkan' ? 'Memproses...' : 'Terbitkan'}
				</button>
				{#if sppd.submitted_at}
					<button
						type="button"
						onclick={handleReturnDraft}
						class="rounded-lg bg-amber-50 px-4 py-2 text-sm font-medium text-amber-700 hover:bg-amber-100"
					>
						Kembalikan ke Draft
					</button>
				{:else}
					<button
						type="button"
						onclick={handleDelete}
						disabled={isDeleting || actionLoading !== null}
						class="rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
					>
						{isDeleting ? 'Menghapus...' : 'Hapus Draft'}
					</button>
				{/if}
			{/if}
			{#if sppd.status === 'terbit'}
				<button
					type="button"
					onclick={handleFinish}
					disabled={actionLoading !== null}
					class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
				>
					{actionLoading === 'selesai' ? 'Memproses...' : 'Selesai'}
				</button>
			{/if}
			{#if isOperator && sppd.status !== 'batal'}
				<button
					type="button"
					onclick={openCancel}
					disabled={actionLoading !== null}
					class="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
				>
					Batalkan
				</button>
			{/if}
		</div>
	{/if}

	<nav class="mb-4 flex flex-wrap gap-2" aria-label="Tab Detail SPPD">
		<button
			type="button"
			onclick={() => (activeTab = 'detail')}
			class="rounded-lg px-3 py-1.5 text-sm font-medium {activeTab === 'detail'
				? 'bg-blue-600 text-white'
				: 'bg-white text-gray-600 hover:bg-gray-100'}">Detail</button
		>
		<button
			type="button"
			onclick={() => (activeTab = 'rincian')}
			class="rounded-lg px-3 py-1.5 text-sm font-medium {activeTab === 'rincian'
				? 'bg-blue-600 text-white'
				: 'bg-white text-gray-600 hover:bg-gray-100'}">Rincian Biaya</button
		>
		<button
			type="button"
			onclick={() => (activeTab = 'bukti')}
			class="rounded-lg px-3 py-1.5 text-sm font-medium {activeTab === 'bukti'
				? 'bg-blue-600 text-white'
				: 'bg-white text-gray-600 hover:bg-gray-100'}">Bukti Riil</button
		>
		<button
			type="button"
			onclick={() => (activeTab = 'kwitansi')}
			class="rounded-lg px-3 py-1.5 text-sm font-medium {activeTab === 'kwitansi'
				? 'bg-blue-600 text-white'
				: 'bg-white text-gray-600 hover:bg-gray-100'}">Kwitansi &amp; Pengeluaran SPD</button
		>
	</nav>

	{#if activeTab === 'rincian'}
		<RincianBiayaPanel sppdId={sppd.id} canMutate={isOperator} />
	{:else if activeTab === 'bukti'}
		<BuktiRiilPanel sppdId={sppd.id} suratTugasId={sppd.surat_tugas_id} canMutate={isOperator} />
	{:else if activeTab === 'kwitansi'}
		<KwitansiSppdPanel sppdId={sppd.id} canMutate={isOperator} />
	{:else}
		<div class="mb-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
				Identitas SPPD
			</h2>
			<div class="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
				<div class="flex justify-between gap-3">
					<span class="text-gray-500">Nomor SPPD</span>
					<span class="text-right font-medium text-gray-800">{sppd.nomor_lengkap || '-'}</span>
				</div>
				<div class="flex justify-between gap-3">
					<span class="text-gray-500">Kode Klasifikasi</span>
					<span class="text-right font-medium text-gray-800">{sppd.kode_klasifikasi || '-'}</span>
				</div>
				<div class="flex justify-between gap-3">
					<span class="text-gray-500">Lembar Ke</span>
					<span class="font-medium text-gray-800">{sppd.lembar_ke || '-'}</span>
				</div>
				<div class="flex justify-between gap-3">
					<span class="text-gray-500">Tanggal Dikeluarkan</span>
					<span class="font-medium text-gray-800">
						{formatTanggalPendek(sppd.tanggal_dikeluarkan)}
					</span>
				</div>
				<div class="flex justify-between gap-3">
					<span class="text-gray-500">Tempat Dikeluarkan</span>
					<span class="text-right font-medium text-gray-800">{sppd.tempat_dikeluarkan || '-'}</span>
				</div>
				<div class="flex justify-between gap-3">
					<span class="text-gray-500">Perihal</span>
					<span class="text-right font-medium text-gray-800">{sppd.perihal || '-'}</span>
				</div>
				<div class="flex justify-between gap-3">
					<span class="text-gray-500">Maksud</span>
					<span class="text-right font-medium text-gray-800">{sppd.maksud || '-'}</span>
				</div>
				<div class="flex justify-between gap-3">
					<span class="text-gray-500">Tahun Surat</span>
					<span class="font-medium text-gray-800">{sppd.tahun_surat}</span>
				</div>
			</div>
		</div>

		<div class="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
			<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
				<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
					Pegawai yang Melaksanakan
				</h2>
				<dl class="space-y-2 text-sm">
					<div>
						<dt class="text-gray-500">Nama</dt>
						<dd class="font-medium text-gray-800 uppercase">{sppd.pegawai_nama}</dd>
					</div>
					<div>
						<dt class="text-gray-500">Identitas</dt>
						<dd class="font-medium text-gray-800">
							{sppd.pegawai_label_identitas}
							{formatNIPIndo(sppd.pegawai_nomor_identitas)}
						</dd>
					</div>
					{#if sppd.pegawai_pangkat_golongan}
						<div>
							<dt class="text-gray-500">Pangkat dan Golongan</dt>
							<dd class="text-gray-800">{sppd.pegawai_pangkat_golongan}</dd>
						</div>
					{/if}
					<div>
						<dt class="text-gray-500">Jabatan</dt>
						<dd class="text-gray-800">{sppd.pegawai_jabatan || '-'}</dd>
					</div>
					<div>
						<dt class="text-gray-500">Satuan Kerja</dt>
						<dd class="text-gray-800">{sppd.pegawai_satuan_kerja || '-'}</dd>
					</div>
				</dl>
			</div>

			<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
				<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
					Perjalanan Dinas
				</h2>
				<dl class="space-y-2 text-sm">
					<div>
						<dt class="text-gray-500">Alat Angkut</dt>
						<dd class="text-gray-800">{sppd.alat_angkut || '-'}</dd>
					</div>
					<div>
						<dt class="text-gray-500">Tingkat Biaya</dt>
						<dd class="text-gray-800">{sppd.tingkat_biaya || '-'}</dd>
					</div>
					<div>
						<dt class="text-gray-500">Tempat Berangkat</dt>
						<dd class="text-gray-800">{sppd.tempat_berangkat || '-'}</dd>
					</div>
					<div>
						<dt class="text-gray-500">Tempat Tujuan</dt>
						<dd class="text-gray-800">{sppd.tempat_tujuan || '-'}</dd>
					</div>
					<div>
						<dt class="text-gray-500">Lokasi Tujuan</dt>
						<dd class="whitespace-pre-line text-gray-800">
							{sppd.lokasi_tujuan_lengkap || '-'}
						</dd>
					</div>
					<div>
						<dt class="text-gray-500">Tanggal Perjalanan</dt>
						<dd class="text-gray-800">
							{formatTanggalPendek(sppd.tanggal_berangkat)} - {formatTanggalPendek(
								sppd.tanggal_kembali
							)} ({sppd.lama_hari} hari)
						</dd>
					</div>
				</dl>
			</div>
		</div>

		<div class="mb-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">Pengikut</h2>
			{#if sppd.pengikut.length === 0}
				<p class="text-sm text-gray-400 italic">Tidak ada pengikut.</p>
			{:else}
				<ul class="space-y-2 text-sm">
					{#each sppd.pengikut as p, index (index)}
						<li class="rounded-lg border border-gray-100 bg-gray-50 p-3">
							<p class="font-medium text-gray-800">{p.nama || '-'}</p>
							<p class="text-xs text-gray-500">
								{p.tanggal_lahir || '-'} — {p.keterangan || '-'}
							</p>
						</li>
					{/each}
				</ul>
			{/if}
		</div>

		<div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
			<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
				<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
					Pembebanan Anggaran
				</h2>
				<dl class="space-y-2 text-sm">
					<div>
						<dt class="text-gray-500">SKPD</dt>
						<dd class="text-gray-800">{sppd.pembebanan_skpd || '-'}</dd>
					</div>
					<div>
						<dt class="text-gray-500">Kode Sub Kegiatan</dt>
						<dd class="text-gray-800">{sppd.kode_sub_kegiatan || '-'}</dd>
					</div>
					<div>
						<dt class="text-gray-500">Nama Sub Kegiatan</dt>
						<dd class="text-gray-800">{sppd.nama_sub_kegiatan || '-'}</dd>
					</div>
					<div>
						<dt class="text-gray-500">Kode Rekening</dt>
						<dd class="text-gray-800">{sppd.kode_rekening || '-'}</dd>
					</div>
					<div>
						<dt class="text-gray-500">Keterangan Lain</dt>
						<dd class="whitespace-pre-line text-gray-800">{sppd.keterangan_lain || '-'}</dd>
					</div>
				</dl>
			</div>

			<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
				<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
					Pengaju &amp; Penandatangan
				</h2>
				<dl class="space-y-2 text-sm">
					<div>
						<dt class="text-gray-500">Pengaju / Penanggung Jawab</dt>
						<dd class="text-gray-800">{sppd.pengaju_nama || '-'}</dd>
					</div>
					<div>
						<dt class="text-gray-500">Label PA</dt>
						<dd class="text-gray-800">{sppd.pa_label || '-'}</dd>
					</div>
					<div>
						<dt class="text-gray-500">Pemberi Perintah</dt>
						<dd class="text-gray-800">{sppd.pemberi_perintah || '-'}</dd>
					</div>
					<div>
						<dt class="text-gray-500">Penandatangan</dt>
						<dd class="text-gray-800">{sppd.penandatangan_label || '-'}</dd>
					</div>
					<div>
						<dt class="text-gray-500">Nama</dt>
						<dd class="font-medium text-gray-800">{sppd.penandatangan_nama || '-'}</dd>
					</div>
					{#if sppd.penandatangan_pangkat}
						<div>
							<dt class="text-gray-500">Pangkat</dt>
							<dd class="text-gray-800">{sppd.penandatangan_pangkat}</dd>
						</div>
					{/if}
					<div>
						<dt class="text-gray-500">NIP</dt>
						<dd class="font-mono text-gray-800">
							{formatNIPIndo(sppd.penandatangan_nip) || '-'}
						</dd>
					</div>
				</dl>
			</div>
		</div>
	{/if}
</div>

<Modal
	isOpen={cancelOpen}
	title="Batalkan SPPD"
	onClose={() => (cancelOpen = false)}
	maxWidth="max-w-lg"
>
	<form onsubmit={submitCancel} class="space-y-4">
		{#if cancelError}
			<div class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
				{cancelError}
			</div>
		{/if}
		<p class="text-sm text-gray-600">
			Membatalkan SPPD juga mengubah status nomor surat tertaut menjadi batal.
		</p>
		<div>
			<label for="sppd_alasan_batal" class="mb-1 block text-sm font-medium text-gray-700">
				Alasan Batal <span class="text-red-500">*</span>
			</label>
			<textarea
				id="sppd_alasan_batal"
				bind:value={cancelReason}
				rows="3"
				required
				maxlength="2000"
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			></textarea>
		</div>
		<div class="flex justify-end gap-3">
			<button
				type="button"
				onclick={() => (cancelOpen = false)}
				disabled={actionLoading !== null}
				class="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
			>
				Tutup
			</button>
			<button
				type="submit"
				disabled={actionLoading !== null}
				class="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
			>
				{actionLoading === 'batal' ? 'Memproses...' : 'Batalkan SPPD'}
			</button>
		</div>
	</form>
</Modal>

<BundleSpjModal
	open={bundleOpen}
	title="Bundel PDF SPJ"
	check={bundleCheck}
	loading={bundleLoading}
	downloading={bundleDownloading}
	error={bundleError}
	onClose={() => (bundleOpen = false)}
	onDownload={handleDownloadBundleSpj}
/>

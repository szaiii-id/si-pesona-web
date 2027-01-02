<script lang="ts">
	import { goto } from '$app/navigation';
	import type { PageData } from './$types';
	import { user } from '$lib/stores/authStore';
	import { confirmDialog } from '$lib/stores/confirm.svelte';
	import { suratTugasService } from '$lib/services/suratTugasService';
	import { sppdService } from '$lib/services/sppdService';
	import LaporanPDPanel from '$lib/components/surat-tugas/LaporanPDPanel.svelte';
	import BundleSpjModal from '$lib/components/spj/BundleSpjModal.svelte';
	import Modal from '$lib/components/ui/Modal.svelte';
	import { bundleSpjService } from '$lib/services/bundleSpjService';
	import type { BundleSpjCheckResponse } from '$lib/types/bundleSpj';
	import { triggerDownload } from '$lib/api/client';
	import { formatNIPIndo, formatRentangTanggalIndo, susunDaftarUntuk } from '$lib/utils/suratTugas';
	import { formatTanggalPendek } from '$lib/utils/tanggal';

	let { data }: { data: PageData } = $props();

	let spt = $state(data.suratTugas);
	let errorMessage = $state<string | null>(null);
	let successMessage = $state<string | null>(null);
	let downloading = $state<'docx' | 'pdf' | null>(null);
	let isDeleting = $state(false);
	let bundleOpen = $state(false);
	let bundleLoading = $state(false);
	let bundleDownloading = $state(false);
	let bundleCheck = $state<BundleSpjCheckResponse | null>(null);
	let bundleError = $state('');
	let activeTab = $state<'detail' | 'laporan'>('detail');

	let generateOpen = $state(false);
	let generateLoading = $state(false);
	let generateSubmitting = $state(false);
	let generateError = $state('');
	let existingSppdPegawai = $state<number[]>([]);
	let selectedPegawai = $state<number[]>([]);
	let generateForm = $state({
		tanggal_dikeluarkan: spt.tanggal_surat,
		perihal: spt.perihal,
		alat_angkut: '',
		tingkat_biaya: '',
		tempat_berangkat: spt.ditetapkan_di || '',
		pembebanan_skpd: '',
		kode_sub_kegiatan: '',
		kode_rekening: ''
	});

	const isOperator = $derived($user?.role === 'admin' || $user?.role === 'operator');
	const isPegawai = $derived($user?.role === 'pegawai');
	const canBundle = $derived(isOperator || $user?.role === 'pimpinan');
	const daftarUntuk = $derived(
		susunDaftarUntuk({
			untuk: spt.untuk,
			untuk_items: spt.untuk_items,
			tempat_tujuan: spt.tempat_tujuan,
			tanggal_mulai: spt.tanggal_mulai,
			tanggal_selesai: spt.tanggal_selesai
		})
	);

	async function handleCetak(format: 'docx' | 'pdf') {
		if (downloading) return;
		downloading = format;
		errorMessage = null;
		try {
			const { blob, filename } = await suratTugasService.cetak(spt.id, format);
			const fallback = `surat_perintah_tugas_${spt.nomor_urut ?? spt.id}.${format}`;
			triggerDownload(blob, filename || fallback);
			successMessage = `Dokumen ${format.toUpperCase()} berhasil diunduh.`;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengunduh dokumen SPT.';
		} finally {
			downloading = null;
		}
	}

	async function openBundleSpj() {
		bundleOpen = true;
		bundleLoading = true;
		bundleError = '';
		bundleCheck = null;
		try {
			bundleCheck = await bundleSpjService.checkSpt(spt.id);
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
			const { blob, filename } = await bundleSpjService.downloadSpt(spt.id);
			triggerDownload(blob, filename || bundleCheck.nama_file || `SPJ_SPT_${spt.id}.pdf`);
			successMessage = 'Bundel PDF SPJ berhasil diunduh.';
			bundleOpen = false;
		} catch (err: unknown) {
			bundleError = err instanceof Error ? err.message : 'Gagal mengunduh bundel PDF SPJ.';
		} finally {
			bundleDownloading = false;
		}
	}

	async function openGenerateSppd() {
		generateOpen = true;
		generateError = '';
		generateLoading = true;
		existingSppdPegawai = [];
		selectedPegawai = [];
		try {
			const res = await sppdService.list({ surat_tugas_id: spt.id, limit: 100 });
			existingSppdPegawai = res.data
				.filter((item) => item.status !== 'batal')
				.map((item) => item.pegawai_id);
		} catch {
			existingSppdPegawai = [];
		}
		selectedPegawai = spt.peserta
			.filter(
				(p) =>
					typeof p.pegawai_id === 'number' &&
					p.pegawai_id > 0 &&
					!existingSppdPegawai.includes(p.pegawai_id)
			)
			.map((p) => p.pegawai_id as number);
		generateLoading = false;
	}

	function toggleGeneratePegawai(id: number) {
		if (existingSppdPegawai.includes(id)) return;
		if (selectedPegawai.includes(id)) {
			selectedPegawai = selectedPegawai.filter((x) => x !== id);
		} else {
			selectedPegawai = [...selectedPegawai, id];
		}
	}

	async function submitGenerateSppd(event: Event) {
		event.preventDefault();
		if (generateSubmitting) return;
		if (selectedPegawai.length === 0) {
			generateError = 'Pilih minimal satu peserta SPT.';
			return;
		}
		generateSubmitting = true;
		generateError = '';
		try {
			const res = await sppdService.generateFromSpt(spt.id, {
				pegawai_ids: selectedPegawai,
				tanggal_dikeluarkan: generateForm.tanggal_dikeluarkan || undefined,
				perihal: generateForm.perihal.trim() || undefined,
				alat_angkut: generateForm.alat_angkut.trim() || undefined,
				tingkat_biaya: generateForm.tingkat_biaya.trim() || undefined,
				tempat_berangkat: generateForm.tempat_berangkat.trim() || undefined,
				pembebanan_skpd: generateForm.pembebanan_skpd.trim() || undefined,
				kode_sub_kegiatan: generateForm.kode_sub_kegiatan.trim() || undefined,
				kode_rekening: generateForm.kode_rekening.trim() || undefined
			});
			const warnings = [...(res.warnings ?? []), ...res.data.flatMap((d) => d.warnings ?? [])];
			const uniqueWarnings = [...new Set(warnings)];
			generateOpen = false;
			successMessage = `${res.data.length} SPPD berhasil dibuat dari SPT.`;
			if (uniqueWarnings.length > 0) {
				successMessage += ` Peringatan: ${uniqueWarnings.join(' ')}`;
			}
		} catch (err: unknown) {
			generateError = err instanceof Error ? err.message : 'Gagal membuat SPPD dari SPT.';
		} finally {
			generateSubmitting = false;
		}
	}

	async function handleSubmitDraft() {
		errorMessage = null;
		try {
			const alasan =
				window
					.prompt('Catatan internal (wajib untuk backdate/susulan):', spt.alasan_audit ?? '')
					?.trim() ?? '';
			spt = await suratTugasService.submit(spt.id, alasan);
			successMessage = 'SPT berhasil diajukan ke TU.';
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengajukan SPT.';
		}
	}

	async function handlePublish() {
		errorMessage = null;
		try {
			const alasan =
				window
					.prompt('Catatan internal (wajib untuk backdate/susulan):', spt.alasan_audit ?? '')
					?.trim() ?? '';
			spt = await suratTugasService.publish(spt.id, { alasan_audit: alasan });
			successMessage = 'SPT berhasil diterbitkan.';
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal menerbitkan SPT.';
		}
	}

	async function handleCancel() {
		errorMessage = null;
		try {
			const alasan = window.prompt('Alasan pembatalan wajib:')?.trim() ?? '';
			if (!alasan) return;
			spt = await suratTugasService.cancel(spt.id, alasan);
			successMessage = 'SPT berhasil dibatalkan.';
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal membatalkan SPT.';
		}
	}

	async function handleReturnDraft() {
		errorMessage = null;
		try {
			const catatan = window.prompt('Catatan revisi wajib:')?.trim() ?? '';
			if (!catatan) return;
			spt = await suratTugasService.returnToDraft(spt.id, catatan);
			successMessage = 'SPT dikembalikan ke draft.';
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengembalikan draft.';
		}
	}

	async function handleDelete() {
		if (isDeleting) return;
		const ok = await confirmDialog.show(
			'Hapus Surat Perintah Tugas',
			`Hapus SPT "${spt.perihal}"? Data akan dihapus dari daftar SPT.`
		);
		if (!ok) return;
		isDeleting = true;
		errorMessage = null;
		try {
			await suratTugasService.delete(spt.id);
			await goto('/surat-tugas');
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal menghapus SPT.';
		} finally {
			isDeleting = false;
		}
	}
</script>

<svelte:head>
	<title>Detail Surat Perintah Tugas — SI-PESONA</title>
</svelte:head>

<div class="mx-auto max-w-5xl p-4 md:p-6">
	<div class="relative z-10 mb-6">
		<a
			href="/surat-tugas"
			class="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
		>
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
			Kembali ke Daftar SPT
		</a>
		<div class="mt-2 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
			<div>
				<h1 class="text-2xl font-bold text-gray-800">Detail Surat Perintah Tugas</h1>
				<p class="mt-1 text-sm text-gray-500">{spt.perihal}</p>
			</div>
			<div class="flex flex-wrap gap-2">
				<button
					type="button"
					onclick={() => handleCetak('docx')}
					disabled={downloading !== null}
					class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
				>
					{downloading === 'docx' ? 'Menyiapkan...' : 'Cetak Word (.docx)'}
				</button>
				<button
					type="button"
					onclick={() => handleCetak('pdf')}
					disabled={downloading !== null}
					class="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
				>
					{downloading === 'pdf' ? 'Menyiapkan...' : 'Cetak PDF (.pdf)'}
				</button>
				{#if canBundle}
					<button
						type="button"
						onclick={openBundleSpj}
						disabled={bundleLoading}
						class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
					>
						{bundleLoading ? 'Memeriksa...' : 'Bundel PDF SPJ'}
					</button>
				{/if}
				{#if isPegawai && (spt.status ?? 'draft') === 'draft' && !spt.submitted_at}
					<button
						type="button"
						onclick={handleSubmitDraft}
						class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
					>
						Ajukan ke TU
					</button>
				{/if}
				{#if isOperator && (spt.status ?? 'draft') === 'draft'}
					<button
						type="button"
						onclick={handlePublish}
						class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
					>
						Terbitkan
					</button>
					{#if spt.submitted_at}
						<button
							type="button"
							onclick={handleReturnDraft}
							class="rounded-lg bg-amber-50 px-4 py-2 text-sm font-medium text-amber-700 hover:bg-amber-100"
						>
							Kembalikan ke Draft
						</button>
					{/if}
				{/if}
				{#if isOperator && spt.status === 'terbit'}
					<button
						type="button"
						onclick={handleCancel}
						class="rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
					>
						Batalkan
					</button>
				{/if}
				{#if isOperator}
					<button
						type="button"
						onclick={openGenerateSppd}
						class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
					>
						Buat SPPD dari SPT
					</button>
					{#if !spt.submitted_at}
						<a
							href={`/surat-tugas/${spt.id}/edit`}
							class="rounded-lg bg-amber-50 px-4 py-2 text-sm font-medium text-amber-700 hover:bg-amber-100"
						>
							Edit
						</a>
						{#if (spt.status ?? 'draft') === 'draft'}
							<button
								type="button"
								onclick={handleDelete}
								disabled={isDeleting}
								class="rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
							>
								{isDeleting ? 'Menghapus...' : 'Hapus'}
							</button>
						{/if}
					{/if}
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
	{#if spt.alasan_audit || spt.published_at || spt.submitted_at || spt.catatan_revisi}
		<div class="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
			<p class="font-semibold text-slate-700">Catatan internal (tidak tercetak)</p>
			{#if spt.status}<span class="mr-2 rounded bg-white px-2 py-0.5">{spt.status}</span>{/if}
			{#if spt.submitted_at}<span class="mr-2">Diajukan: {spt.submitted_at}</span>{/if}
			{#if spt.published_at}<span>Dipublikasikan: {spt.published_at}</span>{/if}
			{#if spt.alasan_audit}<p class="mt-1">Alasan: {spt.alasan_audit}</p>{/if}
			{#if spt.catatan_revisi}<p class="mt-1">Revisi: {spt.catatan_revisi}</p>{/if}
		</div>
	{/if}

	<nav class="mb-4 flex flex-wrap gap-2" aria-label="Tab Detail SPT">
		<button
			type="button"
			onclick={() => (activeTab = 'detail')}
			class="rounded-lg px-3 py-1.5 text-sm font-medium {activeTab === 'detail'
				? 'bg-blue-600 text-white'
				: 'bg-white text-gray-600 hover:bg-gray-100'}">Detail</button
		>
		<button
			type="button"
			onclick={() => (activeTab = 'laporan')}
			class="rounded-lg px-3 py-1.5 text-sm font-medium {activeTab === 'laporan'
				? 'bg-blue-600 text-white'
				: 'bg-white text-gray-600 hover:bg-gray-100'}">Laporan &amp; Foto</button
		>
	</nav>

	{#if activeTab === 'laporan'}
		<LaporanPDPanel sptId={spt.id} canMutate={isOperator} />
	{:else}
		<div class="mb-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
				Identitas Surat
			</h2>
			<div class="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
				<div class="flex justify-between gap-3">
					<span class="text-gray-500">Kode Klasifikasi SPT</span>
					<span class="text-right font-medium text-gray-800">
						{spt.kode_klasifikasi_spt || '-'}
					</span>
				</div>
				<div class="flex justify-between gap-3">
					<span class="text-gray-500">Nomor Surat</span>
					<span class="text-right font-medium text-gray-800">
						{spt.nomor_surat || 'Belum bernomor'}
					</span>
				</div>
				<div class="flex justify-between gap-3">
					<span class="text-gray-500">Nomor Urut</span>
					<span class="font-medium text-gray-800">{spt.nomor_urut ?? '-'}</span>
				</div>
				<div class="flex justify-between gap-3">
					<span class="text-gray-500">Tanggal Surat</span>
					<span class="font-medium text-gray-800">{formatTanggalPendek(spt.tanggal_surat)}</span>
				</div>
				<div class="flex justify-between gap-3">
					<span class="text-gray-500">Perihal</span>
					<span class="text-right font-medium text-gray-800">{spt.perihal}</span>
				</div>
				<div class="flex justify-between gap-3">
					<span class="text-gray-500">Pengaju / Penanggung Jawab</span>
					<span class="text-right font-medium text-gray-800">{spt.pengaju_nama || '-'}</span>
				</div>
			</div>
		</div>

		<div class="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
			<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
				<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">Dasar</h2>
				{#if spt.dasar.length > 0}
					<ol class="space-y-2 text-sm text-gray-700">
						{#each spt.dasar as dasar (dasar)}
							<li class="flex gap-2">
								<span class="text-gray-400">-</span>
								<span class="whitespace-pre-line">{dasar}</span>
							</li>
						{/each}
					</ol>
				{:else}
					<p class="text-sm text-gray-400 italic">Tidak ada dasar.</p>
				{/if}
			</div>
			<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
				<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
					Tujuan &amp; Waktu
				</h2>
				<dl class="space-y-3 text-sm">
					<div>
						<dt class="text-gray-500">Tujuan Daerah / Kota</dt>
						<dd class="font-medium text-gray-800">{spt.tujuan_daerah}</dd>
					</div>
					<div>
						<dt class="text-gray-500">Tempat / Alamat Tujuan</dt>
						<dd class="whitespace-pre-line text-gray-800">{spt.tempat_tujuan}</dd>
					</div>
					<div>
						<dt class="text-gray-500">Tanggal Pelaksanaan</dt>
						<dd class="font-medium text-gray-800">
							{formatRentangTanggalIndo(spt.tanggal_mulai, spt.tanggal_selesai)}
						</dd>
					</div>
				</dl>
			</div>
		</div>

		<div class="mb-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
				Uraian Untuk
			</h2>
			{#if daftarUntuk.length === 1}
				<p class="text-sm leading-relaxed text-gray-800">{daftarUntuk[0]}</p>
			{:else}
				<ol class="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-gray-800">
					{#each daftarUntuk as item, index (index)}
						<li>{item}</li>
					{/each}
				</ol>
			{/if}
		</div>

		<div class="mb-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
				Peserta ({spt.peserta.length})
			</h2>
			<ol class="space-y-3">
				{#each spt.peserta as peserta (peserta.id)}
					<li class="rounded-lg border border-gray-100 bg-gray-50 p-3 text-sm">
						<p class="font-medium text-gray-800">{peserta.urutan}. {peserta.nama}</p>
						<p class="mt-0.5 font-mono text-xs text-gray-500">NIP. {formatNIPIndo(peserta.nip)}</p>
						<p class="mt-0.5 text-xs text-gray-600">{peserta.jabatan || '-'}</p>
						{#if peserta.pangkat_golongan}
							<p class="mt-0.5 text-xs text-gray-500">{peserta.pangkat_golongan}</p>
						{/if}
					</li>
				{/each}
			</ol>
		</div>

		<div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
			<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
				<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
					Penandatangan
				</h2>
				<dl class="space-y-2 text-sm">
					<div class="flex justify-between gap-3">
						<dt class="text-gray-500">Ditetapkan di</dt>
						<dd class="text-right font-medium text-gray-800">{spt.ditetapkan_di || '-'}</dd>
					</div>
					<div class="flex justify-between gap-3">
						<dt class="text-gray-500">Label Jabatan</dt>
						<dd class="text-right font-medium text-gray-800">{spt.penandatangan_label || '-'}</dd>
					</div>
					<div class="flex justify-between gap-3">
						<dt class="text-gray-500">Nama</dt>
						<dd class="text-right font-medium text-gray-800">{spt.penandatangan_nama || '-'}</dd>
					</div>
					<div class="flex justify-between gap-3">
						<dt class="text-gray-500">Pangkat / Golongan</dt>
						<dd class="text-right font-medium text-gray-800">{spt.penandatangan_pangkat || '-'}</dd>
					</div>
					<div class="flex justify-between gap-3">
						<dt class="text-gray-500">NIP</dt>
						<dd class="text-right font-mono text-gray-800">
							{spt.penandatangan_nip ? formatNIPIndo(spt.penandatangan_nip) : '-'}
						</dd>
					</div>
				</dl>
			</div>
			{#if !spt.tanpa_paraf_hierarki}
				<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
					<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
						Paraf Hierarki
					</h2>
					{#if spt.paraf_hierarki.length > 0}
						<ol class="space-y-2 text-sm text-gray-800">
							{#each spt.paraf_hierarki as jabatan, index (index)}
								<li class="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2">{jabatan}</li>
							{/each}
						</ol>
					{:else}
						<p class="text-sm text-gray-400 italic">Tidak ada paraf hierarki.</p>
					{/if}
				</div>
			{/if}
		</div>
	{/if}
</div>

<Modal
	isOpen={generateOpen}
	title="Buat SPPD dari SPT"
	onClose={() => (generateOpen = false)}
	maxWidth="max-w-2xl"
>
	<form onsubmit={submitGenerateSppd} class="space-y-4">
		{#if generateError}
			<div class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
				{generateError}
			</div>
		{/if}
		{#if generateLoading}
			<p class="text-sm text-gray-500">Memeriksa SPPD aktif peserta...</p>
		{:else}
			<div>
				<p class="mb-2 text-sm font-medium text-gray-700">Checklist Peserta</p>
				<ul class="max-h-56 space-y-2 overflow-y-auto rounded-lg border border-gray-100 p-3">
					{#each spt.peserta as peserta (peserta.id)}
						{@const pid = peserta.pegawai_id}
						{@const sudahAda = typeof pid === 'number' && existingSppdPegawai.includes(pid)}
						{@const disabled = !pid || sudahAda}
						<li class="flex items-start gap-3 text-sm">
							<input
								type="checkbox"
								checked={typeof pid === 'number' && selectedPegawai.includes(pid)}
								{disabled}
								onchange={() => typeof pid === 'number' && toggleGeneratePegawai(pid)}
								id={`sppd_peserta_${peserta.id}`}
								class="mt-1 h-4 w-4 rounded border-gray-300"
							/>
							<label
								for={`sppd_peserta_${peserta.id}`}
								class={disabled ? 'text-gray-400' : 'text-gray-700'}
							>
								<span class="font-medium">{peserta.urutan}. {peserta.nama}</span>
								<span class="ml-1 font-mono text-xs text-gray-400">
									{peserta.nip}
								</span>
								{#if sudahAda}
									<span class="ml-1 text-xs font-medium text-amber-700">
										(SPPD aktif sudah ada)
									</span>
								{:else if !pid}
									<span class="ml-1 text-xs text-red-600">(data pegawai tidak tersedia)</span>
								{/if}
							</label>
						</li>
					{/each}
				</ul>
			</div>
			<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
				<div>
					<label for="gen_sppd_tanggal" class="mb-1 block text-sm font-medium text-gray-700">
						Tanggal Dikeluarkan
					</label>
					<input
						id="gen_sppd_tanggal"
						type="date"
						bind:value={generateForm.tanggal_dikeluarkan}
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="gen_sppd_perihal" class="mb-1 block text-sm font-medium text-gray-700">
						Perihal
					</label>
					<input
						id="gen_sppd_perihal"
						type="text"
						bind:value={generateForm.perihal}
						maxlength="5000"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="gen_sppd_alat_angkut" class="mb-1 block text-sm font-medium text-gray-700">
						Alat Angkut
					</label>
					<input
						id="gen_sppd_alat_angkut"
						type="text"
						bind:value={generateForm.alat_angkut}
						maxlength="200"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="gen_sppd_tingkat_biaya" class="mb-1 block text-sm font-medium text-gray-700">
						Tingkat Biaya
					</label>
					<input
						id="gen_sppd_tingkat_biaya"
						type="text"
						bind:value={generateForm.tingkat_biaya}
						maxlength="200"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label
						for="gen_sppd_tempat_berangkat"
						class="mb-1 block text-sm font-medium text-gray-700"
					>
						Tempat Berangkat
					</label>
					<input
						id="gen_sppd_tempat_berangkat"
						type="text"
						bind:value={generateForm.tempat_berangkat}
						maxlength="255"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="gen_sppd_pembebanan" class="mb-1 block text-sm font-medium text-gray-700">
						Pembebanan SKPD
					</label>
					<input
						id="gen_sppd_pembebanan"
						type="text"
						bind:value={generateForm.pembebanan_skpd}
						maxlength="2000"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="gen_sppd_kode_sub" class="mb-1 block text-sm font-medium text-gray-700">
						Kode Sub Kegiatan
					</label>
					<input
						id="gen_sppd_kode_sub"
						type="text"
						bind:value={generateForm.kode_sub_kegiatan}
						maxlength="100"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="gen_sppd_kode_rekening" class="mb-1 block text-sm font-medium text-gray-700">
						Kode Rekening
					</label>
					<input
						id="gen_sppd_kode_rekening"
						type="text"
						bind:value={generateForm.kode_rekening}
						maxlength="100"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
			</div>
		{/if}
		<div class="flex justify-end gap-3 border-t border-gray-100 pt-4">
			<button
				type="button"
				onclick={() => (generateOpen = false)}
				disabled={generateSubmitting}
				class="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
			>
				Batal
			</button>
			<button
				type="submit"
				disabled={generateSubmitting || generateLoading}
				class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
			>
				{generateSubmitting ? 'Memproses...' : 'Buat SPPD'}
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

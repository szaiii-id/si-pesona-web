<script lang="ts">
	import { goto } from '$app/navigation';
	import type { PageData } from './$types';
	import { pengajuanCutiService } from '$lib/services/pengajuanCutiService';
	import { apiClient, triggerDownload } from '$lib/api/client';
	import { lampiranCutiService } from '$lib/services/lampiranCutiService';
	import { confirmDialog } from '$lib/stores/confirm.svelte';
	import { user } from '$lib/stores/authStore';
	import type { LampiranCuti } from '$lib/types/cuti_form';

	let { data }: { data: PageData } = $props();

	let cuti = $state(data.cuti);
	let schema = $derived(data.schema);
	let dataKhususFields = $derived(
		(schema?.fields ?? [])
			.map((field) => ({ ...field, value: (cuti.data_tambahan?.[field.key] ?? '').trim() }))
			.filter((field) => field.value !== '')
	);
	let isDeleting = $state(false);
	let isCetakSurat = $state(false);
	let isCetakFormulir = $state(false);
	let errorMessage = $state<string | null>(null);
	let actionLoading = $state(false);
	const isOperator = $derived($user?.role === 'admin' || $user?.role === 'operator');
	const isPegawai = $derived($user?.role === 'pegawai');

	function formatTanggal(tgl: string): string {
		if (!tgl) return '-';
		const d = new Date(tgl);
		return d.toLocaleDateString('id-ID', {
			day: 'numeric',
			month: 'long',
			year: 'numeric'
		});
	}

	async function handleSubmitDraft() {
		errorMessage = null;
		try {
			const alasan =
				window
					.prompt('Catatan internal (wajib untuk backdate):', cuti.alasan_audit ?? '')
					?.trim() ?? '';
			cuti = await pengajuanCutiService.submit(cuti.id, alasan);
		} catch (err: any) {
			errorMessage = err.message || 'Gagal mengajukan cuti.';
		}
	}

	async function handlePublish() {
		if (actionLoading) return;
		actionLoading = true;
		errorMessage = null;
		try {
			const nomor =
				window.prompt('Nomor urut manual (kosongkan untuk otomatis):', '')?.trim() ?? '';
			const alasan =
				window
					.prompt('Catatan internal (wajib untuk backdate):', cuti.alasan_audit ?? '')
					?.trim() ?? '';
			cuti = await pengajuanCutiService.publish(cuti.id, {
				nomor_urut: nomor || undefined,
				alasan_audit: alasan
			});
		} catch (err: any) {
			errorMessage = err.message || 'Gagal menerbitkan cuti.';
		} finally {
			actionLoading = false;
		}
	}

	async function handleReturnDraft() {
		errorMessage = null;
		try {
			const catatan = window.prompt('Catatan revisi wajib:', '')?.trim() ?? '';
			if (!catatan) return;
			cuti = await pengajuanCutiService.returnToDraft(cuti.id, catatan);
		} catch (err: any) {
			errorMessage = err.message || 'Gagal mengembalikan draft cuti.';
		}
	}

	async function handleCancel() {
		if (actionLoading) return;
		const alasan = window.prompt('Alasan pembatalan wajib:')?.trim() ?? '';
		if (!alasan) return;
		actionLoading = true;
		errorMessage = null;
		try {
			cuti = await pengajuanCutiService.cancel(cuti.id, alasan);
		} catch (err: any) {
			errorMessage = err.message || 'Gagal membatalkan cuti.';
		} finally {
			actionLoading = false;
		}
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
	// CETAK / UNDUH DOKUMEN (WORD / PDF)
	// ==========================================
	async function handleCetakSurat(format: 'docx' | 'pdf' = 'docx') {
		if (isCetakSurat) return;
		isCetakSurat = true;
		errorMessage = null;

		try {
			const { blob, filename } = await apiClient.download(
				`/cuti/${cuti.id}/cetak-surat?format=${format}`
			);
			triggerDownload(blob, filename || `surat_izin_cuti_${namaFileFallback()}.${format}`);
		} catch (err: any) {
			errorMessage = err.message || 'Gagal cetak surat.';
		} finally {
			isCetakSurat = false;
		}
	}

	function namaFileFallback(): string {
		const nama = (cuti.nama_pegawai || String(cuti.id))
			.toLowerCase()
			.normalize('NFD')
			.replace(/[^a-z0-9]+/g, '_')
			.replace(/^_+|_+$/g, '');
		return nama || String(cuti.id);
	}

	function formatUkuran(bytes: number): string {
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
		return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
	}

	function labelLampiran(kategori: string): string {
		return schema?.attachments.find((a) => a.kategori === kategori)?.label ?? kategori;
	}

	function tampilkanNilaiField(field: {
		type: string;
		value: string;
		options?: { value: string; label: string }[];
	}): string {
		if (field.type === 'date') return formatTanggal(field.value);
		if (field.type === 'select') {
			return field.options?.find((o) => o.value === field.value)?.label ?? field.value;
		}
		return field.value;
	}

	async function handleDownloadLampiran(item: LampiranCuti) {
		errorMessage = null;
		try {
			const { blob, filename } = await lampiranCutiService.download(cuti.id, item.id);
			triggerDownload(blob, filename || item.nama_asli);
		} catch (err: any) {
			errorMessage = err.message || 'Gagal mengunduh lampiran.';
		}
	}

	async function handleDeleteLampiran(item: LampiranCuti) {
		const ok = await confirmDialog.show('Hapus Lampiran', `Hapus lampiran "${item.nama_asli}"?`);
		if (!ok) return;
		errorMessage = null;
		try {
			await lampiranCutiService.delete(cuti.id, item.id);
			cuti = {
				...cuti,
				lampiran: (cuti.lampiran ?? []).filter((l) => l.id !== item.id)
			};
		} catch (err: any) {
			errorMessage = err.message || 'Gagal menghapus lampiran.';
		}
	}

	async function handleCetakFormulir(format: 'docx' | 'pdf' = 'docx') {
		if (isCetakFormulir) return;
		isCetakFormulir = true;
		errorMessage = null;

		try {
			const { blob, filename } = await apiClient.download(
				`/cuti/${cuti.id}/cetak-formulir?format=${format}`
			);
			triggerDownload(blob, filename || `formulir_permintaan_cuti_${namaFileFallback()}.${format}`);
		} catch (err: any) {
			errorMessage = err.message || 'Gagal cetak formulir.';
		} finally {
			isCetakFormulir = false;
		}
	}
</script>

<div class="mx-auto max-w-4xl p-4 md:p-6">
	<!-- Header -->
	<!-- ✅ relative z-10: cegah heading tenggelam di bawah backdrop drawer mobile -->
	<div class="relative z-10 mb-6">
		<a href="/cuti" class="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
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
			Kembali ke Daftar Cuti
		</a>
		<!-- ✅ data-testid: selector stabil, konsisten dengan pola codebase -->
		<h1 data-testid="cuti-detail-heading" class="mt-2 text-2xl font-bold text-gray-800">
			Detail Pengajuan Cuti
		</h1>
	</div>

	{#if errorMessage}
		<div class="mb-6 rounded-r-md border-l-4 border-red-500 bg-red-50 p-4">
			<p class="text-sm text-red-700">{errorMessage}</p>
		</div>
	{/if}

	{#if cuti.alasan_audit || cuti.submitted_at || cuti.published_at || cuti.catatan_revisi}
		<div
			class="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600"
			data-testid="cuti-audit-panel"
		>
			<p class="font-semibold text-slate-700">Catatan internal (tidak tercetak)</p>
			{#if cuti.submitted_at}<span class="mr-2">Diajukan: {cuti.submitted_at}</span>{/if}
			{#if cuti.published_at}<span>Dipublikasikan: {cuti.published_at}</span>{/if}
			{#if cuti.alasan_audit}<p class="mt-1">Alasan: {cuti.alasan_audit}</p>{/if}
			{#if cuti.catatan_revisi}<p class="mt-1">Revisi: {cuti.catatan_revisi}</p>{/if}
		</div>
	{/if}

	<!-- Data Pegawai -->
	<div class="mb-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
		<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">Data Pegawai</h2>
		<div class="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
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
	<div class="mb-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
		<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">Data Cuti</h2>
		<div class="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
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
				<span class="text-right font-medium text-gray-800">{cuti.alasan}</span>
			</div>
			<div class="flex justify-between">
				<span class="text-gray-500">Durasi</span>
				<span class="font-medium text-gray-800">
					{cuti.durasi_label || `${cuti.jumlah_hari_kerja} hari kerja`}
				</span>
			</div>
			<div class="flex justify-between sm:col-span-2">
				<span class="text-gray-500">Periode</span>
				<span class="font-medium text-gray-800">
					{formatTanggal(cuti.tanggal_mulai)} – {formatTanggal(cuti.tanggal_selesai)}
				</span>
			</div>
		</div>
	</div>

	<!-- Surat -->
	<div class="mb-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
		<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">Surat</h2>
		<div class="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
			<div class="flex justify-between gap-4 sm:col-span-2">
				<span class="text-gray-500">Nomor Surat</span>
				<span
					data-testid="nomor-surat-lengkap"
					class="text-right font-mono font-medium text-gray-800"
				>
					{cuti.nomor_surat_lengkap || '-'}
				</span>
			</div>
			<div class="flex justify-between gap-4">
				<span class="text-gray-500">Kode Klasifikasi</span>
				<span class="font-medium text-gray-800">{cuti.kode_klasifikasi_surat || '-'}</span>
			</div>
			<div class="flex justify-between gap-4">
				<span class="text-gray-500">Nomor Surat Keluar</span>
				<span class="font-medium text-gray-800">{cuti.nomor_surat_keluar || '-'}</span>
			</div>
			<div class="flex justify-between gap-4">
				<span class="text-gray-500">Nama Instansi</span>
				<span class="font-medium text-gray-800">{cuti.nama_instansi || '-'}</span>
			</div>
			<div class="flex justify-between gap-4">
				<span class="text-gray-500">Tahun Surat</span>
				<span class="font-medium text-gray-800">{cuti.tahun_surat || '-'}</span>
			</div>
			<div class="flex justify-between gap-4">
				<span class="text-gray-500">Tanggal Surat</span>
				<span class="font-medium text-gray-800">{formatTanggal(cuti.tanggal_surat)}</span>
			</div>
		</div>
	</div>

	<!-- Rincian Hari -->
	{#if cuti.tanggal_libur.length > 0}
		<div class="mb-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
				Rincian Hari Libur
			</h2>
			<div class="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
				{#each cuti.tanggal_libur as l}
					<div class="flex justify-between py-1">
						<span class="font-mono text-gray-700">{l.tanggal}</span>
						<span class="text-gray-500">{l.keterangan || '-'}</span>
					</div>
				{/each}
			</div>
		</div>
	{/if}

	<!-- Data Khusus Jenis Cuti -->
	{#if dataKhususFields.length > 0}
		<div class="mb-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
				Data Khusus {cuti.nama_jenis_cuti}
			</h2>
			<div class="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
				{#each dataKhususFields as field (field.key)}
					<div class="flex justify-between gap-4">
						<span class="text-gray-500">{field.label}</span>
						<span class="text-right font-medium text-gray-800">
							{tampilkanNilaiField(field)}
						</span>
					</div>
				{/each}
			</div>
		</div>
	{/if}

	<!-- Lampiran -->
	{#if (cuti.lampiran ?? []).length > 0}
		<div class="mb-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">Lampiran</h2>
			<ul class="divide-y divide-gray-100">
				{#each cuti.lampiran ?? [] as item (item.id)}
					<li class="flex flex-wrap items-center justify-between gap-3 py-2">
						<div>
							<p class="text-sm font-medium text-gray-800">{item.nama_asli}</p>
							<p class="text-xs text-gray-500">
								{labelLampiran(item.kategori)} · {formatUkuran(item.ukuran)}
							</p>
						</div>
						<div class="flex gap-2">
							<button
								type="button"
								onclick={() => handleDownloadLampiran(item)}
								class="rounded-md bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
							>
								Unduh
							</button>
							<button
								type="button"
								onclick={() => handleDeleteLampiran(item)}
								class="rounded-md bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
							>
								Hapus
							</button>
						</div>
					</li>
				{/each}
			</ul>
		</div>
	{/if}

	<!-- Catatan Kuota -->
	<div class="mb-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
		<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">Catatan Kuota</h2>

		<div class="overflow-x-auto">
			<table class="w-full border-collapse text-sm">
				<thead>
					<tr class="border-b border-gray-200 bg-gray-50">
						<th
							class="w-12 px-3 py-2 text-left text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>No</th
						>
						<th
							class="px-3 py-2 text-left text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Jenis Cuti</th
						>
						<th
							class="w-24 px-3 py-2 text-left text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Tahun</th
						>
						<th
							class="w-20 px-3 py-2 text-right text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Sisa</th
						>
						<th
							class="px-3 py-2 text-left text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Keterangan</th
						>
					</tr>
				</thead>
				<tbody class="divide-y divide-gray-100">
					<!-- N-2 -->
					<tr>
						<td class="px-3 py-2 text-gray-500">1</td>
						<td class="px-3 py-2 font-medium text-gray-700">{cuti.nama_jenis_cuti}</td>
						<td class="px-3 py-2 font-mono text-gray-700">N - 2</td>
						<td class="px-3 py-2 text-right font-semibold text-gray-800">{cuti.sisa_n2}</td>
						<td class="px-3 py-2 text-gray-600">{cuti.carry_n2}</td>
					</tr>

					<!-- N-1 -->
					<tr>
						<td class="px-3 py-2"></td>
						<td class="px-3 py-2"></td>
						<td class="px-3 py-2 font-mono text-gray-700">N - 1</td>
						<td class="px-3 py-2 text-right font-semibold text-gray-800">{cuti.sisa_n1}</td>
						<td class="px-3 py-2 text-gray-600">{cuti.carry_n1}</td>
					</tr>

					<!-- N -->
					<tr>
						<td class="px-3 py-2"></td>
						<td class="px-3 py-2"></td>
						<td class="px-3 py-2 font-mono text-gray-700">N</td>
						<td class="px-3 py-2 text-right font-semibold text-gray-800">{cuti.sisa_n}</td>
						<td class="px-3 py-2 font-mono text-xs text-gray-700">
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
		class="sticky bottom-0 z-20 -mx-4 flex flex-wrap justify-end gap-3 border-t border-gray-100 bg-white/95 px-4 pt-3 pb-2 backdrop-blur-sm md:static md:mx-0 md:border-t-0 md:bg-transparent md:px-0 md:pt-0 md:pb-0 md:backdrop-blur-none"
	>
		<!-- CETAK SURAT — WORD -->
		<button
			data-testid="btn-cetak-surat"
			onclick={() => handleCetakSurat('docx')}
			disabled={isCetakSurat}
			class="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-700 disabled:opacity-50"
		>
			{#if isCetakSurat}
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
						d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
					></path>
				</svg>
				Memproses...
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
				Cetak Surat (Word)
			{/if}
		</button>
		<button
			data-testid="btn-cetak-surat-pdf"
			onclick={() => handleCetakSurat('pdf')}
			disabled={isCetakSurat}
			class="rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 disabled:opacity-50"
		>
			PDF Surat
		</button>

		<!-- CETAK FORMULIR — WORD -->
		<button
			data-testid="btn-cetak-formulir"
			onclick={() => handleCetakFormulir('docx')}
			disabled={isCetakFormulir}
			class="flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-purple-700 disabled:opacity-50"
		>
			{#if isCetakFormulir}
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
						d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
					></path>
				</svg>
				Memproses...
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
						d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
					/>
				</svg>
				Cetak Formulir (Word)
			{/if}
		</button>
		<button
			data-testid="btn-cetak-formulir-pdf"
			onclick={() => handleCetakFormulir('pdf')}
			disabled={isCetakFormulir}
			class="rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 disabled:opacity-50"
		>
			PDF Formulir
		</button>

		{#if isPegawai && cuti.status === 'draft' && !cuti.submitted_at}
			<button
				type="button"
				onclick={handleSubmitDraft}
				class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white"
			>
				Ajukan ke TU
			</button>
		{/if}
		{#if isOperator && cuti.status === 'draft'}
			<button
				type="button"
				onclick={handlePublish}
				disabled={actionLoading}
				class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
			>
				Terbitkan
			</button>
			{#if cuti.submitted_at}
				<button
					type="button"
					onclick={handleReturnDraft}
					class="rounded-lg bg-amber-50 px-4 py-2 text-sm font-medium text-amber-700 hover:bg-amber-100"
				>
					Kembalikan ke Draft
				</button>
			{/if}
		{/if}
		{#if isOperator && cuti.status === 'aktif'}
			<button
				type="button"
				onclick={handleCancel}
				disabled={actionLoading}
				class="rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-700 disabled:opacity-50"
			>
				Batalkan
			</button>
		{/if}
		{#if cuti.status === 'draft' && !cuti.submitted_at}
			<a
				href={`/cuti/${cuti.id}/edit`}
				class="rounded-lg bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-100"
			>
				Edit
			</a>
			<button
				onclick={handleDelete}
				disabled={isDeleting}
				class="rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 disabled:opacity-50"
			>
				{isDeleting ? 'Menghapus...' : 'Hapus'}
			</button>
		{/if}
	</div>
</div>

<script lang="ts">
	import { goto } from '$app/navigation';
	import type { PageData } from './$types';
	import { pengajuanCutiService } from '$lib/services/pengajuanCutiService';
	import { apiClient, triggerDownload } from '$lib/api/client';
	import { confirmDialog } from '$lib/stores/confirm.svelte';

	let { data }: { data: PageData } = $props();

	let cuti = $state(data.cuti);
	let isDeleting = $state(false);
	let isCetakSurat = $state(false);
	let isCetakFormulir = $state(false);
	let errorMessage = $state<string | null>(null);

	function formatTanggal(tgl: string): string {
		if (!tgl) return '-';
		const d = new Date(tgl);
		return d.toLocaleDateString('id-ID', {
			day: 'numeric',
			month: 'long',
			year: 'numeric'
		});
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
				<span class="text-gray-500">Jumlah Hari</span>
				<span class="font-medium text-gray-800">{cuti.jumlah_hari_kerja} hari kerja</span>
			</div>
			<div class="flex justify-between sm:col-span-2">
				<span class="text-gray-500">Periode</span>
				<span class="font-medium text-gray-800">
					{formatTanggal(cuti.tanggal_mulai)} – {formatTanggal(cuti.tanggal_selesai)}
				</span>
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
	</div>
</div>

<script lang="ts">
	import { nomorSuratService } from '$lib/services/nomorSuratService';
	import type { NextNomorSurat } from '$lib/types/nomorSurat';
	import KlasifikasiPicker from '$lib/components/kode-klasifikasi/KlasifikasiPicker.svelte';

	interface Props {
		kode_klasifikasi_surat?: string;
		tahun_surat?: string;
		nama_instansi?: string;
		tanggal_surat?: string;
		onKodeChange?: () => void;
	}

	let {
		kode_klasifikasi_surat = $bindable(''),
		tahun_surat = $bindable(''),
		nama_instansi = '',
		tanggal_surat = $bindable(''),
		onKodeChange
	}: Props = $props();

	let nextNomor = $state<NextNomorSurat | null>(null);
	let loadingNext = $state(false);
	let nextError = $state('');
	let nextSeq = 0;

	let tahunDerived = $derived((tanggal_surat ?? '').slice(0, 4));

	$effect(() => {
		if (tahunDerived && tahunDerived !== tahun_surat) tahun_surat = tahunDerived;
	});

	$effect(() => {
		const tanggal = (tanggal_surat ?? '').trim();
		if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
			nextNomor = null;
			loadingNext = false;
			nextError = '';
			return;
		}
		const seq = ++nextSeq;
		loadingNext = true;
		nextError = '';
		nomorSuratService
			.nextNumber('surat_keluar', tanggal)
			.then((res) => {
				if (seq !== nextSeq) return;
				nextNomor = res;
			})
			.catch(() => {
				if (seq !== nextSeq) return;
				nextNomor = null;
				nextError = 'Pratinjau nomor otomatis belum tersedia.';
			})
			.finally(() => {
				if (seq === nextSeq) loadingNext = false;
			});
	});

	let autoMode = $derived(nextNomor?.mode_penomoran === 'auto');
	let previewNomor = $derived.by(() => {
		if (!autoMode || !nextNomor?.nomor_lengkap) return '';
		const kode = (kode_klasifikasi_surat ?? '').trim();
		if (!kode) return nextNomor.nomor_lengkap;
		const parts = nextNomor.nomor_lengkap.split('/');
		if (parts.length > 1 && /^\d{3}(\.\d+)*$/.test(parts[0].trim())) {
			parts[0] = kode;
			return parts.join('/');
		}
		return nextNomor.nomor_lengkap;
	});
</script>

<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
	<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">Surat</h2>

	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
		<div>
			<label for="kode_klasifikasi_surat" class="mb-1 block text-sm font-medium text-gray-700">
				Kode Klasifikasi Surat
			</label>
			<KlasifikasiPicker
				id="kode_klasifikasi_surat"
				bind:value={kode_klasifikasi_surat}
				onchange={() => onKodeChange?.()}
				placeholder="Pilih kode klasifikasi surat cuti..."
			/>
			<p class="mt-1 text-xs text-gray-500">
				Default mengikuti jenis cuti (800.1.11.2–800.1.11.7).
			</p>
		</div>

		<div>
			<label for="nama_instansi" class="mb-1 block text-sm font-medium text-gray-700">
				Nama Instansi
			</label>
			<input
				id="nama_instansi"
				type="text"
				value={nama_instansi}
				readonly
				class="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-600 focus:outline-none"
			/>
			<p class="mt-1 text-xs text-gray-500">Diambil otomatis dari Pengaturan Instansi.</p>
		</div>

		<div>
			<label for="tahun_surat" class="mb-1 block text-sm font-medium text-gray-700">
				Tahun Surat
			</label>
			<input
				id="tahun_surat"
				type="text"
				value={tahunDerived}
				readonly
				class="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-600 focus:outline-none"
			/>
			<p class="mt-1 text-xs text-gray-500">Mengikuti tanggal surat.</p>
		</div>

		<div>
			<label for="tanggal_surat" class="mb-1 block text-sm font-medium text-gray-700">
				Tanggal Surat <span class="text-red-500">*</span>
			</label>
			<input
				id="tanggal_surat"
				type="date"
				bind:value={tanggal_surat}
				required
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			/>
		</div>

		<div class="sm:col-span-2">
			<p class="mb-1 block text-sm font-medium text-gray-700">Pratinjau Nomor Surat</p>
			<div
				data-testid="preview-nomor-surat"
				class="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 font-mono text-sm break-all text-blue-800"
			>
				{previewNomor || '—'}
			</div>
			{#if loadingNext}
				<p class="mt-1 text-xs text-gray-500">Memuat pratinjau nomor otomatis...</p>
			{:else if autoMode && nextNomor?.nomor_lengkap}
				<p data-testid="auto-next-nomor" class="mt-1 text-xs text-emerald-700">
					Nomor otomatis berikutnya dari buku Surat Keluar: {previewNomor}
				</p>
			{:else if nextError}
				<p class="mt-1 text-xs text-amber-700">{nextError}</p>
			{:else if nextNomor?.mode_penomoran === 'manual'}
				<p class="mt-1 text-xs text-amber-700">
					Buku Surat Keluar sedang memakai mode manual; nomor urut diminta saat dokumen diterbitkan.
				</p>
			{/if}
		</div>
	</div>
</div>

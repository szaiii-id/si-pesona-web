<script lang="ts">
	import { nomorSuratService } from '$lib/services/nomorSuratService';
	import { formatNomorUrut } from '$lib/utils/nomorSurat';
	import type { NextNomorSurat } from '$lib/types/nomorSurat';

	interface Props {
		kode_klasifikasi_surat?: string;
		nomor_surat_keluar?: string;
		tahun_surat?: string;
		nama_instansi?: string;
		tanggal_surat?: string;
		preview?: string;
	}

	let {
		kode_klasifikasi_surat = $bindable(''),
		nomor_surat_keluar = $bindable(''),
		tahun_surat = $bindable(''),
		nama_instansi = '',
		tanggal_surat = $bindable(''),
		preview = ''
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

	let manualNumber = $derived(nomor_surat_keluar.trim() !== '');
	let autoMode = $derived(!manualNumber && nextNomor?.mode_penomoran === 'auto');
	let manualDisplay = $derived(
		manualNumber && /^\d+$/.test(nomor_surat_keluar.trim())
			? formatNomorUrut(nomor_surat_keluar)
			: preview
	);
	let previewNomor = $derived(
		manualNumber
			? manualDisplay
			: autoMode && nextNomor?.nomor_lengkap
				? nextNomor.nomor_lengkap
				: preview
	);
</script>

<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
	<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">Surat</h2>

	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
		<div>
			<label for="kode_klasifikasi_surat" class="mb-1 block text-sm font-medium text-gray-700">
				Kode Klasifikasi Surat
			</label>
			<input
				id="kode_klasifikasi_surat"
				type="text"
				bind:value={kode_klasifikasi_surat}
				maxlength="100"
				placeholder="cth: 800.1.11.4"
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			/>
			<p class="mt-1 text-xs text-gray-500">Default dari Pengaturan Instansi.</p>
		</div>

		<div>
			<label for="nomor_surat_keluar" class="mb-1 block text-sm font-medium text-gray-700">
				Nomor Surat Keluar
			</label>
			<input
				id="nomor_surat_keluar"
				type="text"
				bind:value={nomor_surat_keluar}
				maxlength="50"
				placeholder="cth: 1893"
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			/>
			<p class="mt-1 text-xs text-gray-500">
				Kosongkan untuk memakai nomor otomatis dari buku Surat Keluar, atau isi manual bila
				diperlukan.
			</p>
			{#if manualNumber}
				<button
					type="button"
					onclick={() => (nomor_surat_keluar = '')}
					class="mt-1 text-xs font-medium text-blue-600 hover:text-blue-700"
				>
					Kosongkan untuk nomor otomatis
				</button>
			{/if}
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
				{previewNomor}
			</div>
			{#if loadingNext && !manualNumber}
				<p class="mt-1 text-xs text-gray-500">Memuat pratinjau nomor otomatis...</p>
			{:else if autoMode && nextNomor?.nomor_lengkap}
				<p data-testid="auto-next-nomor" class="mt-1 text-xs text-emerald-700">
					Nomor otomatis berikutnya dari buku Surat Keluar: {nextNomor.nomor_lengkap}
				</p>
			{:else if nextError && !manualNumber}
				<p class="mt-1 text-xs text-amber-700">{nextError}</p>
			{:else if !manualNumber && nextNomor?.mode_penomoran === 'manual'}
				<p class="mt-1 text-xs text-amber-700">
					Buku Surat Keluar sedang memakai mode manual; isi nomor surat keluar secara manual.
				</p>
			{:else}
				<p class="mt-1 text-xs text-gray-500">
					Nomor lengkap dibentuk otomatis: kode klasifikasi / nomor surat keluar / nama instansi /
					tahun.
				</p>
			{/if}
		</div>
	</div>
</div>

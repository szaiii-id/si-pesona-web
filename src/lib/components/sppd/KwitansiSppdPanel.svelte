<script lang="ts">
	import { sppdService } from '$lib/services/sppdService';
	import { kwitansiService } from '$lib/services/kwitansiService';
	import type { RincianBiayaResponse } from '$lib/types/perjalananDinas';
	import type { Kwitansi } from '$lib/types/kwitansi';

	interface Props {
		sppdId: number;
		canMutate?: boolean;
	}

	let { sppdId, canMutate = false }: Props = $props();

	let rincian = $state<RincianBiayaResponse | null>(null);
	let kwitansi = $state<Kwitansi | null>(null);
	let loading = $state(false);
	let errorMessage = $state<string | null>(null);
	let initialized = $state(false);

	async function load() {
		loading = true;
		errorMessage = null;
		try {
			const r = await sppdService.getRincianBiaya(sppdId);
			rincian = r;
			if (r.kwitansi_id) {
				try {
					kwitansi = await kwitansiService.getById(r.kwitansi_id);
				} catch {
					kwitansi = null;
				}
			} else {
				kwitansi = null;
			}
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal memuat informasi kwitansi.';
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

	function formatRupiah(n: number): string {
		return `Rp ${new Intl.NumberFormat('id-ID').format(n)}`;
	}
</script>

<div class="space-y-4" data-testid="kwitansi-sppd-panel">
	{#if errorMessage}
		<div class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
			{errorMessage}
		</div>
	{/if}
	{#if loading}
		<p class="text-sm text-gray-500">Memuat data kwitansi...</p>
	{:else if rincian}
		<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<h3 class="mb-3 text-sm font-semibold tracking-wider text-gray-400 uppercase">
				Status Rincian Biaya
			</h3>
			<dl class="space-y-2 text-sm">
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">Status Rincian</dt>
					<dd class="font-medium text-gray-800">{rincian.status}</dd>
				</div>
				<div class="flex justify-between gap-3">
					<dt class="text-gray-500">Total Biaya</dt>
					<dd class="font-medium text-gray-800">{formatRupiah(rincian.total_biaya)}</dd>
				</div>
			</dl>
			{#if kwitansi}
				<div class="mt-4 rounded-lg border border-emerald-100 bg-emerald-50 p-4 text-sm">
					<p class="font-semibold text-emerald-800">Tertaut ke Kwitansi #{kwitansi.id}</p>
					<p class="mt-1 text-emerald-700">Status: {kwitansi.status}</p>
					<p class="text-emerald-700">No. BKU: {kwitansi.no_bku || '-'}</p>
					<p class="text-emerald-700">Tanggal BKU: {kwitansi.tanggal_bku || '-'}</p>
					<a
						href={`/kwitansi/${kwitansi.id}`}
						class="mt-2 inline-block font-medium text-emerald-800 underline"
					>
						Lihat Detail Kwitansi
					</a>
				</div>
			{:else}
				<div class="mt-4 rounded-lg border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800">
					<p>Rincian biaya belum tertaut ke kwitansi.</p>
					{#if canMutate && rincian.status === 'disetujui'}
						<a
							href={`/kwitansi/tambah?rincian_biaya_id=${rincian.id}`}
							class="mt-2 inline-block rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700"
						>
							Buat Kwitansi dari Rincian Ini
						</a>
					{:else if rincian.status !== 'disetujui'}
						<p class="mt-1 text-xs">
							Rincian biaya harus berstatus disetujui sebelum dibuat kwitansi.
						</p>
					{/if}
				</div>
			{/if}
		</div>
	{/if}
</div>

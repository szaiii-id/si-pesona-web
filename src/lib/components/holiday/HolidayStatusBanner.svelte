<script lang="ts">
	import { hariLiburService } from '$lib/services/hariLiburService';
	import { user } from '$lib/stores/authStore';
	import type { HariLiburStatus } from '$lib/types/hari_libur';

	let status = $state<HariLiburStatus | null>(null);
	let loading = $state(false);
	let syncing = $state(false);
	let error = $state<string | null>(null);

	let isOperator = $derived($user?.role === 'admin' || $user?.role === 'operator');
	let missingYears = $derived.by(() => {
		if (!status) return [] as number[];
		const years: number[] = [];
		if (status.jumlah_aktif_tahun_berjalan === 0) years.push(status.tahun_berjalan);
		if (status.jumlah_aktif_tahun_depan === 0) years.push(status.tahun_depan);
		return years;
	});
	let showBanner = $derived(
		status !== null && (missingYears.length > 0 || status.last_sync?.status === 'failed')
	);

	$effect(() => {
		if (!isOperator) {
			status = null;
			return;
		}
		void loadStatus();
	});

	async function loadStatus() {
		loading = true;
		try {
			status = await hariLiburService.status();
		} catch {
			// banner tidak menghalangi dashboard
		} finally {
			loading = false;
		}
	}

	async function handleSync() {
		if (syncing || !status?.sync_configured) return;
		syncing = true;
		error = null;
		try {
			const res = await hariLiburService.sync();
			if (res.status !== 'success') {
				error = res.pesan_error || 'Sinkronisasi hari libur gagal.';
			}
			await loadStatus();
		} catch (err: unknown) {
			error = err instanceof Error ? err.message : 'Gagal sinkronisasi hari libur.';
		} finally {
			syncing = false;
		}
	}
</script>

{#if isOperator && !loading && showBanner && status}
	<div
		role="alert"
		class="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
	>
		<div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
			<div>
				{#if missingYears.length > 0}
					<p class="font-semibold">
						Data hari libur tahun {missingYears.join(' dan ')} belum tersedia.
					</p>
					<p class="mt-1 text-amber-700">
						Perhitungan cuti dengan satuan hari kerja dapat keliru sampai data hari libur
						dilengkapi.
					</p>
				{:else if status.last_sync?.status === 'failed'}
					<p class="font-semibold">Sinkronisasi hari libur terakhir gagal.</p>
					{#if status.last_sync.pesan_error}
						<p class="mt-1 text-amber-700">{status.last_sync.pesan_error}</p>
					{/if}
				{/if}
				{#if error}
					<p class="mt-1 text-xs text-red-600">{error}</p>
				{/if}
			</div>
			<div class="flex shrink-0 flex-wrap items-center gap-2">
				{#if status.sync_configured}
					<button
						type="button"
						onclick={handleSync}
						disabled={syncing}
						class="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
					>
						{syncing ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}
					</button>
				{/if}
				<a
					href="/master-hari-libur"
					class="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
				>
					Kelola Hari Libur
				</a>
			</div>
		</div>
	</div>
{/if}

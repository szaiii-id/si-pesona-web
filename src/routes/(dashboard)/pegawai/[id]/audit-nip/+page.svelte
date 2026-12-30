<script lang="ts">
	import type { PageData } from './$types';
	import type { AuditNIP } from '$lib/types/audit_nip';

	let { data }: { data: PageData } = $props();

	let pegawai = $state(data.pegawai);
	let listAudit = $state<AuditNIP[]>(data.listAudit ?? []);
	let errorMessage = $state<string | null>(data.error ?? null);

	$effect(() => {
		if (pegawai?.id !== data.pegawai?.id) {
			pegawai = data.pegawai;
			listAudit = data.listAudit ?? [];
		}
		errorMessage = data.error ?? null;
	});

	// ==========================================
	// FORMAT TANGGAL & WAKTU
	// ==========================================
	function formatDateTime(iso: string): string {
		if (!iso) return '-';
		const d = new Date(iso);
		return d.toLocaleString('id-ID', {
			day: '2-digit',
			month: 'long',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}
</script>

<!-- ============================================ -->
<!-- CONTAINER UTAMA -->
<!-- ============================================ -->
<div class="mx-auto max-w-5xl p-4 md:p-6">
	<!-- Breadcrumb -->
	<div class="mb-4 flex flex-wrap items-center gap-2 text-sm">
		<a
			href="/pegawai"
			class="flex items-center gap-1 text-gray-500 transition-colors hover:text-gray-700"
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
			Pegawai
		</a>
		<span class="text-gray-300">/</span>
		<span class="max-w-[200px] truncate font-medium text-gray-700">
			{pegawai?.nama ?? 'Detail'}
		</span>
		<span class="text-gray-300">/</span>
		<span class="font-medium text-amber-600">Audit NIP</span>
	</div>

	<!-- Info Pegawai -->
	{#if pegawai}
		<div class="mb-6 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
			<div class="flex items-center gap-3">
				<!-- Avatar -->
				<div
					class="flex h-12 w-12 shrink-0 items-center justify-center
                            rounded-full bg-gradient-to-br from-amber-500 to-amber-700"
				>
					<span class="text-lg font-bold text-white">
						{pegawai.nama.charAt(0).toUpperCase()}
					</span>
				</div>

				<!-- Info -->
				<div class="min-w-0 flex-1">
					<h1 class="truncate text-base font-bold text-gray-800">
						{#if pegawai.gelar_depan}{pegawai.gelar_depan}
						{/if}
						{pegawai.nama}{#if pegawai.gelar_belakang}, {pegawai.gelar_belakang}{/if}
					</h1>
					<div class="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
						<span class="font-mono">{pegawai.nip}</span>
						<span
							class="inline-flex rounded-full bg-blue-100 px-2 py-0.5 font-medium text-blue-800"
						>
							{pegawai.status_pegawai || '-'}
						</span>
					</div>
				</div>
			</div>
		</div>
	{/if}

	<!-- Header -->
	<div class="mb-6">
		<h2 class="text-xl font-bold text-gray-800">Audit NIP</h2>
		<p class="mt-0.5 text-sm text-gray-500">
			Riwayat perubahan NIP pegawai — semua perubahan tercatat di sini
		</p>
	</div>

	<!-- Error Alert -->
	{#if errorMessage}
		<div
			class="mb-4 flex items-center justify-between rounded-r-md border-l-4 border-red-500 bg-red-50 p-3"
		>
			<p class="text-sm text-red-700">{errorMessage}</p>
			<button
				onclick={() => (errorMessage = null)}
				aria-label="Tutup error"
				class="text-red-500 hover:text-red-700"
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					class="h-4 w-4"
					fill="none"
					viewBox="0 0 24 24"
					stroke="currentColor"
				>
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						stroke-width="2"
						d="M6 18L18 6M6 6l12 12"
					/>
				</svg>
			</button>
		</div>
	{/if}

	<!-- Tabel Audit -->
	<div class="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
		<div class="overflow-x-auto">
			<table class="w-full min-w-[800px] border-collapse text-left">
				<thead>
					<tr class="border-b border-gray-100 bg-gray-50">
						<th class="w-12 px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>No.</th
						>
						<th class="px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Waktu</th
						>
						<th class="px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Diubah Oleh</th
						>
						<th class="px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>NIP Lama</th
						>
						<th class="px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>NIP Baru</th
						>
						<th class="px-4 py-3 text-xs font-semibold tracking-wider text-gray-500 uppercase"
							>Alasan</th
						>
					</tr>
				</thead>
				<tbody class="divide-y divide-gray-100">
					{#if listAudit.length === 0 && !errorMessage}
						<tr>
							<td colspan="6" class="py-10 text-center text-sm text-gray-400">
								Belum ada riwayat perubahan NIP untuk pegawai ini.
							</td>
						</tr>
					{:else}
						{#each listAudit as audit, index (audit.id)}
							<tr class="transition-colors hover:bg-gray-50">
								<td class="px-4 py-3 text-sm font-medium text-gray-500">{index + 1}</td>
								<td class="px-4 py-3 text-sm whitespace-nowrap text-gray-600">
									{formatDateTime(audit.created_at)}
								</td>
								<td class="px-4 py-3 text-sm font-medium text-gray-800">
									{audit.nama_pengubah || '-'}
								</td>
								<td class="px-4 py-3 font-mono text-sm text-gray-500 line-through">
									{audit.nip_lama}
								</td>
								<td class="px-4 py-3 font-mono text-sm font-semibold text-gray-800">
									{audit.nip_baru}
								</td>
								<td class="max-w-md px-4 py-3 text-sm text-gray-700">
									{audit.alasan}
								</td>
							</tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</div>
</div>

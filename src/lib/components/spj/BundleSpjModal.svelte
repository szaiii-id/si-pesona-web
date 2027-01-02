<script lang="ts">
	import Modal from '$lib/components/ui/Modal.svelte';
	import type { BundleSpjCheckResponse } from '$lib/types/bundleSpj';

	let {
		open = false,
		title = 'Bundel PDF SPJ',
		check = null,
		loading = false,
		downloading = false,
		error = '',
		onClose,
		onDownload
	}: {
		open: boolean;
		title?: string;
		check: BundleSpjCheckResponse | null;
		loading?: boolean;
		downloading?: boolean;
		error?: string;
		onClose: () => void;
		onDownload: () => void;
	} = $props();

	function statusClass(status: string): string {
		if (status === 'ok') return 'bg-emerald-100 text-emerald-700';
		if (status === 'warning') return 'bg-amber-100 text-amber-700';
		return 'bg-red-100 text-red-700';
	}

	function statusLabel(status: string): string {
		if (status === 'ok') return 'OK';
		if (status === 'warning') return 'Peringatan';
		return 'Kurang';
	}
</script>

<Modal isOpen={open} {title} {onClose} maxWidth="max-w-xl">
	<div class="space-y-4">
		{#if loading}
			<p class="text-sm text-gray-500">Memeriksa kelengkapan bundel SPJ...</p>
		{:else if check}
			<div
				class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-100 bg-gray-50 p-3 text-sm"
			>
				<div>
					<p class="font-semibold text-gray-800">{check.nomor || `#${check.id}`}</p>
					<p class="text-xs text-gray-500">{check.nama_file}</p>
				</div>
				<span
					class="rounded-full px-2.5 py-1 text-xs font-medium {check.siap
						? 'bg-emerald-100 text-emerald-700'
						: 'bg-red-100 text-red-700'}"
				>
					{check.siap ? 'Siap dibundel' : 'Belum lengkap'}
				</span>
			</div>

			<ul class="max-h-80 space-y-2 overflow-y-auto pr-1">
				{#each check.items as item (item.kode)}
					<li class="rounded-lg border border-gray-100 p-3 text-sm">
						<div class="flex items-start justify-between gap-2">
							<span class="font-medium text-gray-800">{item.label}</span>
							<span class="shrink-0 rounded-full px-2 py-0.5 text-xs {statusClass(item.status)}">
								{statusLabel(item.status)}
							</span>
						</div>
						{#if item.pesan}
							<p class="mt-1 text-xs text-gray-600">{item.pesan}</p>
						{/if}
					</li>
				{/each}
			</ul>

			{#if !check.siap}
				<p class="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
					Lengkapi item bertanda “Kurang” terlebih dahulu. Bundel resmi hanya dicetak jika semua
					syarat wajib terpenuhi.
				</p>
			{/if}
		{:else if !error}
			<p class="text-sm text-gray-500">Belum ada data pemeriksaan.</p>
		{/if}

		{#if error}
			<div class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
				{error}
			</div>
		{/if}

		<div class="flex justify-end gap-2 border-t border-gray-100 pt-4">
			<button
				type="button"
				onclick={onClose}
				disabled={downloading}
				class="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 disabled:opacity-50"
			>
				Tutup
			</button>
			<button
				type="button"
				onclick={onDownload}
				disabled={loading || downloading || !check?.siap}
				class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
			>
				{downloading ? 'Menyiapkan...' : 'Unduh Bundel PDF SPJ'}
			</button>
		</div>
	</div>
</Modal>

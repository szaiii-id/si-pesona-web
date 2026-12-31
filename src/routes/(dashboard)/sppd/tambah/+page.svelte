<script lang="ts">
	import { goto } from '$app/navigation';
	import SppdForm from '$lib/components/sppd/SppdForm.svelte';
	import type { Sppd } from '$lib/types/sppd';

	async function handleSaved(saved: Sppd) {
		await goto(`/sppd/${saved.id}`);
	}
</script>

<svelte:head>
	<title>Tambah SPPD — SI-PESONA</title>
</svelte:head>

<div class="mx-auto max-w-5xl p-4 md:p-6">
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
		<h1 class="mt-2 text-2xl font-bold text-gray-800">Tambah SPPD</h1>
		<p class="mt-1 text-sm text-gray-500">
			Lengkapi data Surat Perintah Perjalanan Dinas. Nomor dialokasikan otomatis.
		</p>
	</div>

	<SppdForm mode="tambah" onSaved={handleSaved} />
</div>

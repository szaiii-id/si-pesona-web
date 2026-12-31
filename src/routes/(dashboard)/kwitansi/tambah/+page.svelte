<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import KwitansiForm from '$lib/components/kwitansi/KwitansiForm.svelte';
	import type { Kwitansi } from '$lib/types/kwitansi';

	let initialRincianIds = $derived.by(() => {
		const raw = $page.url.searchParams.getAll('rincian_biaya_id');
		return raw
			.flatMap((v) => v.split(','))
			.map((v) => Number(v.trim()))
			.filter((v) => Number.isInteger(v) && v > 0);
	});

	async function handleSaved(saved: Kwitansi) {
		await goto(`/kwitansi/${saved.id}`);
	}
</script>

<svelte:head>
	<title>Tambah Kwitansi — SI-PESONA</title>
</svelte:head>

<div class="mx-auto max-w-5xl p-4 md:p-6">
	<div class="mb-6">
		<a href="/kwitansi" class="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
			>← Kembali ke Daftar Kwitansi</a
		>
		<h1 class="mt-2 text-2xl font-bold text-gray-800">Tambah Kwitansi</h1>
		<p class="mt-1 text-sm text-gray-500">
			Mendukung mode gabungan rincian biaya SPPD maupun input mandiri.
		</p>
	</div>
	<KwitansiForm mode="tambah" {initialRincianIds} onSaved={handleSaved} />
</div>

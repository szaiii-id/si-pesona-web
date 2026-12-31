<script lang="ts">
	import { goto } from '$app/navigation';
	import type { PageData } from './$types';
	import KwitansiForm from '$lib/components/kwitansi/KwitansiForm.svelte';
	import type { Kwitansi } from '$lib/types/kwitansi';

	let { data }: { data: PageData } = $props();

	async function handleSaved(saved: Kwitansi) {
		await goto(`/kwitansi/${saved.id}`);
	}
</script>

<svelte:head>
	<title>Edit Kwitansi — SI-PESONA</title>
</svelte:head>

<div class="mx-auto max-w-5xl p-4 md:p-6">
	<div class="mb-6">
		<a href={`/kwitansi/${data.kwitansi.id}`} class="text-sm text-gray-500 hover:text-gray-700"
			>← Kembali ke Detail Kwitansi</a
		>
		<h1 class="mt-2 text-2xl font-bold text-gray-800">Edit Kwitansi</h1>
	</div>
	<KwitansiForm mode="edit" initial={data.kwitansi} onSaved={handleSaved} />
</div>

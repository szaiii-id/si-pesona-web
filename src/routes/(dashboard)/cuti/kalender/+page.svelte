<script lang="ts">
	import type { PageData } from './$types';
	import CutiKalender from '$lib/components/cuti/CutiKalender.svelte';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Kalender Cuti — SI-PESONA</title>
</svelte:head>

{#if data.error}
	<div class="mx-auto max-w-7xl p-4 md:p-6">
		<div class="rounded-lg border-l-4 border-red-500 bg-red-50 p-4 text-sm text-red-700">
			{data.error}
		</div>
	</div>
{/if}

<CutiKalender satuanKerjaList={data.satuanKerjaList} jenisCutiList={data.jenisCutiList} />

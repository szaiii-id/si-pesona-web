<script lang="ts">
	import type { PageData } from './$types';
	import InformasiBoard from '$lib/components/informasi/InformasiBoard.svelte';

	let { data }: { data: PageData } = $props();
	let kategori = $derived(data.kategori);
</script>

<svelte:head>
	<title>{kategori === 'perpustakaan' ? 'Perpustakaan' : 'Papan Pengumuman'} — SI-PESONA</title>
</svelte:head>

{#key kategori}
	<InformasiBoard {kategori} />
{/key}

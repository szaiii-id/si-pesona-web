<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';

	onMount(() => {
		void goto('/penomoran-surat/nota_dinas', { replaceState: true });
	});
</script>

<p class="p-6 text-sm text-gray-500">Mengalihkan ke Penomoran Surat...</p>

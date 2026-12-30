<script lang="ts">
	import './layout.css';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import favicon from '$lib/assets/favicon.svg';
	import { authStore } from '$lib/stores/authStore';

	let { children } = $props();

	onMount(() => {
		const handleExpired = () => {
			authStore.clear();
			if (window.location.pathname !== '/login') {
				goto('/login?expired=1');
			}
		};
		window.addEventListener('si-pesona:session-expired', handleExpired);
		return () => window.removeEventListener('si-pesona:session-expired', handleExpired);
	});
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>
{@render children()}

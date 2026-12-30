<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { browser } from '$app/environment';
	import { get } from 'svelte/store';
	import { isAuthenticated, mustChangePassword } from '$lib/stores/authStore';

	let showLoginButton = $state(true);

	onMount(() => {
		if (!browser) return;

		if (get(isAuthenticated) && !get(mustChangePassword)) {
			// Sudah login & password sudah diganti → tampilkan tombol "Dashboard"
			showLoginButton = false;
		}
	});

	function handleCTA() {
		if (get(mustChangePassword)) {
			goto('/change-password');
		} else if (get(isAuthenticated)) {
			goto('/dashboard');
		} else {
			goto('/login');
		}
	}
</script>

<svelte:head>
	<title>SI-PESONA — Sistem Informasi Pelayanan & E-Office</title>
</svelte:head>

<!-- LANDING PAGE KAMU DI SINI -->
<!-- Struktur bebas: hero, fitur, CTA, footer, dll. -->

<div class="flex min-h-screen items-center justify-center bg-gray-100 px-4">
	<div class="w-full max-w-md rounded-lg bg-white p-8 text-center shadow-lg">
		<h1 class="mb-2 text-3xl font-bold text-blue-600">SI-PESONA</h1>
		<p class="mb-8 text-gray-600">Sistem Informasi Pelayanan & E-Office</p>

		{#if showLoginButton}
			<a
				href="/login"
				class="inline-flex items-center justify-center gap-2
                       rounded-lg bg-blue-600
                       px-6 py-2.5
                       font-medium text-white transition-colors
                       hover:bg-blue-700"
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					class="h-5 w-5"
					fill="none"
					viewBox="0 0 24 24"
					stroke="currentColor"
					stroke-width="2"
				>
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"
					/>
				</svg>
				Masuk ke Aplikasi
			</a>
		{:else}
			<button
				onclick={handleCTA}
				class="inline-flex items-center justify-center gap-2
                       rounded-lg bg-blue-600
                       px-6 py-2.5
                       font-medium text-white transition-colors
                       hover:bg-blue-700"
			>
				Buka Dashboard
			</button>
		{/if}

		<p class="mt-6 text-xs text-gray-400">© 2026 SI-PESONA</p>
	</div>
</div>

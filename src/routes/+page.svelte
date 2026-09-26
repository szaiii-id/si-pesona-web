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
    <div class="rounded-lg bg-white p-8 shadow-lg text-center max-w-md w-full">
        <h1 class="text-3xl font-bold text-blue-600 mb-2">SI-PESONA</h1>
        <p class="text-gray-600 mb-8">Sistem Informasi Pelayanan & E-Office</p>

        {#if showLoginButton}
            <a
                href="/login"
                class="inline-flex items-center justify-center gap-2
                       bg-blue-600 hover:bg-blue-700
                       text-white font-medium
                       px-6 py-2.5 rounded-lg
                       transition-colors"
            >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                </svg>
                Masuk ke Aplikasi
            </a>
        {:else}
            <button
                onclick={handleCTA}
                class="inline-flex items-center justify-center gap-2
                       bg-blue-600 hover:bg-blue-700
                       text-white font-medium
                       px-6 py-2.5 rounded-lg
                       transition-colors"
            >
                Buka Dashboard
            </button>
        {/if}

        <p class="text-xs text-gray-400 mt-6">
            © 2026 SI-PESONA
        </p>
    </div>
</div>
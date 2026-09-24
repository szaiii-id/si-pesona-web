<script lang="ts">
    import { goto } from '$app/navigation';
    import { onMount } from 'svelte';
    import { browser } from '$app/environment';
    import { getToken } from '$lib/stores/authStore';

    let { children } = $props();

    // ==========================================
    // AUTH GUARD (Redirect kalau sudah login)
    // ==========================================
    // Kalau user sudah punya token → langsung ke /dashboard.
    // Mencegah user yang sudah login melihat form login lagi.
    onMount(() => {
        if (!browser) return;

        const token = getToken();
        if (token) {
            goto('/dashboard');
        }
    });
</script>

{@render children()}
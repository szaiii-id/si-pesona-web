<script lang="ts">
    import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
    import Sidebar from '$lib/components/layout/Sidebar.svelte';
    import Topbar from '$lib/components/layout/Topbar.svelte';
    import { goto } from '$app/navigation';
    import { onMount } from 'svelte';
    import { browser } from '$app/environment';
    import { getToken } from '$lib/stores/authStore';

    let { children } = $props();

    onMount(() => {
        if (!browser) return;
        const token = getToken();
        if (!token) {
            goto('/login');
        }
    });
</script>

<div class="flex h-screen bg-gray-100 overflow-hidden">
    <Sidebar />

    <div class="flex-1 flex flex-col min-w-0 ml-80">
        <Topbar />

        <!-- Konten: bg-gray-100 (abu muda) -->
        <main class="flex-1 overflow-y-auto pt-24 px-6 pb-6">
            {@render children()}
        </main>
    </div>
</div>

<ConfirmDialog />
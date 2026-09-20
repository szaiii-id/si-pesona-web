<script lang="ts">
    import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
    let { children } = $props();
</script>

<!-- Struktur Layout Anda Sebelumnya (Sidebar, Navbar, dll) -->
<div class="app-layout">
    {@render children()}
</div>

<!-- Letakkan di paling bawah agar merender di lapisan paling atas -->
<ConfirmDialog />
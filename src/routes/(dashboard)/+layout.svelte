<script lang="ts">
    import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
    let { children } = $props();
</script>

<div class="app-layout">
    {@render children()}
</div>

<ConfirmDialog />
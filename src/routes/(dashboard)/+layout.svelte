<script lang="ts">
    import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
    import Sidebar from '$lib/components/layout/Sidebar.svelte';
    import Topbar from '$lib/components/layout/Topbar.svelte';

    let { children } = $props();
</script>

<div class="flex h-screen bg-gray-100 overflow-hidden">
    <Sidebar />

    <!--
        ✅ FIX: ml-80 HANYA di desktop (lg = ≥1024px).
        Di mobile/tablet, konten full-width karena Sidebar hidden/drawer.

        Sebelumnya: ml-80 SELALU aktif → konten terdorong 320px di mobile
        → heading & tombol terpotong di luar viewport 375px.
    -->
    <div class="flex-1 flex flex-col min-w-0 lg:ml-80">
        <Topbar />

        <!--
            ✅ FIX: pt-24 (96px) terlalu besar di mobile & bikin ruang sempit.
            Di mobile: pt-16 (64px) — sesuai tinggi Topbar mobile.
            Di desktop: pt-24 tetap (Topbar desktop lebih tinggi / fixed).
        -->
        <main class="flex-1 overflow-y-auto pt-16 md:pt-24 px-4 md:px-6 pb-4 md:pb-6">
            {@render children()}
        </main>
    </div>
</div>

<ConfirmDialog />
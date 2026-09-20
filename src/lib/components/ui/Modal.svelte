<script lang="ts">
    import { fade, scale } from 'svelte/transition';
    import type { Snippet } from 'svelte';

    // 1. Mendefinisikan kontrak Props (Data yang diterima dari luar)
    let {
        isOpen = false,
        title = '',
        onClose,
        children
    }: {
        isOpen: boolean;
        title: string;
        onClose: () => void;
        children: Snippet; // Tipe khusus Svelte 5 untuk {@render children()}
    } = $props();

    // 2. Fungsi untuk menutup modal jika user menekan tombol ESC
    function handleKeydown(event: KeyboardEvent) {
        if (event.key === 'Escape' && isOpen) {
            onClose();
        }
    }
</script>

<!-- Mendengarkan ketikan keyboard secara global -->
<svelte:window onkeydown={handleKeydown} />

{#if isOpen}
    <!-- Latar Belakang Gelap (Backdrop) -->
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div 
        class="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 backdrop-blur-sm"
        transition:fade={{ duration: 200 }}
        onclick={onClose} 
    >
        <!-- Kotak Modal Utama -->
        <div 
            class="relative w-full max-w-lg bg-white rounded-xl shadow-2xl overflow-hidden mx-4"
            transition:scale={{ duration: 200, start: 0.95 }}
            onclick={(e) => e.stopPropagation()} 
            role="dialog" 
            aria-modal="true" 
            tabindex="-1"
        >
            <!-- Bagian Header -->
            <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
                <h3 class="text-lg font-semibold text-gray-800">
                    {title}
                </h3>
                
                <!-- Tombol Tutup (X) -->
                <button 
                    type="button"
                    onclick={onClose}
                    class="text-gray-400 hover:text-gray-600 hover:bg-gray-200 p-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-gray-300"
                    aria-label="Tutup modal"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>

            <!-- Bagian Body / Konten Dinamis -->
            <div class="p-6">
                <!-- Apapun form yang Anda buat di halaman, akan disuntikkan ke sini -->
                {@render children()}
            </div>
        </div>
    </div>
{/if}
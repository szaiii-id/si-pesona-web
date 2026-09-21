<script lang="ts">
    import { fade, scale } from 'svelte/transition';
    import { confirmDialog } from '$lib/stores/confirm.svelte';

    function handleKeydown(event: KeyboardEvent) {
        // Guard: hanya lakukan aksi jika modal sedang terbuka
        if (event.key === 'Escape' && confirmDialog.isOpen) {
            event.preventDefault();
            event.stopPropagation();
            confirmDialog.cancel();
        }
    }
</script>

<!-- WAJIB: <svelte:window> harus di top-level komponen, tidak boleh di dalam {#if} -->
<svelte:window onkeydown={handleKeydown} />

{#if confirmDialog.isOpen}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
        class="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/50 backdrop-blur-sm p-4"
        transition:fade={{ duration: 150 }}
        onclick={() => confirmDialog.cancel()}
        data-testid="confirm-backdrop"
    >
        <div
            class="relative w-full max-w-md bg-white rounded-xl shadow-2xl overflow-hidden text-center p-6"
            transition:scale={{ duration: 150, start: 0.95 }}
            onclick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            aria-describedby="confirm-dialog-message"
            tabindex="-1"
        >
            <!-- Ikon Peringatan Merah -->
            <div class="mx-auto flex items-center justify-center h-14 w-14 rounded-full bg-red-100 mb-4">
                <svg
                    class="h-8 w-8 text-red-600"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    stroke-width="2"
                >
                    <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                    />
                </svg>
            </div>

            <!-- Teks Judul & Pesan -->
            <h3 id="confirm-dialog-title" class="text-xl font-bold text-gray-900 mb-2">
                {confirmDialog.title}
            </h3>
            <p id="confirm-dialog-message" class="text-sm text-gray-500 mb-6">
                {confirmDialog.message}
            </p>

            <!-- Tombol Aksi -->
            <div class="flex flex-col-reverse sm:flex-row justify-center gap-3">
                <button
                    type="button"
                    onclick={() => confirmDialog.cancel()}
                    class="w-full sm:w-auto px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                    Batal
                </button>
                <button
                    type="button"
                    onclick={() => confirmDialog.confirm()}
                    class="w-full sm:w-auto px-5 py-2.5 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors shadow-sm"
                >
                    Ya, Hapus Data
                </button>
            </div>
        </div>
    </div>
{/if}
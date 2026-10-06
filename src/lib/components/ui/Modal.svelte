<script lang="ts">
    import { fade, scale } from 'svelte/transition';
    import type { Snippet } from 'svelte';
    import { tick } from 'svelte';

    let {
        isOpen = false,
        title = '',
        onClose,
        canCloseByBackdrop = false,
        maxWidth = 'max-w-lg',
        children
    }: {
        isOpen: boolean;
        title: string;
        onClose: () => void;
        canCloseByBackdrop?: boolean;
        maxWidth?: string;
        children: Snippet;
    } = $props();

    const titleId = $props.id();

    let modalRef: HTMLDivElement | null = $state(null);
    let previousFocus: HTMLElement | null = null;

    // ==========================================
    // HELPER — Ambil semua elemen yang bisa di-focus
    // ==========================================
    function getFocusableElements(): HTMLElement[] {
        if (!modalRef) return [];

        const selector = [
            'a[href]',
            'button:not([disabled])',
            'input:not([disabled])',
            'select:not([disabled])',
            'textarea:not([disabled])',
            '[tabindex]:not([tabindex="-1"])',
        ].join(',');

        return Array.from(
            modalRef.querySelectorAll<HTMLElement>(selector)
        ).filter((el) => {
            // Filter elemen yang visible
            if (el.offsetParent === null && el !== document.body) return false;
            return true;
        });
    }

    // ==========================================
    // HANDLE KEYDOWN — Escape + Focus Trap
    // ==========================================
    function handleKeydown(event: KeyboardEvent) {
        if (!isOpen) return;

        // ─── Escape — JANGAN ubah behavior ───
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            if (canCloseByBackdrop) onClose();
            return;
        }

        // ─── Tab — BARU: Focus Trap ───
        if (event.key === 'Tab') {
            const focusable = getFocusableElements();
            if (focusable.length === 0) {
                // Kalau tidak ada elemen focusable, tahan di modal
                event.preventDefault();
                modalRef?.focus();
                return;
            }

            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            const active = document.activeElement as HTMLElement;

            // Kalau fokus saat ini di LUAR modal → paksa ke first
            if (!modalRef?.contains(active)) {
                event.preventDefault();
                first.focus();
                return;
            }

            if (event.shiftKey) {
                // Shift+Tab di first → wrap ke last
                if (active === first) {
                    event.preventDefault();
                    last.focus();
                }
            } else {
                // Tab di last → wrap ke first
                if (active === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        }
    }

    // ==========================================
    // FOCUS MANAGEMENT — Auto-focus saat modal terbuka
    // ==========================================
    $effect(() => {
        if (isOpen) {
            // Simpan elemen yang sedang fokus sebelumnya
            previousFocus = document.activeElement as HTMLElement;

            // Auto-focus ke elemen pertama setelah render
            tick().then(() => {
                const focusable = getFocusableElements();
                if (focusable.length > 0) {
                    focusable[0].focus();
                } else {
                    modalRef?.focus();
                }
            });
        } else {
            // Kembalikan fokus saat modal tertutup
            if (previousFocus && typeof previousFocus.focus === 'function') {
                previousFocus.focus();
            }
            previousFocus = null;
        }
    });

    // ==========================================
    // BACKDROP CLICK — JANGAN ubah behavior
    // ==========================================
    function handleBackdropClick(e: MouseEvent) {
        if (e.target !== e.currentTarget) return;
        if (canCloseByBackdrop) onClose();
    }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if isOpen}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 backdrop-blur-sm"
        transition:fade={{ duration: 200 }}
        onclick={handleBackdropClick}
        data-testid="modal-backdrop"
    >
        <div
            bind:this={modalRef}
            class="relative w-full {maxWidth} bg-white rounded-xl shadow-2xl overflow-hidden mx-4"
            transition:scale={{ duration: 200, start: 0.95 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabindex="-1"
        >
            <!-- Header -->
            <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
                <h3 id={titleId} class="text-lg font-semibold text-gray-800">
                    {title}
                </h3>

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

            <!-- Body -->
            <div class="p-6">
                {@render children()}
            </div>
        </div>
    </div>
{/if}
<script lang="ts">
    import Modal from '$lib/components/ui/Modal.svelte';
    import { userService } from '$lib/services/userService';
    import type { User } from '$lib/types/user';

    interface Props {
        isOpen: boolean;
        user: User | null;
        onSuccess: (id: number) => void;
        onClose: () => void;
    }

    let { isOpen = $bindable(false), user, onSuccess, onClose }: Props = $props();

    // ==========================================
    // 1. STATE FORM
    // ==========================================
    let confirmInput = $state('');
    let isSubmitting = $state(false);
    let formError = $state('');

    const CONFIRM_WORD = 'HAPUS';

    // ==========================================
    // 2. RESET FORM SAAT MODAL DIBUKA
    // ==========================================
    $effect(() => {
        if (isOpen) {
            confirmInput = '';
            formError = '';
        }
    });

    // ==========================================
    // 3. VALIDASI
    // ==========================================
    let isFormValid = $derived(confirmInput.trim().toUpperCase() === CONFIRM_WORD);

    // ==========================================
    // 4. HANDLER: SUBMIT
    // ==========================================
    async function handleSubmit(event: Event) {
        event.preventDefault();
        if (isSubmitting || !isFormValid || !user) return;

        isSubmitting = true;
        formError = '';

        try {
            await userService.delete(user.id);
            onSuccess(user.id);
        } catch (err: unknown) {
            formError = err instanceof Error ? err.message : 'Gagal menghapus user.';
        } finally {
            isSubmitting = false;
        }
    }

    function handleClose() {
        onClose();
    }
</script>

<Modal
    isOpen={isOpen}
    title="Hapus User"
    onClose={handleClose}
    maxWidth="max-w-lg"
>
    {#if user}
        <form onsubmit={handleSubmit} class="space-y-4">

            <!-- Warning utama -->
            <div class="bg-red-50 border-l-4 border-red-500 p-3 rounded-r-md">
                <div class="flex items-start gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-red-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <div>
                        <p class="text-sm font-semibold text-red-800">
                            Anda akan menghapus user ini
                        </p>
                        <p class="text-xs text-red-700 mt-1 leading-relaxed">
                            User tidak akan bisa login lagi. Pegawai tetap ada di sistem,
                            hanya akunnya yang dihapus. Akun bisa dibuat ulang nanti kalau diperlukan.
                        </p>
                    </div>
                </div>
            </div>

            <!-- Info User -->
            <div class="bg-gray-50 border border-gray-100 rounded-lg p-3 space-y-1">
                <span class="text-xs text-gray-500 uppercase tracking-wider font-semibold block">
                    User yang akan dihapus
                </span>
                <p class="text-sm text-gray-800 font-medium">{user.nama}</p>
                <p class="text-xs text-gray-500 font-mono">{user.nip}</p>
                <p class="text-xs text-gray-500">
                    Role: <span class="font-medium">{user.role}</span>
                </p>
            </div>

            <!-- Konfirmasi ketik HAPUS -->
            <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">
                    Ketik <span class="font-mono font-bold text-red-600">{CONFIRM_WORD}</span> untuk konfirmasi
                </label>
                <input
                    type="text"
                    bind:value={confirmInput}
                    oninput={() => (formError = '')}
                    placeholder={CONFIRM_WORD}
                    class="w-full px-3 py-2 border rounded-lg outline-none font-mono text-sm
                           {confirmInput.length > 0 && !isFormValid
                               ? 'border-red-400 focus:ring-2 focus:ring-red-200'
                               : 'border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500'}"
                    autocomplete="off"
                />
            </div>

            <!-- Error -->
            {#if formError}
                <div class="bg-red-50 border-l-4 border-red-500 p-3 rounded-r-md">
                    <p class="text-sm text-red-700">{formError}</p>
                </div>
            {/if}

            <!-- Actions -->
            <div class="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                    type="button"
                    onclick={handleClose}
                    class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                    Batal
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting || !isFormValid}
                    class="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg transition-colors flex items-center
                           disabled:opacity-50 disabled:cursor-not-allowed hover:enabled:bg-red-700"
                >
                    {#if isSubmitting}
                        <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Menghapus...
                    {:else}
                        Hapus User
                    {/if}
                </button>
            </div>
        </form>
    {/if}
</Modal>
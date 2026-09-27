<script lang="ts">
    import Modal from '$lib/components/ui/Modal.svelte';
    import { pegawaiService } from '$lib/services/pegawaiService';
    import type { Pegawai } from '$lib/types/pegawai';

    interface Props {
        isOpen: boolean;
        pegawai: Pegawai | null;
        onSuccess: (updated: Pegawai) => void;
        onClose: () => void;
    }

    let {
        isOpen = $bindable(false),
        pegawai = null,
        onSuccess,
        onClose
    }: Props = $props();

    let formNIP = $state('');
    let formAlasan = $state('');
    let isSubmitting = $state(false);
    let formError = $state('');

    // Reset form saat modal dibuka
    $effect(() => {
        if (!isOpen || !pegawai) return;
        formNIP = '';
        formAlasan = '';
        formError = '';
    });

    // Validasi: NIP min 5 digit angka, alasan min 10 char
    let isFormValid = $derived(
        /^[0-9]{5,30}$/.test(formNIP.trim()) &&
        formAlasan.trim().length >= 10
    );

    async function handleSubmit(event: Event) {
        event.preventDefault();
        if (isSubmitting) return;
        if (!isFormValid) return;
        if (!pegawai) return;

        isSubmitting = true;
        formError = '';

        try {
            const updated = await pegawaiService.updateNIP(pegawai.id, {
                nip: formNIP.trim(),
                alasan: formAlasan.trim()
            });
            onSuccess(updated);
        } catch (error: unknown) {
            formError =
                error instanceof Error
                    ? error.message
                    : 'Terjadi kesalahan saat menyimpan data.';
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
    title="Edit NIP Pegawai"
    onClose={handleClose}
    maxWidth="max-w-lg"
>
    <form onsubmit={handleSubmit} class="space-y-4">

        {#if pegawai}
            <!-- NIP Lama (read-only) -->
            <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">
                    NIP Lama
                </label>
                <input
                    type="text"
                    value={pegawai.nip}
                    readonly
                    disabled
                    class="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-50
                           font-mono text-sm text-gray-500 cursor-not-allowed"
                />
                <p class="text-xs text-gray-400 mt-1">
                    NIP lama tidak dapat diubah
                </p>
            </div>

            <!-- NIP Baru -->
            <div>
                <label for="input-nip-baru" class="block text-sm font-medium text-gray-700 mb-1">
                    NIP Baru <span class="text-red-500">*</span>
                </label>
                <input
                    id="input-nip-baru"
                    type="text"
                    bind:value={formNIP}
                    oninput={() => (formError = '')}
                    placeholder="199001012015011001"
                    maxlength="30"
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none
                           font-mono text-sm
                           focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <p class="text-xs text-gray-400 mt-1">
                    Hanya digit angka, 5-30 karakter
                </p>
            </div>

            <!-- Alasan -->
            <div>
                <label for="input-alasan" class="block text-sm font-medium text-gray-700 mb-1">
                    Alasan Perubahan <span class="text-red-500">*</span>
                </label>
                <textarea
                    id="input-alasan"
                    bind:value={formAlasan}
                    oninput={() => (formError = '')}
                    placeholder="Contoh: Perbaikan typo digit ke-10"
                    rows="3"
                    maxlength="500"
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none resize-none
                           text-sm
                           focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                ></textarea>
                <p class="text-xs text-gray-400 mt-1">
                    Minimal 10 karakter — {formAlasan.trim().length}/500
                </p>
            </div>

            <!-- Error -->
            {#if formError}
                <div class="bg-red-50 border-l-4 border-red-500 p-3 rounded-r-md">
                    <p class="text-sm text-red-700 flex items-center gap-1.5">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        {formError}
                    </p>
                </div>
            {/if}

            <!-- Warning -->
            <div class="bg-amber-50 border-l-4 border-amber-500 p-3 rounded-r-md">
                <p class="text-xs text-amber-700">
                    ⚠️ Perubahan NIP akan dicatat di audit log dan tidak dapat dibatalkan.
                </p>
            </div>
        {/if}

        <!-- Buttons -->
        <div class="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button
                type="button"
                onclick={handleClose}
                disabled={isSubmitting}
                class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg
                       hover:bg-gray-50 transition-colors
                       disabled:opacity-50 disabled:cursor-not-allowed"
            >
                Batal
            </button>
            <button
                type="submit"
                disabled={isSubmitting || !isFormValid}
                class="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg transition-colors flex items-center
                       disabled:opacity-50 disabled:cursor-not-allowed hover:enabled:bg-blue-700"
            >
                {#if isSubmitting}
                    <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Menyimpan...
                {:else}
                    Simpan NIP Baru
                {/if}
            </button>
        </div>
    </form>
</Modal>
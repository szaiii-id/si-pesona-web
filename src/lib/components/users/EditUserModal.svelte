<script lang="ts">
    import Modal from '$lib/components/ui/Modal.svelte';
    import { userService } from '$lib/services/userService';
    import type { User, UserRole } from '$lib/types/user';

    interface Props {
        isOpen: boolean;
        user: User | null;
        onSuccess: (updated: User) => void;
        onClose: () => void;
    }

    let { isOpen = $bindable(false), user, onSuccess, onClose }: Props = $props();

    // ==========================================
    // 1. STATE FORM
    // ==========================================
    let formRole = $state<UserRole>('pegawai');
    let formIsActive = $state(true);

    let isSubmitting = $state(false);
    let formError = $state('');

    // ==========================================
    // 2. RESET FORM SAAT MODAL DIBUKA / USER BERUBAH
    // ==========================================
    $effect(() => {
        if (isOpen && user) {
            formRole = user.role;
            formIsActive = user.is_active;
            formError = '';
        }
    });

    // ==========================================
    // 3. DETEKSI PERUBAHAN
    // ==========================================
    let hasChanges = $derived(
        user !== null && (formRole !== user.role || formIsActive !== user.is_active)
    );

    let isFormValid = $derived(hasChanges);

    // ==========================================
    // 4. HANDLER: SUBMIT
    // ==========================================
    async function handleSubmit(event: Event) {
        event.preventDefault();
        if (isSubmitting || !isFormValid || !user) return;

        isSubmitting = true;
        formError = '';

        try {
            const updated = await userService.update(user.id, {
                role: formRole,
                is_active: formIsActive
            });

            onSuccess(updated);
        } catch (err: unknown) {
            formError = err instanceof Error ? err.message : 'Gagal memperbarui user.';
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
    title="Edit User"
    onClose={handleClose}
    maxWidth="max-w-lg"
>
    {#if user}
        <form onsubmit={handleSubmit} class="space-y-4">

            <!-- Info User (read-only) -->
            <div class="bg-gray-50 border border-gray-100 rounded-lg p-3 space-y-1">
                <div class="flex items-center justify-between">
                    <span class="text-xs text-gray-500 uppercase tracking-wider font-semibold">
                        Pegawai
                    </span>
                </div>
                <p class="text-sm text-gray-800 font-medium">{user.nama}</p>
                <p class="text-xs text-gray-500 font-mono">{user.nip}</p>
            </div>

            <!-- Field 1: Role -->
            <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">
                    Role <span class="text-red-500">*</span>
                </label>
                <select
                    bind:value={formRole}
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none bg-white
                           focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                >
                    <option value="pegawai">Pegawai</option>
                    <option value="operator">Operator</option>
                    <option value="pimpinan">Pimpinan</option>
                    <option value="admin">Admin</option>
                </select>

                {#if user.role === 'admin' && formRole !== 'admin'}
                    <p class="text-xs text-amber-600 mt-1 flex items-center gap-1">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Mengubah role admin akan menghilangkan akses admin user ini.
                    </p>
                {/if}
            </div>

            <!-- Field 2: Status Aktif -->
            <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">
                    Status
                </label>

                <div class="flex items-center gap-3 p-3 border border-gray-200 rounded-lg">
                    <button
                        type="button"
                        onclick={() => (formIsActive = !formIsActive)}
                        class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors
                               {formIsActive ? 'bg-emerald-500' : 'bg-gray-300'}"
                        role="switch"
                        aria-checked={formIsActive}
                    >
                        <span
                            class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                                   {formIsActive ? 'translate-x-6' : 'translate-x-1'}"
                        ></span>
                    </button>

                    <span class="text-sm font-medium {formIsActive ? 'text-emerald-700' : 'text-gray-600'}">
                        {formIsActive ? 'Aktif' : 'Nonaktif'}
                    </span>
                </div>

                <p class="text-xs text-gray-400 mt-1">
                    {formIsActive
                        ? 'User bisa login ke sistem.'
                        : 'User tidak bisa login sampai diaktifkan kembali.'}
                </p>
            </div>

            <!-- Warning kalau tidak ada perubahan -->
            {#if !hasChanges}
                <div class="bg-gray-50 border border-gray-100 rounded-lg p-3">
                    <p class="text-xs text-gray-500">
                        Tidak ada perubahan. Ubah role atau status untuk menyimpan.
                    </p>
                </div>
            {/if}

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
                        Simpan Perubahan
                    {/if}
                </button>
            </div>
        </form>
    {/if}
</Modal>
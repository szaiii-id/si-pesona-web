<script lang="ts">
    import Modal from '$lib/components/ui/Modal.svelte';
    import { userService } from '$lib/services/userService';
    import type { User, ResetPasswordRequest } from '$lib/types/user';

    interface Props {
        isOpen: boolean;
        user: User | null;
        onSuccess: () => void;
        onClose: () => void;
    }

    let { isOpen = $bindable(false), user, onSuccess, onClose }: Props = $props();

    // ==========================================
    // 1. STATE FORM
    // ==========================================
    let formPassword = $state('');
    let formPasswordConfirm = $state('');
    let formMustChange = $state(true);

    let isSubmitting = $state(false);
    let formError = $state('');

    // ==========================================
    // 2. RESET FORM SAAT MODAL DIBUKA
    // ==========================================
    $effect(() => {
        if (isOpen) {
            formPassword = '';
            formPasswordConfirm = '';
            formMustChange = true;
            formError = '';
        }
    });

    // ==========================================
    // 3. VALIDASI
    // ==========================================
    let isFormValid = $derived(
        formPassword.length >= 8 &&
        formPassword === formPasswordConfirm
    );

    // ==========================================
    // 4. HANDLER: SUBMIT
    // ==========================================
    async function handleSubmit(event: Event) {
        event.preventDefault();
        if (isSubmitting || !isFormValid || !user) return;

        isSubmitting = true;
        formError = '';

        try {
            const payload: ResetPasswordRequest = {
                new_password: formPassword,
                must_change_password: formMustChange
            };

            await userService.resetPassword(user.id, payload);
            onSuccess();
        } catch (err: unknown) {
            formError = err instanceof Error ? err.message : 'Gagal reset password.';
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
    title="Reset Password"
    onClose={handleClose}
    maxWidth="max-w-lg"
>
    {#if user}
        <form onsubmit={handleSubmit} class="space-y-4">

            <!-- Info User (read-only) -->
            <div class="bg-gray-50 border border-gray-100 rounded-lg p-3 space-y-1">
                <div class="flex items-center justify-between">
                    <span class="text-xs text-gray-500 uppercase tracking-wider font-semibold">
                        User
                    </span>
                </div>
                <p class="text-sm text-gray-800 font-medium">{user.nama}</p>
                <p class="text-xs text-gray-500 font-mono">{user.nip}</p>
            </div>

            <!-- Warning -->
            <div class="bg-amber-50 border-l-4 border-amber-500 p-3 rounded-r-md">
                <p class="text-xs text-amber-800 leading-relaxed">
                    ⚠️ Password lama akan <strong>diganti</strong> dengan password baru.
                    Berikan password baru ini ke user setelah disimpan.
                </p>
            </div>

            <!-- Field 1: Password Baru -->
            <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">
                    Password Baru <span class="text-red-500">*</span>
                </label>
                <input
                    type="password"
                    bind:value={formPassword}
                    oninput={() => (formError = '')}
                    placeholder="Minimal 8 karakter"
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none
                           focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                />
                {#if formPassword.length > 0 && formPassword.length < 8}
                    <p class="text-xs text-amber-600 mt-1">Password minimal 8 karakter</p>
                {/if}
            </div>

            <!-- Field 2: Konfirmasi Password -->
            <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">
                    Konfirmasi Password <span class="text-red-500">*</span>
                </label>
                <input
                    type="password"
                    bind:value={formPasswordConfirm}
                    oninput={() => (formError = '')}
                    placeholder="Ulangi password baru"
                    class="w-full px-3 py-2 border rounded-lg outline-none text-sm
                           {formPasswordConfirm.length > 0 && formPassword !== formPasswordConfirm
                               ? 'border-red-400 focus:ring-2 focus:ring-red-200'
                               : 'border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500'}"
                />
                {#if formPasswordConfirm.length > 0 && formPassword !== formPasswordConfirm}
                    <p class="text-xs text-red-500 mt-1">Password tidak cocok</p>
                {/if}
            </div>

            <!-- Field 3: Opsi must_change_password -->
            <div class="border border-gray-200 rounded-lg p-3">
                <label class="flex items-start gap-3 cursor-pointer select-none">
                    <input
                        type="checkbox"
                        bind:checked={formMustChange}
                        class="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div class="flex-1">
                        <span class="text-sm font-medium text-gray-800">
                            Wajib ganti password saat login berikutnya
                        </span>
                        <p class="text-xs text-gray-500 mt-0.5 leading-relaxed">
                            Kalau dicentang, user harus ganti password ini saat login.
                            Direkomendasikan untuk password sementara.
                        </p>
                    </div>
                </label>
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
                    class="px-4 py-2 text-sm font-medium text-white bg-amber-600 rounded-lg transition-colors flex items-center
                           disabled:opacity-50 disabled:cursor-not-allowed hover:enabled:bg-amber-700"
                >
                    {#if isSubmitting}
                        <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Mereset...
                    {:else}
                        Reset Password
                    {/if}
                </button>
            </div>
        </form>
    {/if}
</Modal>
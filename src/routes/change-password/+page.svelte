<script lang="ts">
    import { goto } from '$app/navigation';
    import { authService } from '$lib/services/authService';
    import { authStore } from '$lib/stores/authStore';

    let oldPassword = $state('');
    let newPassword = $state('');
    let confirmPassword = $state('');
    let showPassword = $state(false);
    let errorMessage = $state('');
    let isSubmitting = $state(false);

    let passwordsMatch = $derived(
        newPassword.length > 0 && newPassword === confirmPassword
    );

    let isFormValid = $derived(
        oldPassword.length >= 8 &&
        newPassword.length >= 8 &&
        newPassword.length <= 100 &&
        passwordsMatch
    );

    async function handleSubmit(event: Event) {
        event.preventDefault();
        if (isSubmitting) return;
        if (!isFormValid) return;

        isSubmitting = true;
        errorMessage = '';

        try {
            await authService.changePassword({
                old_password: oldPassword,
                new_password: newPassword
            });

            authStore.markPasswordChanged();
            await goto('/dashboard');
        } catch (error: unknown) {
            errorMessage =
                error instanceof Error ? error.message : 'Gagal ganti password';
        } finally {
            isSubmitting = false;
        }
    }

    function togglePassword() {
        showPassword = !showPassword;
    }
</script>

<svelte:head>
    <title>Ganti Password — SI-PESONA</title>
</svelte:head>

<div class="min-h-screen flex items-center justify-center bg-gray-50 px-4">
    <div class="w-full max-w-md bg-white rounded-2xl shadow-xl p-8">
        <h2 class="text-lg font-semibold text-gray-800 mb-2">Ganti Password</h2>
        <p class="text-sm text-gray-500 mb-6">
            Anda wajib mengganti password sebelum melanjutkan.
        </p>

        <form onsubmit={handleSubmit} class="space-y-4">
            <div>
                <label for="old-password" class="block text-sm font-medium text-gray-700 mb-1.5">
                    Password Lama
                </label>
                <input
                    id="old-password"
                    type={showPassword ? 'text' : 'password'}
                    bind:value={oldPassword}
                    autocomplete="current-password"
                    class="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={isSubmitting}
                />
            </div>

            <div>
                <label for="new-password" class="block text-sm font-medium text-gray-700 mb-1.5">
                    Password Baru
                </label>
                <input
                    id="new-password"
                    type={showPassword ? 'text' : 'password'}
                    bind:value={newPassword}
                    autocomplete="new-password"
                    class="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={isSubmitting}
                />
                {#if newPassword.length > 0 && newPassword.length < 8}
                    <p class="text-xs text-amber-600 mt-1.5">Password minimal 8 karakter</p>
                {/if}
            </div>

            <div>
                <label for="confirm-password" class="block text-sm font-medium text-gray-700 mb-1.5">
                    Konfirmasi Password
                </label>
                <input
                    id="confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    bind:value={confirmPassword}
                    autocomplete="new-password"
                    class="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={isSubmitting}
                />
                {#if confirmPassword.length > 0 && !passwordsMatch}
                    <p class="text-xs text-red-600 mt-1.5">Konfirmasi tidak cocok</p>
                {/if}
            </div>

            <label class="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                <input type="checkbox" bind:checked={showPassword} />
                Tampilkan password
            </label>

            {#if errorMessage}
                <div class="bg-red-50 border-l-4 border-red-500 p-3 rounded-r-md">
                    <p class="text-sm text-red-700">{errorMessage}</p>
                </div>
            {/if}

            <button
                type="submit"
                disabled={isSubmitting || !isFormValid}
                class="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed
                       text-white font-medium py-2.5 rounded-lg transition-colors
                       flex items-center justify-center gap-2"
            >
                {#if isSubmitting}
                    Memproses...
                {:else}
                    Ganti Password
                {/if}
            </button>
        </form>
    </div>
</div>
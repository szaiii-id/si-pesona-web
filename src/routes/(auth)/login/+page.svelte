<script lang="ts">
    import { goto } from '$app/navigation';
    import { authService } from '$lib/services/authService';
    import { authStore } from '$lib/stores/authStore';
    import type { LoginRequest } from '$lib/types/auth';

    // --- 1. STATE FORM ---
    let nip = $state('');
    let password = $state('');
    let showPassword = $state(false);

    // --- 2. STATE UI ---
    let isSubmitting = $state(false);
    let errorMessage = $state('');

    // --- 3. VALIDASI REAKTIF ---
    let isFormValid = $derived(
        nip.trim().length > 0 && password.length >= 8
    );

    // --- 4. HANDLE SUBMIT ---
    async function handleSubmit(event: Event) {
        event.preventDefault();

        if (isSubmitting) return;
        if (!isFormValid) return;

        isSubmitting = true;
        errorMessage = '';

        try {
            const payload: LoginRequest = {
                nip: nip.trim(),
                password: password
            };

            const response = await authService.login(payload);

            // Simpan token & user ke authStore + localStorage
            authStore.login(response.token, response.user);

            // Redirect ke dashboard
            await goto('/dashboard');
        } catch (error: any) {
            errorMessage = error.message || 'Login gagal. Periksa NIP dan password Anda.';
        } finally {
            isSubmitting = false;
        }
    }

    // --- 5. TOGGLE PASSWORD VISIBILITY ---
    function togglePassword() {
        showPassword = !showPassword;
    }
</script>

<svelte:head>
    <title>Login — SI-PESONA</title>
</svelte:head>

<div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100 px-4">
    <div class="w-full max-w-md">

        <!-- Logo & Judul -->
        <div class="text-center mb-8">
            <h1 class="text-3xl font-bold text-blue-700 mb-1">SI-PESONA</h1>
            <p class="text-sm text-gray-500">Sistem Informasi Pelayanan & E-Office</p>
        </div>

        <!-- Card Login -->
        <div class="bg-white rounded-2xl shadow-xl p-8">
            <h2 class="text-lg font-semibold text-gray-800 mb-6">Masuk ke Akun Anda</h2>

            <form onsubmit={handleSubmit} class="space-y-5">

                <!-- Input NIP -->
                <div>
                    <!-- svelte-ignore a11y_label_has_associated_control -->
                    <label class="block text-sm font-medium text-gray-700 mb-1.5">
                        NIP
                    </label>
                    <input
                        id="nip"
                        type="text"
                        bind:value={nip}
                        oninput={() => errorMessage = ''}
                        placeholder="Masukkan NIP"
                        autocomplete="username"
                        class="w-full px-4 py-2.5 border rounded-lg outline-none transition-all
                               border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        disabled={isSubmitting}
                    />
                </div>

                <!-- Input Password -->
                <div>
                    <!-- svelte-ignore a11y_label_has_associated_control -->
                    <label class="block text-sm font-medium text-gray-700 mb-1.5">
                        Password
                    </label>
                    <div class="relative">
                        <input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            bind:value={password}
                            oninput={() => errorMessage = ''}
                            placeholder="Masukkan password"
                            autocomplete="current-password"
                            class="w-full px-4 py-2.5 pr-12 border rounded-lg outline-none transition-all
                                   border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            disabled={isSubmitting}
                        />

                        <!-- Toggle Show/Hide Password -->
                        <button
                            type="button"
                            onclick={togglePassword}
                            tabindex="-1"
                            class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                            aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                        >
                            {#if showPassword}
                                <!-- Icon mata tertutup -->
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                    <path stroke-linecap="round" stroke-linejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                </svg>
                            {:else}
                                <!-- Icon mata terbuka -->
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                    <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                            {/if}
                        </button>
                    </div>

                    <!-- Hint password minimal -->
                    {#if password.length > 0 && password.length < 8}
                        <p class="text-xs text-amber-600 mt-1.5">
                            Password minimal 8 karakter
                        </p>
                    {/if}
                </div>

                <!-- Error Message -->
                {#if errorMessage}
                    <div class="bg-red-50 border-l-4 border-red-500 p-3 rounded-r-md flex items-start gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-red-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <p class="text-sm text-red-700">{errorMessage}</p>
                    </div>
                {/if}

                <!-- Tombol Login -->
                <button
                    type="submit"
                    disabled={isSubmitting || !isFormValid}
                    class="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed
                           text-white font-medium py-2.5 rounded-lg transition-colors
                           flex items-center justify-center gap-2"
                >
                    {#if isSubmitting}
                        <svg class="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Memproses...
                    {:else}
                        Masuk
                    {/if}
                </button>
            </form>
        </div>

        <!-- Footer -->
        <p class="text-center text-xs text-gray-400 mt-6">
            © 2026 SI-PESONA. All rights reserved.
        </p>
    </div>
</div>
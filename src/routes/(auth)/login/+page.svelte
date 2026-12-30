<script lang="ts">
	import { goto } from '$app/navigation';
	import { authService } from '$lib/services/authService';
	import { authStore } from '$lib/stores/authStore';
	import type { LoginRequest } from '$lib/types/auth';

	let nip = $state('');
	let password = $state('');
	let showPassword = $state(false);

	let isSubmitting = $state(false);
	let errorMessage = $state('');

	let isFormValid = $derived(nip.trim().length > 0 && password.length >= 8);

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
			authStore.setUser(response.user);

			if (response.user.must_change_password) {
				await goto('/change-password');
			} else {
				await goto('/dashboard');
			}
		} catch (error: unknown) {
			errorMessage =
				error instanceof Error ? error.message : 'Login gagal. Periksa NIP dan password Anda.';
		} finally {
			isSubmitting = false;
		}
	}

	function togglePassword() {
		showPassword = !showPassword;
	}
</script>

<svelte:head>
	<title>Login — SI-PESONA</title>
</svelte:head>

<div
	class="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100 px-4"
>
	<div class="w-full max-w-md">
		<div class="mb-8 text-center">
			<h1 class="mb-1 text-3xl font-bold text-blue-700">SI-PESONA</h1>
			<p class="text-sm text-gray-500">Sistem Informasi Pelayanan & E-Office</p>
		</div>

		<div class="rounded-2xl bg-white p-8 shadow-xl">
			<h2 class="mb-6 text-lg font-semibold text-gray-800">Masuk ke Akun Anda</h2>

			<form onsubmit={handleSubmit} class="space-y-5">
				<div>
					<label for="nip" class="mb-1.5 block text-sm font-medium text-gray-700"> NIP </label>
					<input
						id="nip"
						type="text"
						bind:value={nip}
						oninput={() => (errorMessage = '')}
						placeholder="Masukkan NIP"
						autocomplete="username"
						class="w-full rounded-lg border border-gray-300 px-4 py-2.5 transition-all
                               outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
						disabled={isSubmitting}
					/>
				</div>

				<div>
					<label for="password" class="mb-1.5 block text-sm font-medium text-gray-700">
						Password
					</label>
					<div class="relative">
						<input
							id="password"
							type={showPassword ? 'text' : 'password'}
							bind:value={password}
							oninput={() => (errorMessage = '')}
							placeholder="Masukkan password"
							autocomplete="current-password"
							class="w-full rounded-lg border border-gray-300 px-4 py-2.5 pr-12 transition-all
                                   outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
							disabled={isSubmitting}
						/>

						<button
							type="button"
							onclick={togglePassword}
							tabindex="-1"
							class="absolute top-1/2 right-3 -translate-y-1/2 text-gray-400 transition-colors hover:text-gray-600"
							aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
						>
							{#if showPassword}
								<svg
									xmlns="http://www.w3.org/2000/svg"
									class="h-5 w-5"
									fill="none"
									viewBox="0 0 24 24"
									stroke="currentColor"
									stroke-width="2"
								>
									<path
										stroke-linecap="round"
										stroke-linejoin="round"
										d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
									/>
								</svg>
							{:else}
								<svg
									xmlns="http://www.w3.org/2000/svg"
									class="h-5 w-5"
									fill="none"
									viewBox="0 0 24 24"
									stroke="currentColor"
									stroke-width="2"
								>
									<path
										stroke-linecap="round"
										stroke-linejoin="round"
										d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
									/>
									<path
										stroke-linecap="round"
										stroke-linejoin="round"
										d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
									/>
								</svg>
							{/if}
						</button>
					</div>

					{#if password.length > 0 && password.length < 8}
						<p class="mt-1.5 text-xs text-amber-600">Password minimal 8 karakter</p>
					{/if}
				</div>

				{#if errorMessage}
					<div class="flex items-start gap-2 rounded-r-md border-l-4 border-red-500 bg-red-50 p-3">
						<svg
							xmlns="http://www.w3.org/2000/svg"
							class="mt-0.5 h-4 w-4 shrink-0 text-red-500"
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
						<p class="text-sm text-red-700">{errorMessage}</p>
					</div>
				{/if}

				<button
					type="submit"
					disabled={isSubmitting || !isFormValid}
					class="flex w-full items-center justify-center gap-2
                           rounded-lg bg-blue-600 py-2.5 font-medium text-white
                           transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
				>
					{#if isSubmitting}
						<svg
							class="h-5 w-5 animate-spin text-white"
							xmlns="http://www.w3.org/2000/svg"
							fill="none"
							viewBox="0 0 24 24"
						>
							<circle
								class="opacity-25"
								cx="12"
								cy="12"
								r="10"
								stroke="currentColor"
								stroke-width="4"
							></circle>
							<path
								class="opacity-75"
								fill="currentColor"
								d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
							></path>
						</svg>
						Memproses...
					{:else}
						Masuk
					{/if}
				</button>
			</form>
		</div>

		<p class="mt-6 text-center text-xs text-gray-400">© 2026 SI-PESONA. All rights reserved.</p>
	</div>
</div>

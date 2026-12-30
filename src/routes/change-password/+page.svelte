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

	let passwordsMatch = $derived(newPassword.length > 0 && newPassword === confirmPassword);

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

			authStore.clear();
			await goto('/login?password_changed=1');
		} catch (error: unknown) {
			errorMessage = error instanceof Error ? error.message : 'Gagal ganti password';
		} finally {
			isSubmitting = false;
		}
	}
</script>

<svelte:head>
	<title>Ganti Password — SI-PESONA</title>
</svelte:head>

<div class="flex min-h-screen items-center justify-center bg-gray-50 px-4">
	<div class="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
		<h2 class="mb-2 text-lg font-semibold text-gray-800">Ganti Password</h2>
		<p class="mb-6 text-sm text-gray-500">Anda wajib mengganti password sebelum melanjutkan.</p>

		<form onsubmit={handleSubmit} class="space-y-4">
			<div>
				<label for="old-password" class="mb-1.5 block text-sm font-medium text-gray-700">
					Password Lama
				</label>
				<input
					id="old-password"
					type={showPassword ? 'text' : 'password'}
					bind:value={oldPassword}
					autocomplete="current-password"
					class="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-500"
					disabled={isSubmitting}
				/>
			</div>

			<div>
				<label for="new-password" class="mb-1.5 block text-sm font-medium text-gray-700">
					Password Baru
				</label>
				<input
					id="new-password"
					type={showPassword ? 'text' : 'password'}
					bind:value={newPassword}
					autocomplete="new-password"
					class="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-500"
					disabled={isSubmitting}
				/>
				{#if newPassword.length > 0 && newPassword.length < 8}
					<p class="mt-1.5 text-xs text-amber-600">Password minimal 8 karakter</p>
				{/if}
			</div>

			<div>
				<label for="confirm-password" class="mb-1.5 block text-sm font-medium text-gray-700">
					Konfirmasi Password
				</label>
				<input
					id="confirm-password"
					type={showPassword ? 'text' : 'password'}
					bind:value={confirmPassword}
					autocomplete="new-password"
					class="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-500"
					disabled={isSubmitting}
				/>
				{#if confirmPassword.length > 0 && !passwordsMatch}
					<p class="mt-1.5 text-xs text-red-600">Konfirmasi tidak cocok</p>
				{/if}
			</div>

			<label class="flex cursor-pointer items-center gap-2 text-sm text-gray-600">
				<input type="checkbox" bind:checked={showPassword} />
				Tampilkan password
			</label>

			{#if errorMessage}
				<div class="rounded-r-md border-l-4 border-red-500 bg-red-50 p-3">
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
					Memproses...
				{:else}
					Ganti Password
				{/if}
			</button>
		</form>
	</div>
</div>

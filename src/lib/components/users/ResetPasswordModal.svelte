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
	let isFormValid = $derived(formPassword.length >= 8 && formPassword === formPasswordConfirm);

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

<Modal {isOpen} title="Reset Password" onClose={handleClose} maxWidth="max-w-lg">
	{#if user}
		<form onsubmit={handleSubmit} class="space-y-4">
			<!-- Info User (read-only) -->
			<div class="space-y-1 rounded-lg border border-gray-100 bg-gray-50 p-3">
				<div class="flex items-center justify-between">
					<span class="text-xs font-semibold tracking-wider text-gray-500 uppercase"> User </span>
				</div>
				<p class="text-sm font-medium text-gray-800">{user.nama}</p>
				<p class="font-mono text-xs text-gray-500">{user.nip}</p>
			</div>

			<!-- Warning -->
			<div class="rounded-r-md border-l-4 border-amber-500 bg-amber-50 p-3">
				<p class="text-xs leading-relaxed text-amber-800">
					⚠️ Password lama akan <strong>diganti</strong> dengan password baru. Berikan password baru ini
					ke user setelah disimpan.
				</p>
			</div>

			<!-- Field 1: Password Baru -->
			<div>
				<label class="mb-1 block text-sm font-medium text-gray-700">
					Password Baru <span class="text-red-500">*</span>
				</label>
				<input
					type="password"
					bind:value={formPassword}
					oninput={() => (formError = '')}
					placeholder="Minimal 8 karakter"
					class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm
                           outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
				/>
				{#if formPassword.length > 0 && formPassword.length < 8}
					<p class="mt-1 text-xs text-amber-600">Password minimal 8 karakter</p>
				{/if}
			</div>

			<!-- Field 2: Konfirmasi Password -->
			<div>
				<label class="mb-1 block text-sm font-medium text-gray-700">
					Konfirmasi Password <span class="text-red-500">*</span>
				</label>
				<input
					type="password"
					bind:value={formPasswordConfirm}
					oninput={() => (formError = '')}
					placeholder="Ulangi password baru"
					class="w-full rounded-lg border px-3 py-2 text-sm outline-none
                           {formPasswordConfirm.length > 0 && formPassword !== formPasswordConfirm
						? 'border-red-400 focus:ring-2 focus:ring-red-200'
						: 'border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500'}"
				/>
				{#if formPasswordConfirm.length > 0 && formPassword !== formPasswordConfirm}
					<p class="mt-1 text-xs text-red-500">Password tidak cocok</p>
				{/if}
			</div>

			<!-- Field 3: Opsi must_change_password -->
			<div class="rounded-lg border border-gray-200 p-3">
				<label class="flex cursor-pointer items-start gap-3 select-none">
					<input
						type="checkbox"
						bind:checked={formMustChange}
						class="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
					/>
					<div class="flex-1">
						<span class="text-sm font-medium text-gray-800">
							Wajib ganti password saat login berikutnya
						</span>
						<p class="mt-0.5 text-xs leading-relaxed text-gray-500">
							Kalau dicentang, user harus ganti password ini saat login. Direkomendasikan untuk
							password sementara.
						</p>
					</div>
				</label>
			</div>

			<!-- Error -->
			{#if formError}
				<div class="rounded-r-md border-l-4 border-red-500 bg-red-50 p-3">
					<p class="text-sm text-red-700">{formError}</p>
				</div>
			{/if}

			<!-- Actions -->
			<div class="flex justify-end gap-3 border-t border-gray-100 pt-4">
				<button
					type="button"
					onclick={handleClose}
					class="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
				>
					Batal
				</button>
				<button
					type="submit"
					disabled={isSubmitting || !isFormValid}
					class="flex items-center rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white transition-colors
                           hover:enabled:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
				>
					{#if isSubmitting}
						<svg
							class="mr-2 -ml-1 h-4 w-4 animate-spin text-white"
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
						Mereset...
					{:else}
						Reset Password
					{/if}
				</button>
			</div>
		</form>
	{/if}
</Modal>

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

<Modal {isOpen} title="Edit User" onClose={handleClose} maxWidth="max-w-lg">
	{#if user}
		<form onsubmit={handleSubmit} class="space-y-4">
			<!-- Info User (read-only) -->
			<div class="space-y-1 rounded-lg border border-gray-100 bg-gray-50 p-3">
				<div class="flex items-center justify-between">
					<span class="text-xs font-semibold tracking-wider text-gray-500 uppercase">
						Pegawai
					</span>
				</div>
				<p class="text-sm font-medium text-gray-800">{user.nama}</p>
				<p class="font-mono text-xs text-gray-500">{user.nip}</p>
			</div>

			<!-- Field 1: Role -->
			<div>
				<label class="mb-1 block text-sm font-medium text-gray-700">
					Role <span class="text-red-500">*</span>
				</label>
				<select
					bind:value={formRole}
					class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm
                           outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
				>
					<option value="pegawai">Pegawai</option>
					<option value="operator">Operator</option>
					<option value="pimpinan">Pimpinan</option>
					<option value="admin">Admin</option>
				</select>

				{#if user.role === 'admin' && formRole !== 'admin'}
					<p class="mt-1 flex items-center gap-1 text-xs text-amber-600">
						<svg
							xmlns="http://www.w3.org/2000/svg"
							class="h-3 w-3 shrink-0"
							fill="none"
							viewBox="0 0 24 24"
							stroke="currentColor"
							stroke-width="2"
						>
							<path
								stroke-linecap="round"
								stroke-linejoin="round"
								d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
							/>
						</svg>
						Mengubah role admin akan menghilangkan akses admin user ini.
					</p>
				{/if}
			</div>

			<!-- Field 2: Status Aktif -->
			<div>
				<label class="mb-1 block text-sm font-medium text-gray-700"> Status </label>

				<div class="flex items-center gap-3 rounded-lg border border-gray-200 p-3">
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

				<p class="mt-1 text-xs text-gray-400">
					{formIsActive
						? 'User bisa login ke sistem.'
						: 'User tidak bisa login sampai diaktifkan kembali.'}
				</p>
			</div>

			<!-- Warning kalau tidak ada perubahan -->
			{#if !hasChanges}
				<div class="rounded-lg border border-gray-100 bg-gray-50 p-3">
					<p class="text-xs text-gray-500">
						Tidak ada perubahan. Ubah role atau status untuk menyimpan.
					</p>
				</div>
			{/if}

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
					class="flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors
                           hover:enabled:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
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
						Menyimpan...
					{:else}
						Simpan Perubahan
					{/if}
				</button>
			</div>
		</form>
	{/if}
</Modal>

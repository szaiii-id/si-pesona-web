<script lang="ts">
	import { fade, scale } from 'svelte/transition';
	import { confirmDialog } from '$lib/stores/confirm.svelte';

	function handleKeydown(event: KeyboardEvent) {
		// Guard: hanya lakukan aksi jika modal sedang terbuka
		if (event.key === 'Escape' && confirmDialog.isOpen) {
			event.preventDefault();
			event.stopPropagation();
			confirmDialog.cancel();
		}
	}
</script>

<!-- WAJIB: <svelte:window> harus di top-level komponen, tidak boleh di dalam {#if} -->
<svelte:window onkeydown={handleKeydown} />

{#if confirmDialog.isOpen}
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
		transition:fade={{ duration: 150 }}
		onclick={() => confirmDialog.cancel()}
		data-testid="confirm-backdrop"
	>
		<div
			class="relative w-full max-w-md overflow-hidden rounded-xl bg-white p-6 text-center shadow-2xl"
			transition:scale={{ duration: 150, start: 0.95 }}
			onclick={(e) => e.stopPropagation()}
			role="dialog"
			aria-modal="true"
			aria-labelledby="confirm-dialog-title"
			aria-describedby="confirm-dialog-message"
			tabindex="-1"
		>
			<!-- Ikon Peringatan Merah -->
			<div class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-100">
				<svg
					class="h-8 w-8 text-red-600"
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
			</div>

			<!-- Teks Judul & Pesan -->
			<h3 id="confirm-dialog-title" class="mb-2 text-xl font-bold text-gray-900">
				{confirmDialog.title}
			</h3>
			<p id="confirm-dialog-message" class="mb-6 text-sm text-gray-500">
				{confirmDialog.message}
			</p>

			<!-- Tombol Aksi -->
			<div class="flex flex-col-reverse justify-center gap-3 sm:flex-row">
				<button
					type="button"
					onclick={() => confirmDialog.cancel()}
					class="w-full rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 sm:w-auto"
				>
					Batal
				</button>
				<button
					type="button"
					onclick={() => confirmDialog.confirm()}
					class="w-full rounded-lg bg-red-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-red-700 sm:w-auto"
				>
					Ya, Hapus Data
				</button>
			</div>
		</div>
	</div>
{/if}

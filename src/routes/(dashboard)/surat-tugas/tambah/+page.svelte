<script lang="ts">
	import { goto } from '$app/navigation';
	import SuratTugasForm from '$lib/components/surat-tugas/SuratTugasForm.svelte';
	import type { SuratTugas } from '$lib/types/suratTugas';

	async function handleSaved(saved: SuratTugas) {
		await goto(`/surat-tugas/${saved.id}`);
	}
</script>

<svelte:head>
	<title>Tambah Surat Perintah Tugas — SI-PESONA</title>
</svelte:head>

<div class="mx-auto max-w-5xl p-4 md:p-6">
	<div class="mb-6">
		<a
			href="/surat-tugas"
			class="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
		>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				class="h-4 w-4"
				fill="none"
				viewBox="0 0 24 24"
				stroke="currentColor"
				stroke-width="2"
			>
				<path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
			</svg>
			Kembali ke Daftar SPT
		</a>
		<h1 class="mt-2 text-2xl font-bold text-gray-800">Tambah Surat Perintah Tugas</h1>
		<p class="mt-1 text-sm text-gray-500">
			Lengkapi data SPT. Nomor dapat otomatis, diedit manual, atau dikosongkan.
		</p>
	</div>

	<SuratTugasForm mode="tambah" onSaved={handleSaved} />
</div>

<script lang="ts">
	import { goto } from '$app/navigation';
	import type { PageData } from './$types';
	import SuratTugasForm from '$lib/components/surat-tugas/SuratTugasForm.svelte';
	import { user } from '$lib/stores/authStore';
	import type { SuratTugas } from '$lib/types/suratTugas';

	let { data }: { data: PageData } = $props();
	const isOperator = $derived($user?.role === 'admin' || $user?.role === 'operator');

	async function handleSaved(saved: SuratTugas) {
		await goto(`/surat-tugas/${saved.id}`);
	}
</script>

<svelte:head>
	<title>Edit Surat Perintah Tugas — SI-PESONA</title>
</svelte:head>

<div class="mx-auto max-w-5xl p-4 md:p-6">
	<div class="mb-6">
		<a
			href={`/surat-tugas/${data.suratTugas.id}`}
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
			Kembali ke Detail SPT
		</a>
		<h1 class="mt-2 text-2xl font-bold text-gray-800">Edit Surat Perintah Tugas</h1>
		<p class="mt-1 text-sm text-gray-500">{data.suratTugas.perihal}</p>
	</div>

	{#if !isOperator}
		<div class="rounded-xl border border-red-100 bg-red-50 p-6 text-sm text-red-700">
			Anda tidak memiliki hak akses untuk mengubah Surat Perintah Tugas.
		</div>
	{:else}
		<SuratTugasForm mode="edit" initial={data.suratTugas} onSaved={handleSaved} />
	{/if}
</div>

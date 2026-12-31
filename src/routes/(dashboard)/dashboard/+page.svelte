<script lang="ts">
	import { user } from '$lib/stores/authStore';
	import HolidayStatusBanner from '$lib/components/holiday/HolidayStatusBanner.svelte';
</script>

<svelte:head>
	<title>Dashboard — SI-PESONA</title>
</svelte:head>

<div class="mx-auto max-w-6xl p-6">
	<h1 class="mb-2 text-2xl font-bold text-gray-800">Dashboard</h1>
	<p class="mb-8 text-gray-600">
		Selamat datang, <span class="font-medium text-blue-600">{$user?.nip || 'User'}</span>!
	</p>

	<HolidayStatusBanner />

	<div class="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
		<p class="text-sm text-gray-500">
			Dashboard masih kosong. Nanti akan diisi dengan statistik dan ringkasan.
		</p>
	</div>
</div>

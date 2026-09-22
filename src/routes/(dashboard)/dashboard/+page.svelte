<script lang="ts">
    import { user } from '$lib/stores/authStore';
</script>

<svelte:head>
    <title>Dashboard — SI-PESONA</title>
</svelte:head>

<div class="p-6 max-w-6xl mx-auto">
    <h1 class="text-2xl font-bold text-gray-800 mb-2">Dashboard</h1>
    <p class="text-gray-600 mb-8">
        Selamat datang, <span class="font-medium text-blue-600">{$user?.nip || 'User'}</span>!
    </p>

    <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <p class="text-gray-500 text-sm">
            Dashboard masih kosong. Nanti akan diisi dengan statistik dan ringkasan.
        </p>
    </div>
</div>
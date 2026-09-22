<script lang="ts">
    // (tidak ada script dulu, nanti kalau butuh)
</script>

<svelte:head>
    <title>SI-PESONA</title>
</svelte:head>

<div class="flex min-h-screen items-center justify-center bg-gray-100 px-4">
    <div class="rounded-lg bg-white p-8 shadow-lg text-center max-w-md w-full">
        <h1 class="text-3xl font-bold text-blue-600 mb-2">SI-PESONA</h1>
        <p class="text-gray-600 mb-8">Sistem Informasi SI-PESONA siap dikembangkan!</p>

        <a
            href="/login"
            class="inline-flex items-center justify-center gap-2
                   bg-blue-600 hover:bg-blue-700
                   text-white font-medium
                   px-6 py-2.5 rounded-lg
                   transition-colors"
        >
            <!-- Icon login -->
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
            </svg>
            Masuk ke Aplikasi
        </a>

        <p class="text-xs text-gray-400 mt-6">
            © 2026 SI-PESONA
        </p>
    </div>
</div>  
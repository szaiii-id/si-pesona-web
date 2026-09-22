<script lang="ts">
    import { goto } from '$app/navigation';
    import { user, authStore } from '$lib/stores/authStore';
    import { page } from '$app/stores';
    import { confirmDialog } from '$lib/stores/confirm.svelte';

    const pageTitles: Record<string, string> = {
        '/dashboard':              'Dashboard',
        '/satuan-kerja':           'Satuan Kerja',
        '/master-jenis':           'Jenis Jabatan',
        '/master-eselon':          'Eselon',
        '/master-jabatan':         'Jabatan',
        '/master-golongan':        'Golongan',
        '/master-status-pegawai':  'Status Pegawai',
        '/pegawai':                'Pegawai'
    };

    const currentPath = $derived($page.url.pathname);
    const pageTitle = $derived(pageTitles[currentPath] || 'SI-PESONA');

    async function handleLogout() {
        const confirmed = await confirmDialog.show(
            'Keluar dari Aplikasi',
            'Apakah Anda yakin ingin keluar? Anda perlu login kembali untuk mengakses sistem.'
        );
        if (!confirmed) return;
        authStore.logout();
        goto('/login');
    }

    function getInitial(nip: string | undefined): string {
        if (!nip) return '?';
        return nip.charAt(0).toUpperCase();
    }
</script>

<div class="fixed top-0 right-0 left-80 z-50 pl-6 pr-6 pt-4 pointer-events-none">
    <!-- 
      Dynamic Island Style:
      - h-16 (64px) — lebih tinggi dari sebelumnya
      - rounded-full — pill penuh
      - shadow-2xl — shadow dalam
      - px-7 — padding lebih lega
    -->
    <div class="pointer-events-auto
                h-16
                bg-white/95 backdrop-blur-2xl
                text-gray-800
                rounded-full
                shadow-2xl shadow-gray-300/40
                border border-gray-100
                flex items-center gap-4
                px-7
                transition-all duration-300
                hover:shadow-2xl hover:shadow-gray-300/60">

        <!-- KIRI: Page Title -->
        <div class="flex items-center gap-3 min-w-0 flex-1">
            <!-- Dot indicator dengan ring -->
            <span class="relative flex h-2.5 w-2.5 shrink-0">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500"></span>
            </span>
            <h2 class="text-sm font-semibold truncate text-gray-900 tracking-tight">
                {pageTitle}
            </h2>
        </div>

        <!-- KANAN: User + Keluar -->
        <div class="flex items-center gap-3 shrink-0">

            <!-- Divider -->
            <div class="w-px h-7 bg-gray-200 hidden sm:block"></div>

            <!-- User Info -->
            <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-700
                            flex items-center justify-center text-sm font-semibold text-white shrink-0
                            shadow-md shadow-blue-500/20
                            ring-2 ring-white">
                    {getInitial($user?.nip)}
                </div>
                <div class="text-left hidden sm:block">
                    <p class="text-xs font-semibold leading-none truncate max-w-[140px] text-gray-900">
                        {$user?.nip || 'User'}
                    </p>
                    <p class="text-[10px] text-gray-500 mt-1 capitalize">
                        {$user?.role || '-'}
                    </p>
                </div>
            </div>

            <!-- Divider -->
            <div class="w-px h-7 bg-gray-200"></div>

            <!-- Tombol Keluar -->
            <button
                onclick={handleLogout}
                class="flex items-center gap-2 px-4 py-2 rounded-full
                       text-xs font-semibold text-red-600
                       bg-red-50
                       hover:bg-red-100 hover:text-red-700
                       transition-all duration-200
                       active:scale-95"
            >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span class="hidden sm:inline">Keluar</span>
            </button>
        </div>
    </div>
</div>
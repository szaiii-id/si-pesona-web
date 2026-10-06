<script lang="ts">
    import { page } from '$app/stores';

    const menuGroups = [
        {
            title: 'Utama',
            items: [
                { label: 'Dashboard', href: '/dashboard', icon: 'home', enabled: true }
            ]
        },
        {
            title: 'Master Data',
            items: [
                { label: 'Satuan Kerja',      href: '/satuan-kerja',          icon: 'building',  enabled: true },
                { label: 'Jenis Jabatan',     href: '/master-jenis',          icon: 'tag',       enabled: true },
                { label: 'Eselon',            href: '/master-eselon',         icon: 'layers',    enabled: true },
                { label: 'Jabatan',           href: '/master-jabatan',        icon: 'briefcase', enabled: true },
                { label: 'Golongan',          href: '/master-golongan',       icon: 'award',     enabled: true },
                { label: 'Status Pegawai',    href: '/master-status-pegawai', icon: 'userCheck', enabled: true },
                { label: 'Master Jenis Cuti', href: '/master-jenis-cuti',     icon: 'tag',       enabled: true }
            ]
        },
        {
            title: 'Kepegawaian',
            items: [
                { label: 'Pegawai', href: '/pegawai', icon: 'users', enabled: true }
            ]
        },
        {
            title: 'Cuti',
            items: [
                { label: 'Pengajuan Cuti', href: '/cuti',       icon: 'calendar', enabled: true },
                { label: 'Kuota Cuti',     href: '/kuota-cuti', icon: 'award',    enabled: true }
            ]
        },
        {
            title: 'Sistem',
            items: [
                { label: 'Manajemen User', href: '/users', icon: 'users', enabled: true }
            ]
        }
    ];

    const icons: Record<string, string> = {
        home:      'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
        building:  'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4',
        tag:       'M7 7h.01M7 3h5a1.99 1.99 0 011.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.99 1.99 0 013 12V7a4 4 0 014-4z',
        layers:    'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10',
        briefcase: 'M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
        award:     'M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z',
        userCheck: 'M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M8.5 7a4 4 0 11-8 0 4 4 0 018 0zM17 11l2 2 4-4',
        users:     'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z',
        history:   'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
        calendar:  'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
        settings:  'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z'
    };

    function isActive(href: string): boolean {
        const path = $page.url.pathname;
        return path === href || path.startsWith(href + '/');
    }
</script>

<!--
    ✅ FIX: Sidebar HANYA tampil di desktop (≥1024px)
    - `hidden lg:flex` → sembunyikan di mobile, tampilkan di desktop
    - Hapus `pointer-events-none` → tidak perlu lagi karena mobile benar-benar hidden
    - Hapus `pointer-events-auto` di child → tidak perlu lagi
-->
<aside class="hidden lg:flex fixed left-0 top-0 bottom-0 z-40
              w-80 p-4 flex-col">

    <!-- Logo SI-PESONA -->
    <div class="mb-3 px-3 flex items-center gap-3">
        <div class="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700
                    flex items-center justify-center shadow-lg shadow-blue-500/30 shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
        </div>
        <div class="leading-tight">
            <h1 class="text-base font-bold text-gray-900 tracking-tight">SI-PESONA</h1>
            <p class="text-[10px] text-gray-400 font-medium">E-Office System</p>
        </div>
    </div>

    <!-- Panel Sidebar -->
    <div class="flex-1 flex flex-col
                bg-white rounded-2xl
                border border-gray-100
                shadow-xl shadow-gray-200/50
                overflow-hidden">

        <nav class="flex-1 overflow-y-auto px-3 py-5">
            {#each menuGroups as group, gi}
                <div class="{gi > 0 ? 'mt-6' : ''}">

                    <div class="px-3 mb-2 flex items-center gap-2">
                        <span class="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">
                            {group.title}
                        </span>
                        <span class="flex-1 h-px bg-gray-100"></span>
                    </div>

                    <div class="space-y-0.5">
                        {#each group.items as item}
                            {#if item.enabled}
                                <a
                                    href={item.href}
                                    class="group relative flex items-center gap-3 px-3 py-2.5 rounded-xl
                                           text-sm transition-all duration-200
                                           {isActive(item.href)
                                               ? 'bg-gradient-to-r from-blue-50 to-blue-50/40 text-blue-700 font-medium shadow-sm'
                                               : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}"
                                >
                                    {#if isActive(item.href)}
                                        <span class="absolute left-0 top-1/2 -translate-y-1/2
                                                     w-1 h-6 rounded-r-full bg-blue-600"></span>
                                    {/if}

                                    <div class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0
                                                transition-all duration-200
                                                {isActive(item.href)
                                                    ? 'bg-white shadow-sm'
                                                    : 'bg-transparent group-hover:bg-white'}">
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            class="h-4 w-4 transition-colors
                                                   {isActive(item.href) ? 'text-blue-600' : 'text-gray-400 group-hover:text-gray-600'}"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                            stroke-width="2"
                                        >
                                            <path stroke-linecap="round" stroke-linejoin="round" d={icons[item.icon]} />
                                        </svg>
                                    </div>

                                    <span class="flex-1 truncate">{item.label}</span>
                                </a>
                            {:else}
                                <div class="group relative flex items-center gap-3 px-3 py-2.5 rounded-xl
                                           text-sm text-gray-400 cursor-not-allowed">
                                    <div class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0">
                                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                            <path stroke-linecap="round" stroke-linejoin="round" d={icons[item.icon]} />
                                        </svg>
                                    </div>
                                    <span class="flex-1 truncate">{item.label}</span>
                                    <span class="text-[9px] px-2 py-0.5 bg-gray-100 text-gray-400 rounded-full font-semibold uppercase tracking-wide">
                                        Soon
                                    </span>
                                </div>
                            {/if}
                        {/each}
                    </div>
                </div>
            {/each}
        </nav>

        <div class="px-4 py-3 border-t border-gray-100">
            <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                    <span class="relative flex h-2 w-2">
                        <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span class="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                    </span>
                    <span class="text-[10px] text-gray-500 font-medium">Online</span>
                </div>
                <span class="text-[10px] text-gray-400 font-medium">v1.0</span>
            </div>
        </div>
    </div>
</aside>
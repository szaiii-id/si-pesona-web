<script lang="ts">
    import type { PageData } from './$types';
    import { goto } from '$app/navigation';
    import { userService } from '$lib/services/userService';
    import type { User, UserRole } from '$lib/types/user';
    import { user as authUser } from '$lib/stores/authStore';
    import { confirmDialog } from '$lib/stores/confirm.svelte';

    import UserFormModal from '$lib/components/users/UserFormModal.svelte';
    import EditUserModal from '$lib/components/users/EditUserModal.svelte';
    import ResetPasswordModal from '$lib/components/users/ResetPasswordModal.svelte';
    import DeleteUserModal from '$lib/components/users/DeleteUserModal.svelte';

    // ==========================================
    // 1. STATE INISIALISASI
    // ==========================================
    let { data }: { data: PageData } = $props();

    let listUser = $state<User[]>(data.userList.data ?? []);
    let pagination = $state(data.userList.pagination);
    let errorMessage = $state<string | null>(data.error ?? null);

    let searchInput = $state(data.search ?? '');
    let filterRole = $state<UserRole | ''>(data.role ?? '');
    let filterIsActive = $state<boolean | null>(data.isActive ?? null);

    // ==========================================
    // 1b. SYNC STATE SAAT DATA SERVER BERUBAH
    // ==========================================
    $effect(() => {
        listUser = data.userList.data ?? [];
        pagination = data.userList.pagination;
        errorMessage = data.error ?? null;
        searchInput = data.search ?? '';
        filterRole = data.role ?? '';
        filterIsActive = data.isActive ?? null;
    });

    // ==========================================
    // 1c. DEBOUNCE SEARCH
    // ==========================================
    let debounceTimer: ReturnType<typeof setTimeout>;

    $effect(() => {
        const trimmed = searchInput.trim();
        if (trimmed === (data.search ?? '')) return;

        clearTimeout(debounceTimer);

        debounceTimer = setTimeout(() => {
            applyFilter({ search: trimmed, page: 1 });
        }, 400);

        return () => clearTimeout(debounceTimer);
    });

    // ==========================================
    // 2. STATE MODAL
    // ==========================================
    let isCreateOpen = $state(false);
    let isEditOpen = $state(false);
    let isResetOpen = $state(false);
    let isDeleteOpen = $state(false);

    let selectedUser = $state<User | null>(null);

    // ==========================================
    // 3. HANDLER: FILTER & PAGINATION
    // ==========================================
    function applyFilter(overrides: Partial<{ search: string; role: UserRole | ''; isActive: boolean | null; page: number }> = {}) {
        const params = new URLSearchParams();

        const search = overrides.search ?? searchInput.trim();
        const role = overrides.role ?? filterRole;
        const isActive = overrides.isActive !== undefined ? overrides.isActive : filterIsActive;
        const page = overrides.page ?? 1;

        if (search) params.set('search', search);
        if (role) params.set('role', role);
        if (isActive !== null) params.set('is_active', String(isActive));
        params.set('page', String(page));
        params.set('limit', String(pagination.limit));

        goto(`/users?${params.toString()}`, { invalidateAll: true, keepFocus: true });
    }

    function resetSearch() {
        searchInput = '';
    }

    function goToPage(page: number) {
        if (page < 1 || page > pagination.total_pages) return;
        applyFilter({ page });
    }

    // ==========================================
    // 4. HANDLER: MODAL
    // ==========================================
    function openCreate() {
        isCreateOpen = true;
    }

    function openEdit(u: User) {
        selectedUser = u;
        isEditOpen = true;
    }

    function openReset(u: User) {
        selectedUser = u;
        isResetOpen = true;
    }

    function openDelete(u: User) {
        selectedUser = u;
        isDeleteOpen = true;
    }

    // ==========================================
    // 5. HANDLER: SUKSES AKSI
    // ==========================================
    function handleCreated() {
        isCreateOpen = false;
        goto('/users?page=1', { invalidateAll: true });
    }

    function handleUpdated(updated: User) {
        const idx = listUser.findIndex((u) => u.id === updated.id);
        if (idx !== -1) listUser[idx] = updated;
        isEditOpen = false;
        selectedUser = null;
    }

    function handleResetDone() {
        isResetOpen = false;
        selectedUser = null;
    }

    function handleDeleted(id: number) {
        listUser = listUser.filter((u) => u.id !== id);
        pagination = { ...pagination, total: Math.max(0, pagination.total - 1) };
        isDeleteOpen = false;
        selectedUser = null;
    }

    // ==========================================
    // 6. HELPER
    // ==========================================
    function roleBadgeClass(role: string): string {
        switch (role) {
            case 'admin':    return 'bg-red-100 text-red-800';
            case 'operator': return 'bg-amber-100 text-amber-800';
            case 'pimpinan': return 'bg-purple-100 text-purple-800';
            default:         return 'bg-blue-100 text-blue-800';
        }
    }

    function statusBadgeClass(isActive: boolean): string {
        return isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600';
    }

    function formatDate(iso: string | null): string {
        if (!iso) return '-';
        return new Date(iso).toLocaleString('id-ID', {
            day: '2-digit', month: 'short', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    }

    // Cek boleh hapus/edit user ini? (proteksi admin)
    function canModify(u: User): boolean {
        if ($authUser?.id === u.id) return false; // tidak bisa modify diri sendiri
        if ($authUser?.role === 'operator' && u.role === 'admin') return false; // operator tidak bisa modify admin
        return true;
    }
</script>

<div class="p-4 md:p-6 max-w-7xl mx-auto">
    <!-- Header -->
    <div class="mb-6">
        <h1 class="text-2xl font-bold text-gray-800">Manajemen User</h1>
        <p class="text-sm text-gray-500 mt-1">
            Kelola akun pengguna sistem — role, status, dan password
        </p>
    </div>

    <!-- Baris: Search + Filter + Tombol Tambah -->
    <div class="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 mb-4">
        <!-- Search -->
        <div class="relative flex-1 max-w-md">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>

            <input
                type="text"
                bind:value={searchInput}
                placeholder="Cari NIP atau nama..."
                class="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg
                       focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />

            {#if searchInput}
                <button
                    type="button"
                    onclick={resetSearch}
                    class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600
                           transition-colors p-1 rounded-full hover:bg-gray-100"
                    aria-label="Hapus pencarian"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            {/if}
        </div>

        <!-- Filter + Tambah -->
        <div class="flex items-center gap-2 shrink-0">
            <select
                value={filterRole}
                onchange={(e) => { filterRole = (e.currentTarget as HTMLSelectElement).value as UserRole | ''; applyFilter({ role: filterRole, page: 1 }); }}
                class="px-3 py-2.5 border border-gray-300 rounded-lg text-sm bg-white
                       focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            >
                <option value="">Semua Role</option>
                <option value="admin">Admin</option>
                <option value="operator">Operator</option>
                <option value="pegawai">Pegawai</option>
                <option value="pimpinan">Pimpinan</option>
            </select>

            <select
                value={filterIsActive === null ? '' : String(filterIsActive)}
                onchange={(e) => {
                    const v = (e.currentTarget as HTMLSelectElement).value;
                    filterIsActive = v === '' ? null : v === 'true';
                    applyFilter({ isActive: filterIsActive, page: 1 });
                }}
                class="px-3 py-2.5 border border-gray-300 rounded-lg text-sm bg-white
                       focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            >
                <option value="">Semua Status</option>
                <option value="true">Aktif</option>
                <option value="false">Nonaktif</option>
            </select>

            <button
                onclick={openCreate}
                class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium
                       transition-colors shadow-sm flex items-center justify-center gap-2"
            >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                Tambah User
            </button>
        </div>
    </div>

    <!-- Info sedang mencari -->
    {#if searchInput && searchInput.trim() !== (data.search ?? '')}
        <p class="text-xs text-gray-400 mb-4 ml-1 flex items-center gap-1">
            <svg class="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Mencari...
        </p>
    {/if}

    <!-- Alert Error -->
    {#if errorMessage}
        <div class="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded-r-md flex justify-between items-center">
            <p class="text-sm text-red-700">{errorMessage}</p>
            <button
                onclick={() => (errorMessage = null)}
                aria-label="Tutup error"
                class="text-red-500 hover:text-red-700"
            >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </div>
    {/if}

    <!-- Tabel -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse min-w-[900px]">
                <thead>
                    <tr class="bg-gray-50 border-b border-gray-100">
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider w-16">No.</th>
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">NIP</th>
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Nama</th>
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Role</th>
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Login Terakhir</th>
                        <th class="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right w-56">Aksi</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                    {#if listUser.length === 0 && !errorMessage}
                        <tr>
                            <td colspan="7" class="py-8 text-center text-gray-400 text-sm">
                                {data.search
                                    ? `Tidak ada user dengan kata kunci "${data.search}".`
                                    : 'Belum ada data user.'}
                            </td>
                        </tr>
                    {:else}
                        {#each listUser as u, index (u.id)}
                            <tr class="hover:bg-gray-50 transition-colors">
                                <td class="py-3 px-6 text-sm text-gray-500 font-medium">
                                    {(pagination.page - 1) * pagination.limit + index + 1}
                                </td>
                                <td class="py-3 px-6 text-sm text-gray-600 font-mono">
                                    {u.nip || '-'}
                                </td>
                                <td class="py-3 px-6 text-sm text-gray-800 font-medium">
                                    {u.nama}
                                </td>
                                <td class="py-3 px-6 text-sm">
                                    <span class="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium {roleBadgeClass(u.role)}">
                                        {u.role}
                                    </span>
                                </td>
                                <td class="py-3 px-6 text-sm">
                                    <span class="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium {statusBadgeClass(u.is_active)}">
                                        {u.is_active ? 'Aktif' : 'Nonaktif'}
                                    </span>
                                </td>
                                <td class="py-3 px-6 text-sm text-gray-500">
                                    {formatDate(u.last_login_at)}
                                </td>
                                <td class="py-3 px-6">
                                    <div class="flex items-center justify-end gap-1.5">
                                        {#if canModify(u)}
                                            <button
                                                onclick={() => openEdit(u)}
                                                class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                                                       text-blue-700 bg-blue-50 hover:bg-blue-100
                                                       transition-all duration-200"
                                                title="Edit User"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                                                    <path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                </svg>
                                                Edit
                                            </button>

                                            <button
                                                onclick={() => openReset(u)}
                                                class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                                                       text-amber-700 bg-amber-50 hover:bg-amber-100
                                                       transition-all duration-200"
                                                title="Reset Password"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                                                    <path stroke-linecap="round" stroke-linejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                                                </svg>
                                                Reset
                                            </button>

                                            <button
                                                onclick={() => openDelete(u)}
                                                class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                                                       text-red-700 bg-red-50 hover:bg-red-100
                                                       transition-all duration-200"
                                                title="Hapus User"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                                                    <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                </svg>
                                                Hapus
                                            </button>
                                        {:else}
                                            <span class="text-xs text-gray-400 italic">
                                                {u.id === $authUser?.id ? '(Anda)' : '(Admin protected)'}
                                            </span>
                                        {/if}
                                    </div>
                                </td>
                            </tr>
                        {/each}
                    {/if}
                </tbody>
            </table>
        </div>

        <!-- Pagination -->
        {#if pagination.total_pages > 1}
            <div class="px-6 py-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p class="text-sm text-gray-500">
                    Menampilkan {(pagination.page - 1) * pagination.limit + 1}–{Math.min(
                        pagination.page * pagination.limit,
                        pagination.total
                    )} dari {pagination.total} data
                </p>
                <div class="flex items-center gap-2">
                    <button
                        onclick={() => goToPage(pagination.page - 1)}
                        disabled={pagination.page <= 1}
                        class="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        Sebelumnya
                    </button>
                    <span class="px-3 py-1.5 text-sm text-gray-600 font-medium">
                        {pagination.page} / {pagination.total_pages}
                    </span>
                    <button
                        onclick={() => goToPage(pagination.page + 1)}
                        disabled={pagination.page >= pagination.total_pages}
                        class="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        Selanjutnya
                    </button>
                </div>
            </div>
        {/if}
    </div>
</div>

<!-- ============================================== -->
<!-- MODAL CREATE -->
<!-- ============================================== -->
<UserFormModal
    bind:isOpen={isCreateOpen}
    onSuccess={handleCreated}
    onClose={() => (isCreateOpen = false)}
/>

<!-- ============================================== -->
<!-- MODAL EDIT -->
<!-- ============================================== -->
<EditUserModal
    bind:isOpen={isEditOpen}
    user={selectedUser}
    onSuccess={handleUpdated}
    onClose={() => { isEditOpen = false; selectedUser = null; }}
/>

<!-- ============================================== -->
<!-- MODAL RESET PASSWORD -->
<!-- ============================================== -->
<ResetPasswordModal
    bind:isOpen={isResetOpen}
    user={selectedUser}
    onSuccess={handleResetDone}
    onClose={() => { isResetOpen = false; selectedUser = null; }}
/>

<!-- ============================================== -->
<!-- MODAL DELETE -->
<!-- ============================================== -->
<DeleteUserModal
    bind:isOpen={isDeleteOpen}
    user={selectedUser}
    onSuccess={handleDeleted}
    onClose={() => { isDeleteOpen = false; selectedUser = null; }}
/>
<script lang="ts">
    import Modal from '$lib/components/ui/Modal.svelte';
    import { userService } from '$lib/services/userService';
    import type { AvailablePegawai, CreateUserRequest, User, UserRole } from '$lib/types/user';

    interface Props {
        isOpen: boolean;
        onSuccess: (user: User) => void;
        onClose: () => void;
    }

    let { isOpen = $bindable(false), onSuccess, onClose }: Props = $props();

    // ==========================================
    // 1. STATE FORM
    // ==========================================
    let formPegawaiId = $state(0);
    let formRole = $state<UserRole>('pegawai');
    let formPassword = $state('');
    let formPasswordConfirm = $state('');

    let isSubmitting = $state(false);
    let formError = $state('');

    // ==========================================
    // 2. STATE PEGAWAI DROPDOWN
    // ==========================================
    let pegawaiSearch = $state('');
    let listPegawai = $state<AvailablePegawai[]>([]);
    let isLoadingPegawai = $state(false);
    let isDropdownOpen = $state(false);

    let debounceTimer: ReturnType<typeof setTimeout>;

    // ==========================================
    // 3. FETCH PEGAWAI (saat modal dibuka / search berubah)
    // ==========================================
    $effect(() => {
        if (!isOpen) return;

        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(async () => {
            isLoadingPegawai = true;
            try {
                listPegawai = await userService.getAvailablePegawai(pegawaiSearch, 50);
            } catch (err) {
                console.error('Gagal load pegawai:', err);
                listPegawai = [];
            } finally {
                isLoadingPegawai = false;
            }
        }, 300);

        return () => clearTimeout(debounceTimer);
    });

    // ==========================================
    // 4. RESET FORM SAAT MODAL DIBUKA
    // ==========================================
    $effect(() => {
        if (isOpen) {
            formPegawaiId = 0;
            formRole = 'pegawai';
            formPassword = '';
            formPasswordConfirm = '';
            formError = '';
            pegawaiSearch = '';
            isDropdownOpen = false;
        }
    });

    // ==========================================
    // 5. VALIDASI
    // ==========================================
    let isFormValid = $derived(
        formPegawaiId > 0 &&
        formPassword.length >= 8 &&
        formPassword === formPasswordConfirm
    );

    // ==========================================
    // 6. HANDLER: PILIH PEGAWAI
    // ==========================================
    function selectPegawai(p: AvailablePegawai) {
        formPegawaiId = p.id;
        pegawaiSearch = `${p.nip} — ${p.nama}`;
        isDropdownOpen = false;
    }

    function clearPegawai() {
        formPegawaiId = 0;
        pegawaiSearch = '';
        isDropdownOpen = true;
    }

    // ==========================================
    // 7. HANDLER: SUBMIT
    // ==========================================
    async function handleSubmit(event: Event) {
        event.preventDefault();
        if (isSubmitting || !isFormValid) return;

        isSubmitting = true;
        formError = '';

        try {
            const payload: CreateUserRequest = {
                pegawai_id: formPegawaiId,
                role: formRole,
                password: formPassword
            };

            const created = await userService.create(payload);
            onSuccess(created);
        } catch (err: unknown) {
            formError = err instanceof Error ? err.message : 'Gagal membuat user.';
        } finally {
            isSubmitting = false;
        }
    }

    function handleClose() {
        onClose();
    }
</script>

<Modal
    isOpen={isOpen}
    title="Tambah User"
    onClose={handleClose}
    maxWidth="max-w-lg"
>
    <form onsubmit={handleSubmit} class="space-y-4">

        <!-- Field 1: Pegawai (searchable dropdown) -->
        <div class="relative">
            <label class="block text-sm font-medium text-gray-700 mb-1">
                Pegawai <span class="text-red-500">*</span>
            </label>

            <div class="relative">
                <input
                    type="text"
                    bind:value={pegawaiSearch}
                    oninput={() => { formError = ''; isDropdownOpen = true; if (pegawaiSearch === '') formPegawaiId = 0; }}
                    onfocus={() => (isDropdownOpen = true)}
                    placeholder="Cari NIP atau nama pegawai..."
                    class="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg outline-none
                           focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                    autocomplete="off"
                />

                {#if formPegawaiId > 0}
                    <button
                        type="button"
                        onclick={clearPegawai}
                        class="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                        aria-label="Hapus pilihan"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                {/if}
            </div>

            <!-- Dropdown hasil -->
            {#if isDropdownOpen && formPegawaiId === 0}
                <div class="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                    {#if isLoadingPegawai}
                        <div class="px-3 py-2 text-sm text-gray-400 italic">Memuat...</div>
                    {:else if listPegawai.length === 0}
                        <div class="px-3 py-2 text-sm text-gray-400 italic">
                            {pegawaiSearch ? 'Tidak ada pegawai ditemukan.' : 'Ketik untuk mencari pegawai.'}
                        </div>
                    {:else}
                        {#each listPegawai as p (p.id)}
                            <button
                                type="button"
                                onclick={() => selectPegawai(p)}
                                class="w-full text-left px-3 py-2 hover:bg-blue-50 transition-colors text-sm
                                       border-b border-gray-50 last:border-0"
                            >
                                <span class="font-mono text-gray-500 text-xs">{p.nip}</span>
                                <span class="ml-2 text-gray-800">{p.nama}</span>
                            </button>
                        {/each}
                    {/if}
                </div>
            {/if}

            <p class="text-xs text-gray-400 mt-1">
                Hanya pegawai yang belum punya akun yang muncul.
            </p>
        </div>

        <!-- Field 2: Role -->
        <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
                Role <span class="text-red-500">*</span>
            </label>
            <select
                bind:value={formRole}
                class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none bg-white
                       focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
            >
                <option value="pegawai">Pegawai</option>
                <option value="operator">Operator</option>
                <option value="pimpinan">Pimpinan</option>
                <option value="admin">Admin</option>
            </select>
        </div>

        <!-- Field 3: Password -->
        <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
                Password <span class="text-red-500">*</span>
            </label>
            <input
                type="password"
                bind:value={formPassword}
                oninput={() => (formError = '')}
                placeholder="Minimal 8 karakter"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none
                       focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
            />
            {#if formPassword.length > 0 && formPassword.length < 8}
                <p class="text-xs text-amber-600 mt-1">Password minimal 8 karakter</p>
            {/if}
        </div>

        <!-- Field 4: Konfirmasi Password -->
        <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
                Konfirmasi Password <span class="text-red-500">*</span>
            </label>
            <input
                type="password"
                bind:value={formPasswordConfirm}
                oninput={() => (formError = '')}
                placeholder="Ulangi password"
                class="w-full px-3 py-2 border rounded-lg outline-none text-sm
                       {formPasswordConfirm.length > 0 && formPassword !== formPasswordConfirm
                           ? 'border-red-400 focus:ring-2 focus:ring-red-200'
                           : 'border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500'}"
            />
            {#if formPasswordConfirm.length > 0 && formPassword !== formPasswordConfirm}
                <p class="text-xs text-red-500 mt-1">Password tidak cocok</p>
            {/if}
        </div>

        <!-- Info -->
        <div class="bg-sky-50 border border-sky-100 rounded-lg p-3">
            <p class="text-xs text-sky-700 leading-relaxed">
                💡 User wajib ganti password saat login pertama.
            </p>
        </div>

        <!-- Error -->
        {#if formError}
            <div class="bg-red-50 border-l-4 border-red-500 p-3 rounded-r-md">
                <p class="text-sm text-red-700">{formError}</p>
            </div>
        {/if}

        <!-- Actions -->
        <div class="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button
                type="button"
                onclick={handleClose}
                class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
                Batal
            </button>
            <button
                type="submit"
                disabled={isSubmitting || !isFormValid}
                class="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg transition-colors flex items-center
                       disabled:opacity-50 disabled:cursor-not-allowed hover:enabled:bg-blue-700"
            >
                {#if isSubmitting}
                    <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Menyimpan...
                {:else}
                    Simpan
                {/if}
            </button>
        </div>
    </form>
</Modal>
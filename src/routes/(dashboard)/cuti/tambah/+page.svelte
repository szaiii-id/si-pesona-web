<script lang="ts">
    import { goto } from '$app/navigation';
    import type { PageData } from './$types';
    import { pengajuanCutiService } from '$lib/services/pengajuanCutiService';
    import { pegawaiService } from '$lib/services/pegawaiService';
    import type { Pegawai } from '$lib/types/pegawai';
    import { user } from '$lib/stores/authStore';

    let { data }: { data: PageData } = $props();

    // ==========================================
    // ✅ CEK ROLE — admin bisa pilih siapa saja
    // ==========================================
    let isAdmin = $derived($user?.role === 'admin');
    let userPegawaiID = $derived($user?.pegawai_id ?? 0);
    let userNama = $derived($user?.nama ?? '-');
    let userNIP = $derived($user?.nip ?? '-');

    let form = $state({
        pegawai_id: 0,
        jenis_cuti_id: 0,
        alasan: '',
        tanggal_mulai: '',
        tanggal_selesai: '',
        alamat_selama_cuti: '',
        telepon_selama_cuti: '',
        nomor_urut_surat: '',
        tanggal_surat: new Date().toISOString().split('T')[0]
    });

    // ✅ Auto-set pegawai_id kalau bukan admin
    $effect(() => {
        if (!isAdmin && userPegawaiID > 0) {
            form.pegawai_id = userPegawaiID;
        }
    });

    let isSubmitting = $state(false);
    let errorMessage = $state<string | null>(null);

    // ==========================================
    // SEARCH PEGAWAI — SERVER-SIDE (admin only)
    // ==========================================
    let pegawaiSearch = $state('');
    let pegawaiDropdownOpen = $state(false);
    let pegawaiResults = $state<Pegawai[]>(data.pegawaiList ?? []);
    let isSearchingPegawai = $state(false);

    let selectedPegawai = $state<Pegawai | null>(null);

    // Debounce search
    let debounceTimer: ReturnType<typeof setTimeout>;

    async function searchPegawai(q: string) {
        isSearchingPegawai = true;
        try {
            const res = await pegawaiService.getAll(q, 1, 50);
            pegawaiResults = res.data ?? [];
        } catch {
            pegawaiResults = [];
        } finally {
            isSearchingPegawai = false;
        }
    }

    $effect(() => {
        // ✅ Hanya fetch kalau admin
        if (!isAdmin) return;

        const q = pegawaiSearch.trim();

        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            searchPegawai(q);
        }, 300);

        return () => clearTimeout(debounceTimer);
    });

    function selectPegawai(p: Pegawai) {
        form.pegawai_id = p.id;
        selectedPegawai = p;
        pegawaiSearch = '';
        pegawaiDropdownOpen = false;
    }

    function clearPegawai() {
        form.pegawai_id = 0;
        selectedPegawai = null;
    }

    // Total hari kalender
    let jumlahHariKalender = $derived.by(() => {
        if (!form.tanggal_mulai || !form.tanggal_selesai) return 0;
        const mulai = new Date(form.tanggal_mulai);
        const selesai = new Date(form.tanggal_selesai);
        const diff = Math.ceil((selesai.getTime() - mulai.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        return diff > 0 ? diff : 0;
    });

    async function handleSubmit(e: Event) {
        e.preventDefault();
        if (isSubmitting) return;

        isSubmitting = true;
        errorMessage = null;

        try {
            const result = await pengajuanCutiService.create({
                pegawai_id: form.pegawai_id,
                jenis_cuti_id: form.jenis_cuti_id,
                alasan: form.alasan,
                tanggal_mulai: form.tanggal_mulai,
                tanggal_selesai: form.tanggal_selesai,
                alamat_selama_cuti: form.alamat_selama_cuti,
                telepon_selama_cuti: form.telepon_selama_cuti,
                nomor_urut_surat: form.nomor_urut_surat,
                tanggal_surat: form.tanggal_surat,
                tanggal_libur: []
            });

            goto(`/cuti/${result.id}`);
        } catch (err: any) {
            errorMessage = err.message || 'Gagal menyimpan pengajuan cuti.';
        } finally {
            isSubmitting = false;
        }
    }
</script>

<div class="p-4 md:p-6 max-w-4xl mx-auto">
    <!-- Header -->
    <div class="mb-6">
        <a href="/cuti" class="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Kembali ke Daftar Cuti
        </a>
        <h1 class="text-2xl font-bold text-gray-800 mt-2">Tambah Pengajuan Cuti</h1>
        <p class="text-sm text-gray-500 mt-1">Isi data pengajuan cuti pegawai</p>
    </div>

    {#if errorMessage}
        <div class="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded-r-md">
            <p class="text-sm text-red-700">{errorMessage}</p>
        </div>
    {/if}

    <form onsubmit={handleSubmit} class="space-y-4">
        <!-- ============================================ -->
        <!-- DATA PEGAWAI — Conditional by Role -->
        <!-- ============================================ -->
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <h2 class="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Data Pegawai</h2>

            {#if isAdmin}
                <!-- ✅ ADMIN: Dropdown pilih pegawai -->
                {#if selectedPegawai}
                    <div class="flex items-center justify-between p-3 bg-blue-50 border border-blue-100 rounded-lg">
                        <div>
                            <p class="text-sm font-medium text-gray-800">{selectedPegawai.nama}</p>
                            <p class="text-xs text-gray-500 font-mono">{selectedPegawai.nip}</p>
                        </div>
                        <button
                            type="button"
                            onclick={clearPegawai}
                            class="text-xs text-blue-700 hover:text-blue-900 font-medium"
                        >
                            Ganti
                        </button>
                    </div>
                {:else}
                    <div class="relative">
                        <input
                            type="text"
                            bind:value={pegawaiSearch}
                            onfocus={() => (pegawaiDropdownOpen = true)}
                            placeholder="Ketik nama atau NIP pegawai..."
                            class="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />

                        {#if pegawaiDropdownOpen}
                            <div class="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
                                {#if isSearchingPegawai}
                                    <div class="px-3 py-2 text-sm text-gray-400">Mencari...</div>
                                {:else if pegawaiResults.length === 0}
                                    <div class="px-3 py-2 text-sm text-gray-400">Tidak ada pegawai yang cocok.</div>
                                {:else}
                                    {#each pegawaiResults as p (p.id)}
                                        <button
                                            type="button"
                                            onclick={() => selectPegawai(p)}
                                            class="w-full text-left px-3 py-2 hover:bg-gray-50 border-b border-gray-50 last:border-b-0"
                                        >
                                            <p class="text-sm font-medium text-gray-800">{p.nama}</p>
                                            <p class="text-xs text-gray-500 font-mono">{p.nip}</p>
                                        </button>
                                    {/each}
                                {/if}
                            </div>
                        {/if}
                    </div>
                    <p class="text-xs text-gray-500 mt-1">
                        Ketik untuk mencari dari seluruh pegawai.
                    </p>
                {/if}
            {:else}
                <!-- ✅ NON-ADMIN: Tampilkan diri sendiri (read-only) -->
                <div class="flex items-center justify-between p-3 bg-gray-50 border border-gray-200 rounded-lg">
                    <div>
                        <p class="text-sm font-medium text-gray-800">{userNama}</p>
                        <p class="text-xs text-gray-500 font-mono">{userNIP}</p>
                    </div>
                    <span class="text-xs text-gray-500 italic">Otomatis</span>
                </div>
                <p class="text-xs text-gray-500 mt-1">
                    Anda hanya bisa mengajukan cuti untuk diri sendiri.
                </p>
            {/if}
        </div>

        <!-- Data Cuti -->
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <h2 class="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Data Cuti</h2>

            <div class="space-y-4">
                <div>
                    <label for="jenis_cuti_id" class="block text-sm font-medium text-gray-700 mb-1">
                        Jenis Cuti <span class="text-red-500">*</span>
                    </label>
                    <select
                        id="jenis_cuti_id"
                        bind:value={form.jenis_cuti_id}
                        required
                        class="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        <option value={0} disabled>Pilih jenis cuti</option>
                        {#each data.jenisCutiList as jc}
                            <option value={jc.id}>{jc.nama}</option>
                        {/each}
                    </select>
                </div>

                <div>
                    <label for="alasan" class="block text-sm font-medium text-gray-700 mb-1">
                        Alasan Cuti <span class="text-red-500">*</span>
                    </label>
                    <textarea
                        id="alasan"
                        bind:value={form.alasan}
                        required
                        rows="3"
                        placeholder="cth: Kepentingan keluarga"
                        class="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    ></textarea>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label for="tanggal_mulai" class="block text-sm font-medium text-gray-700 mb-1">
                            Tanggal Mulai <span class="text-red-500">*</span>
                        </label>
                        <input
                            id="tanggal_mulai"
                            type="date"
                            bind:value={form.tanggal_mulai}
                            required
                            class="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <div>
                        <label for="tanggal_selesai" class="block text-sm font-medium text-gray-700 mb-1">
                            Tanggal Selesai <span class="text-red-500">*</span>
                        </label>
                        <input
                            id="tanggal_selesai"
                            type="date"
                            bind:value={form.tanggal_selesai}
                            required
                            class="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                </div>

                {#if jumlahHariKalender > 0}
                    <div class="bg-blue-50 border border-blue-100 rounded-lg p-3">
                        <p class="text-sm text-blue-700">
                            Total hari kalender: <strong>{jumlahHariKalender} hari</strong>
                        </p>
                        <p class="text-xs text-blue-600 mt-1">
                            Hari kerja final akan dihitung otomatis oleh sistem (mengurangi weekend & libur).
                        </p>
                    </div>
                {/if}
            </div>
        </div>

        <!-- Selama Cuti -->
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <h2 class="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Selama Cuti</h2>

            <div class="space-y-4">
                <div>
                    <label for="alamat" class="block text-sm font-medium text-gray-700 mb-1">
                        Alamat Selama Cuti <span class="text-red-500">*</span>
                    </label>
                    <textarea
                        id="alamat"
                        bind:value={form.alamat_selama_cuti}
                        required
                        rows="2"
                        placeholder="cth: Jl. Ahmad Yani KM 5, Banjarmasin"
                        class="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    ></textarea>
                </div>

                <div>
                    <label for="telepon" class="block text-sm font-medium text-gray-700 mb-1">
                        Telepon Selama Cuti <span class="text-red-500">*</span>
                    </label>
                    <input
                        id="telepon"
                        type="text"
                        bind:value={form.telepon_selama_cuti}
                        required
                        placeholder="cth: 081234567890"
                        class="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
            </div>
        </div>

        <!-- Surat -->
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <h2 class="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Surat</h2>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label for="nomor_urut" class="block text-sm font-medium text-gray-700 mb-1">
                        Nomor Urut Surat
                    </label>
                    <input
                        id="nomor_urut"
                        type="text"
                        bind:value={form.nomor_urut_surat}
                        placeholder="cth: 1893"
                        class="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <p class="text-xs text-gray-500 mt-1">Kosongkan kalau belum ada nomor.</p>
                </div>
                <div>
                    <label for="tanggal_surat" class="block text-sm font-medium text-gray-700 mb-1">
                        Tanggal Surat <span class="text-red-500">*</span>
                    </label>
                    <input
                        id="tanggal_surat"
                        type="date"
                        bind:value={form.tanggal_surat}
                        required
                        class="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
            </div>
        </div>

        <!-- Aksi -->
        <div class="flex flex-wrap gap-3 justify-end">
            <a
                href="/cuti"
                class="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
                Batal
            </a>
            <button
                type="submit"
                disabled={isSubmitting || !form.pegawai_id || !form.jenis_cuti_id}
                class="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
            >
                {isSubmitting ? 'Menyimpan...' : 'Simpan Pengajuan'}
            </button>
        </div>
    </form>
</div>
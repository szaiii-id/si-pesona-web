<script lang="ts">
    import { goto } from '$app/navigation';
    import type { PageData } from './$types';
    import { pengajuanCutiService } from '$lib/services/pengajuanCutiService';

    let { data }: { data: PageData } = $props();

    let form = $state({
        jenis_cuti_id: data.cuti.jenis_cuti_id,
        alasan: data.cuti.alasan,
        tanggal_mulai: data.cuti.tanggal_mulai,
        tanggal_selesai: data.cuti.tanggal_selesai,
        alamat_selama_cuti: data.cuti.alamat_selama_cuti,
        telepon_selama_cuti: data.cuti.telepon_selama_cuti,
        nomor_urut_surat: data.cuti.nomor_urut_surat || '',
        tanggal_surat: data.cuti.tanggal_surat
    });

    let isSubmitting = $state(false);
    let errorMessage = $state<string | null>(null);

    // Hitung jumlah hari kalender (simple)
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
            await pengajuanCutiService.update(data.cuti.id, {
                jenis_cuti_id: form.jenis_cuti_id,
                alasan: form.alasan,
                tanggal_mulai: form.tanggal_mulai,
                tanggal_selesai: form.tanggal_selesai,
                alamat_selama_cuti: form.alamat_selama_cuti,
                telepon_selama_cuti: form.telepon_selama_cuti,
                nomor_urut_surat: form.nomor_urut_surat,
                tanggal_surat: form.tanggal_surat,
                tanggal_libur: data.cuti.tanggal_libur // tetap
            });

            goto(`/cuti/${data.cuti.id}`);
        } catch (err: any) {
            errorMessage = err.message || 'Gagal menyimpan perubahan.';
        } finally {
            isSubmitting = false;
        }
    }
</script>

<div class="p-4 md:p-6 max-w-4xl mx-auto">
    <!-- Header -->
    <div class="mb-6">
        <a
            href={`/cuti/${data.cuti.id}`}
            class="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1"
        >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Kembali ke Detail
        </a>
        <h1 class="text-2xl font-bold text-gray-800 mt-2">Edit Pengajuan Cuti</h1>
        <p class="text-sm text-gray-500 mt-1">
            {data.cuti.nama_pegawai} — {data.cuti.nip}
        </p>
    </div>

    {#if errorMessage}
        <div class="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded-r-md">
            <p class="text-sm text-red-700">{errorMessage}</p>
        </div>
    {/if}

    <form onsubmit={handleSubmit} class="space-y-4">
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

                <div class="bg-blue-50 border border-blue-100 rounded-lg p-3">
                    <p class="text-sm text-blue-700">
                        Total hari kalender: <strong>{jumlahHariKalender} hari</strong>
                    </p>
                    <p class="text-xs text-blue-600 mt-1">
                        Jumlah hari kerja final akan dihitung ulang oleh sistem (mengurangi weekend & libur).
                    </p>
                </div>
            </div>
        </div>

        <!-- Alamat Selama Cuti -->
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
                href={`/cuti/${data.cuti.id}`}
                class="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
                Batal
            </a>
            <button
                type="submit"
                disabled={isSubmitting}
                class="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
            >
                {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
        </div>
    </form>
</div>
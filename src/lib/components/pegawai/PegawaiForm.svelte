<script lang="ts">
    import Modal from '$lib/components/ui/Modal.svelte';
    import { pegawaiService } from '$lib/services/pegawaiService';
    import type {
        Pegawai,
        CreatePegawaiRequest,
        UpdatePegawaiRequest
    } from '$lib/types/pegawai';
    import type { StatusPegawai } from '$lib/types/status_pegawai';
    import type { Golongan } from '$lib/types/golongan';
    import type { Jabatan } from '$lib/types/jabatan';
    import type { Satker } from '$lib/types/satker';

    interface Props {
        isOpen: boolean;
        mode: 'tambah' | 'edit';
        pegawai?: Pegawai | null;

        listStatus: StatusPegawai[];
        listGolongan: Golongan[];
        listJabatan: Jabatan[];
        listSatker: Satker[];

        onSuccess: (pegawai: Pegawai, mode: 'tambah' | 'edit') => void;
        onClose: () => void;
    }

    let {
        isOpen = $bindable(false),
        mode,
        pegawai = null,
        listStatus,
        listGolongan,
        listJabatan,
        listSatker,
        onSuccess,
        onClose
    }: Props = $props();

    let formBikinAkun = $state(false);
    let formNIP = $state('');
    let formPassword = $state('');
    let formRole = $state<'admin' | 'pegawai' | 'pimpinan'>('pegawai');

    let formStatusId = $state(0);
    let formGelarDepan = $state('');
    let formNama = $state('');
    let formGelarBelakang = $state('');
    let formNamaPanggilan = $state('');
    let formPendidikanAkhir = $state('');
    let formAvatarURL = $state('');
    let formTglBerhenti = $state('');

    let formGolonganId = $state(0);
    let formTMTGolongan = $state('');
    let formNomorSKGolongan = $state('');

    let formJabatanId = $state(0);
    let formSatkerId = $state(0);
    let formTMTJabatan = $state('');
    let formNomorSKJabatan = $state('');

    let isSubmitting = $state(false);
    let formError = $state('');
    let formId = $state(0);

    // ==========================================
    // DERIVED: Deteksi apakah golongan terpilih = PJLP
    // ==========================================
    // PJLP = golongan dengan kategori 'PJLP'.
    // Kalau PJLP → field identitas berubah jadi NIK KTP (16 digit).
    let isPJLP = $derived.by(() => {
        if (!formGolonganId) return false;
        const g = listGolongan.find((x) => x.id === formGolonganId);
        return g?.kategori === 'PJLP';
    });

    // ==========================================
    // SORT SATKER HIERARKI (untuk dropdown)
    // ==========================================
    // Susun flat list jadi urutan hierarki (parent dulu, lalu children dengan indentasi).
    type SatkerOption = Satker & { level: number; label: string };

    let satkerOptions = $derived.by((): SatkerOption[] => {
        // 1. Bikin map ID → Satker
        const map = new Map<number, Satker>();
        for (const s of listSatker) {
            map.set(s.id, s);
        }

        // 2. Bikin map parent_id → children
        const childrenMap = new Map<number | null, Satker[]>();
        for (const s of listSatker) {
            const key = s.parent_id ?? null;
            if (!childrenMap.has(key)) childrenMap.set(key, []);
            childrenMap.get(key)!.push(s);
        }

        // 3. Traverse dari root (parent_id = null)
        const result: SatkerOption[] = [];

        function traverse(parentID: number | null, level: number) {
            const children = childrenMap.get(parentID) ?? [];
            // Sort by alias/nama
            children.sort((a, b) => {
                const aName = (a.alias ?? a.nama_satuan_kerja).toLowerCase();
                const bName = (b.alias ?? b.nama_satuan_kerja).toLowerCase();
                return aName.localeCompare(bName);
            });

            for (const s of children) {
                const displayLabel = s.alias
                    ? `${s.alias} — ${s.nama_satuan_kerja}`
                    : s.nama_satuan_kerja;

                result.push({ ...s, level, label: displayLabel });
                traverse(s.id, level + 1);
            }
        }

        traverse(null, 0);
        return result;
    });

    // ==========================================
    // EFFECT: Reset form saat modal dibuka / pegawai berubah
    // ==========================================
    $effect(() => {
        if (!isOpen) return;

        if (mode === 'edit' && pegawai) {
            formId = pegawai.id;
            formBikinAkun = false;
            formNIP = pegawai.nip;
            formPassword = '';
            formRole = 'pegawai';
            formStatusId = pegawai.status_pegawai_id;
            formGelarDepan = pegawai.gelar_depan;
            formNama = pegawai.nama;
            formGelarBelakang = pegawai.gelar_belakang;
            formNamaPanggilan = pegawai.nama_panggilan;
            formPendidikanAkhir = pegawai.pendidikan_akhir;
            formAvatarURL = pegawai.avatar_url;
            formTglBerhenti = pegawai.tgl_berhenti ?? '';

            formGolonganId = 0;
            formTMTGolongan = '';
            formNomorSKGolongan = '';
            formJabatanId = 0;
            formSatkerId = 0;
            formTMTJabatan = '';
            formNomorSKJabatan = '';
        } else {
            formId = 0;
            formBikinAkun = false;
            formNIP = '';
            formPassword = '';
            formRole = 'pegawai';
            formStatusId = 0;
            formGelarDepan = '';
            formNama = '';
            formGelarBelakang = '';
            formNamaPanggilan = '';
            formPendidikanAkhir = '';
            formAvatarURL = '';
            formTglBerhenti = '';

            formGolonganId = 0;
            formTMTGolongan = '';
            formNomorSKGolongan = '';
            formJabatanId = 0;
            formSatkerId = 0;
            formTMTJabatan = '';
            formNomorSKJabatan = '';
        }
        formError = '';
    });

    // ==========================================
    // VALIDASI
    // ==========================================
    let isFormValid = $derived.by(() => {
        // ─── Validasi identitas: NIK (16 digit) atau NIP (5-30 digit) ───
        if (isPJLP) {
            // PJLP: NIK wajib 16 digit
            if (!/^\d{16}$/.test(formNIP.trim())) return false;
        } else {
            // PNS/PPPK: NIP minimal 5 digit
            if (formNIP.trim().length < 5) return false;
        }

        // ─── Validasi dasar ───
        if (formNama.trim().length < 2) return false;
        if (formStatusId <= 0) return false;

        // ─── Untuk mode edit, cukup validasi dasar ───
        if (mode === 'edit') return true;

        // ─── Untuk mode tambah, validasi riwayat awal ───
        if (
            formGolonganId <= 0 ||
            formTMTGolongan.length === 0 ||
            formJabatanId <= 0 ||
            formSatkerId <= 0 ||
            formTMTJabatan.length === 0
        ) {
            return false;
        }

        // ─── Validasi akun login (kalau dicentang) ───
        if (formBikinAkun && formPassword.length < 8) return false;

        return true;
    });

    // ==========================================
    // HANDLER: Saat ganti golongan
    // ==========================================
    // Reset NIP/NIK saat ganti golongan (PNS ↔ PJLP).
    // Supaya tidak ada sisa input lama yang tidak valid.
    function handleGolonganChange(event: Event) {
        formError = '';

        const select = event.target as HTMLSelectElement;
        const newGolonganId = Number(select.value);

        // Cek kategori LAMA (sebelum di-update)
        const oldGolongan = listGolongan.find(g => g.id === formGolonganId);
        const newGolongan = listGolongan.find(g => g.id === newGolonganId);

        const oldKategori = oldGolongan?.kategori;
        const newKategori = newGolongan?.kategori;

        // Reset NIP HANYA kalau kategori berubah antara PNS/PPPK ↔ PJLP
        if (oldKategori && newKategori && oldKategori !== newKategori) {
            formNIP = '';
        }
    }

    // ==========================================
    // SUBMIT
    // ==========================================
    async function handleSubmit(event: Event) {
        event.preventDefault();
        if (isSubmitting) return;
        if (!isFormValid) return;

        isSubmitting = true;
        formError = '';

        try {
            if (mode === 'tambah') {
                const payload: CreatePegawaiRequest = {
                    nip: formNIP.trim(),
                    status_pegawai_id: formStatusId,
                    nama: formNama.trim(),
                    gelar_depan: formGelarDepan.trim(),
                    gelar_belakang: formGelarBelakang.trim(),
                    nama_panggilan: formNamaPanggilan.trim(),
                    pendidikan_akhir: formPendidikanAkhir.trim(),
                    avatar_url: formAvatarURL.trim(),
                    tgl_berhenti: formTglBerhenti || '',

                    golongan_id: formGolonganId,
                    tmt_golongan: formTMTGolongan,
                    nomor_sk_golongan: formNomorSKGolongan.trim(),

                    jabatan_id: formJabatanId,
                    satuan_kerja_id: formSatkerId,
                    tmt_jabatan: formTMTJabatan,
                    nomor_sk_jabatan: formNomorSKJabatan.trim()
                };

                if (formBikinAkun) {
                    payload.password = formPassword;
                    payload.role = formRole;
                }

                const created = await pegawaiService.create(payload);
                onSuccess(created, 'tambah');
            } else {
                const payload: UpdatePegawaiRequest = {
                    status_pegawai_id: formStatusId,
                    nama: formNama.trim(),
                    gelar_depan: formGelarDepan.trim(),
                    gelar_belakang: formGelarBelakang.trim(),
                    nama_panggilan: formNamaPanggilan.trim(),
                    pendidikan_akhir: formPendidikanAkhir.trim(),
                    avatar_url: formAvatarURL.trim(),
                    tgl_berhenti: formTglBerhenti || ''
                };

                const updated = await pegawaiService.update(formId, payload);
                onSuccess(updated, 'edit');
            }
        } catch (error: unknown) {
            formError =
                error instanceof Error
                    ? error.message
                    : 'Terjadi kesalahan saat menyimpan data.';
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
    title={mode === 'tambah' ? 'Tambah Pegawai' : 'Edit Pegawai'}
    onClose={handleClose}
    maxWidth="max-w-5xl"
>
    <form onsubmit={handleSubmit} class="space-y-4 max-h-[70vh] overflow-y-auto pr-1">

        <div class="border-b border-gray-100 pb-3">
            <h3 class="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Data Pegawai
            </h3>
        </div>

        <!-- NIP / NIK (kondisional) -->
        <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
                {isPJLP ? 'NIK KTP' : 'NIP'} <span class="text-red-500">*</span>
                {#if isPJLP}
                    <span class="text-xs text-blue-600 font-normal ml-1">
                        (16 digit sesuai KTP)
                    </span>
                {/if}
            </label>
            <input
                type="text"
                bind:value={formNIP}
                oninput={() => (formError = '')}
                placeholder={isPJLP ? '3201234567890001' : '199001012020011001'}
                maxlength={isPJLP ? 16 : 30}
                class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none
                       focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
            />
            {#if isPJLP}
                <p class="text-xs text-gray-500 mt-1">
                    Masukkan <strong>16 digit NIK</strong> sesuai KTP. NIK akan dipakai
                    sebagai identitas PJLP.
                </p>
            {:else}
                <p class="text-xs text-gray-400 mt-1">
                    Nomor Induk Pegawai — hanya digit, 5-30 karakter
                </p>
            {/if}
        </div>

        <div class="grid grid-cols-12 gap-3">
            <div class="col-span-3">
                <label class="block text-sm font-medium text-gray-700 mb-1">Gelar Depan</label>
                <input
                    type="text"
                    bind:value={formGelarDepan}
                    placeholder="Dr."
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
            </div>
            <div class="col-span-6">
                <label class="block text-sm font-medium text-gray-700 mb-1">
                    Nama <span class="text-red-500">*</span>
                </label>
                <input
                    type="text"
                    bind:value={formNama}
                    oninput={() => (formError = '')}
                    placeholder="Nama lengkap"
                    class="w-full px-3 py-2 border rounded-lg outline-none
                           {formError ? 'border-red-500 focus:ring-2 focus:ring-red-200' : 'border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500'}"
                />
            </div>
            <div class="col-span-3">
                <label class="block text-sm font-medium text-gray-700 mb-1">Gelar Belakang</label>
                <input
                    type="text"
                    bind:value={formGelarBelakang}
                    placeholder="M.Kom."
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
            </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
            <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Nama Panggilan</label>
                <input
                    type="text"
                    bind:value={formNamaPanggilan}
                    placeholder="Budi"
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Pendidikan Akhir</label>
                <input
                    type="text"
                    bind:value={formPendidikanAkhir}
                    placeholder="S1 / S2"
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
            </div>
        </div>

        <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
                Status Pegawai <span class="text-red-500">*</span>
            </label>
            <select
                bind:value={formStatusId}
                onchange={() => (formError = '')}
                class="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none bg-white
                       focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
            >
                <option value={0} disabled>-- Pilih Status Pegawai --</option>
                {#each listStatus as s}
                    <option value={s.id}>{s.nama_status}</option>
                {/each}
            </select>
            <p class="text-xs text-gray-400 mt-1">
                Status kerja pegawai saat ini (Aktif, Cuti, Pensiun, dll)
            </p>
        </div>

        <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Avatar URL</label>
            <input
                type="url"
                bind:value={formAvatarURL}
                placeholder="https://..."
                class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
        </div>

        <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
                Tanggal Berhenti <span class="text-gray-400 font-normal">(opsional)</span>
            </label>
            <input
                type="date"
                bind:value={formTglBerhenti}
                class="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
        </div>

        {#if mode === 'tambah'}
            <div class="border-b border-gray-100 pb-3 pt-3">
                <h3 class="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    Akun Login
                </h3>
                <p class="text-xs text-gray-400 mt-1">
                    Opsional — bikin akun untuk login ke sistem
                </p>
            </div>

            <div class="bg-sky-50/40 border border-sky-100 rounded-xl p-5 transition-all
                        {formBikinAkun ? 'ring-1 ring-sky-200' : ''}">
                <label class="flex items-start gap-4 cursor-pointer select-none">
                    <div class="relative mt-0.5 shrink-0">
                        <input
                            type="checkbox"
                            bind:checked={formBikinAkun}
                            class="peer sr-only"
                        />
                        <div class="w-6 h-6 rounded-lg border-2 border-gray-300 bg-white
                                    flex items-center justify-center
                                    transition-all duration-200
                                    peer-checked:bg-sky-600 peer-checked:border-sky-600
                                    peer-focus:ring-4 peer-focus:ring-sky-100">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                class="h-3.5 w-3.5 text-white
                                       opacity-0 scale-50 transition-all duration-200
                                       peer-checked:opacity-100 peer-checked:scale-100"
                                fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3"
                            >
                                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                    </div>

                    <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-sky-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            <span class="text-sm font-semibold text-gray-800">
                                Bikin Akun Login
                            </span>
                            <span class="text-[10px] px-2 py-0.5 bg-sky-100 text-sky-700 rounded-full font-semibold uppercase tracking-wide">
                                Opsional
                            </span>
                        </div>
                        <p class="text-xs text-gray-500 mt-1.5 leading-relaxed">
                            Pegawai ini akan bisa login ke sistem menggunakan
                            {isPJLP ? 'NIK' : 'NIP'} & password yang Anda tentukan.
                        </p>
                    </div>
                </label>

                {#if formBikinAkun}
                    <div class="mt-5 pt-5 border-t border-sky-100 space-y-4">
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1.5">
                                Password <span class="text-red-500">*</span>
                            </label>
                            <input
                                type="password"
                                bind:value={formPassword}
                                placeholder="Minimal 8 karakter"
                                class="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none
                                       focus:ring-2 focus:ring-sky-500 focus:border-sky-500 text-sm"
                            />
                            {#if formPassword.length > 0 && formPassword.length < 8}
                                <p class="text-xs text-amber-600 mt-1 flex items-center gap-1">
                                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01" />
                                    </svg>
                                    Password minimal 8 karakter
                                </p>
                            {/if}
                        </div>

                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1.5">Role</label>
                            <select
                                bind:value={formRole}
                                class="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none
                                       bg-white focus:ring-2 focus:ring-sky-500 focus:border-sky-500 text-sm"
                            >
                                <option value="pegawai">Pegawai</option>
                                <option value="admin">Admin</option>
                                <option value="pimpinan">Pimpinan</option>
                            </select>
                        </div>
                    </div>
                {/if}
            </div>
        {/if}

        {#if mode === 'tambah'}
            <div class="border-b border-gray-100 pb-3 pt-3">
                <h3 class="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    Riwayat Awal
                </h3>
                <p class="text-xs text-gray-400 mt-1">
                    Golongan & jabatan pertama pegawai ini
                </p>
            </div>

            <div class="bg-emerald-50/40 border border-emerald-100 rounded-xl p-5 space-y-4">
                <div class="flex items-center gap-2 mb-1">
                    <div class="w-7 h-7 rounded-lg bg-emerald-100 flex items-center justify-center">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                        </svg>
                    </div>
                    <h4 class="text-sm font-semibold text-emerald-800">Riwayat Golongan Awal</h4>
                </div>

                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1.5">
                        Golongan <span class="text-red-500">*</span>
                    </label>
                    <select
                        bind:value={formGolonganId}
                        onchange={handleGolonganChange}
                        class="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none bg-white
                               focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
                    >
                        <option value={0} disabled>-- Pilih Golongan --</option>
                        {#each listGolongan as g}
                            <option value={g.id}>
                                {g.kategori} — {g.kode_ruang} — {g.nama_pangkat}
                            </option>
                        {/each}
                    </select>
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1.5">
                            TMT Golongan <span class="text-red-500">*</span>
                        </label>
                        <input
                            type="date"
                            bind:value={formTMTGolongan}
                            class="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none
                                   focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
                        />
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1.5">Nomor SK Golongan</label>
                        <input
                            type="text"
                            bind:value={formNomorSKGolongan}
                            placeholder="800/SK-GOL/2026"
                            class="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none
                                   focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
                        />
                    </div>
                </div>
            </div>

            <div class="bg-purple-50/40 border border-purple-100 rounded-xl p-5 space-y-4">
                <div class="flex items-center gap-2 mb-1">
                    <div class="w-7 h-7 rounded-lg bg-purple-100 flex items-center justify-center">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                    </div>
                    <h4 class="text-sm font-semibold text-purple-800">Riwayat Jabatan Awal</h4>
                </div>

                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1.5">
                        Jabatan <span class="text-red-500">*</span>
                    </label>
                    <select
                        bind:value={formJabatanId}
                        class="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none bg-white
                               focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm"
                    >
                        <option value={0} disabled>-- Pilih Jabatan --</option>
                        {#each listJabatan as j}
                            <option value={j.id}>{j.nama_jabatan}</option>
                        {/each}
                    </select>
                </div>

                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1.5">
                        Satuan Kerja <span class="text-red-500">*</span>
                    </label>
                    <select
                        bind:value={formSatkerId}
                        class="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none bg-white
                               focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm"
                    >
                        <option value={0} disabled>-- Pilih Satuan Kerja --</option>
                        {#each satkerOptions as s (s.id)}
                            <option value={s.id}>
                                {'\u00A0\u00A0'.repeat(s.level)}{s.label}
                            </option>
                        {/each}
                    </select>
                    <p class="text-xs text-gray-400 mt-1">
                        Format: <span class="font-medium">Alias — Nama Lengkap</span>, dengan indentasi hierarki.
                    </p>
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1.5">
                            TMT Jabatan <span class="text-red-500">*</span>
                        </label>
                        <input
                            type="date"
                            bind:value={formTMTJabatan}
                            class="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none
                                   focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm"
                        />
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1.5">Nomor SK Jabatan</label>
                        <input
                            type="text"
                            bind:value={formNomorSKJabatan}
                            placeholder="800/SK-JAB/2026"
                            class="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none
                                   focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm"
                        />
                    </div>
                </div>
            </div>
        {/if}

        {#if formError}
            <div class="bg-red-50 border-l-4 border-red-500 p-3 rounded-r-md">
                <p class="text-sm text-red-700 flex items-center gap-1.5">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    {formError}
                </p>
            </div>
        {/if}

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
                    Simpan Data
                {/if}
            </button>
        </div>
    </form>
</Modal>
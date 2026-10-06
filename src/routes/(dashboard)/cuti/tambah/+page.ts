import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';
import { jenisCutiService } from '$lib/services/jenisCutiService';
import { pegawaiService } from '$lib/services/pegawaiService';

export const load: PageLoad = async ({ fetch, url }) => {
    const search = url.searchParams.get('pegawai_search') ?? '';

    try {
        // ==========================================
        // ✅ Load jenis cuti (selalu perlu)
        // ==========================================
        const jenisCutiList = await jenisCutiService.getAll(fetch);

        // ==========================================
        // ✅ Load pegawai — HANYA kalau admin
        // ==========================================
        // Non-admin tidak butuh daftar pegawai
        // (karena pegawai_id di-set dari $user.pegawai_id di FE)
        let pegawaiList: any[] = [];

        // Cek role dari URL / dari server — kalau perlu
        // Karena di +page.ts tidak ada akses $user, kita load selalu
        // tapi frontend yang filter (conditional rendering)
        //
        // ⚠️ Alternatif: load hanya kalau ada query param khusus
        const shouldLoadPegawai = url.searchParams.get('admin') === '1';
        
        if (shouldLoadPegawai) {
            const pegawaiResponse = await pegawaiService.getAll(search, 1, 50, fetch);
            pegawaiList = pegawaiResponse.data ?? [];
        }

        return {
            jenisCutiList,
            pegawaiList,
            pegawaiSearch: search,
            error: null
        };
    } catch (err: any) {
        throw error(500, err?.message || 'Gagal memuat data');
    }
};
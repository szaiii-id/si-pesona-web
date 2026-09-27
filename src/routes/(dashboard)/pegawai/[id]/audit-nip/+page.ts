import { pegawaiService } from '$lib/services/pegawaiService';
import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
    const pegawaiID = Number(params.id);

    if (!pegawaiID || pegawaiID <= 0) {
        throw error(400, 'ID pegawai tidak valid');
    }

    try {
        // Fetch info pegawai dulu — kalau gagal, baru 404
        const pegawai = await pegawaiService.getById(pegawaiID, fetch);

        // Fetch audit log
        const listAudit = await pegawaiService
            .getAuditNIP(pegawaiID, fetch)
            .catch(() => []);

        return {
            pegawai,
            listAudit,
            error: null
        };
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Gagal memuat data';

        console.error('[load audit-nip]', err);

        if (message.toLowerCase().includes('not found') || message.includes('404')) {
            throw error(404, 'Pegawai tidak ditemukan');
        }

        return {
            pegawai: null,
            listAudit: [],
            error: message
        };
    }
};
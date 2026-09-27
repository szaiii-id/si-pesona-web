import type { PageLoad } from './$types';

export const load: PageLoad = async () => {
    // Halaman ini tidak butuh data awal — semua aksi user-triggered.
    return {};
};
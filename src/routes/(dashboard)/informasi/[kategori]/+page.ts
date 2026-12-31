import { error } from '@sveltejs/kit';
import type { InformasiKategori } from '$lib/types/informasi';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => {
	const kategori = params.kategori;
	if (kategori !== 'pengumuman' && kategori !== 'perpustakaan') {
		throw error(404, 'Halaman informasi tidak ditemukan');
	}
	return { kategori: kategori as InformasiKategori };
};

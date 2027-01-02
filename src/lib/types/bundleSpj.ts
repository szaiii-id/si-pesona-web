export type BundleSpjItemStatus = 'ok' | 'warning' | 'error';

export interface BundleSpjCheckItem {
	kode: string;
	label: string;
	status: BundleSpjItemStatus;
	pesan?: string;
}

export interface BundleSpjCheckResponse {
	unit: 'sppd' | 'spt';
	id: number;
	siap: boolean;
	nomor?: string;
	tahun: number;
	nama_file: string;
	items: BundleSpjCheckItem[];
}

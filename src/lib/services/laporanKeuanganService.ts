import { apiClient, triggerDownload } from '../api/client';

export interface RekapRincianBiayaExportOptions {
	tahun: number;
	includeBatal?: boolean;
	includePending?: boolean;
}

export interface BukuPengeluaranSpdExportOptions {
	tahun: number;
	includeBatal?: boolean;
}

export const laporanKeuanganService = {
	exportRekapRincianBiaya: async (options: RekapRincianBiayaExportOptions): Promise<void> => {
		const params = new URLSearchParams({
			tahun: String(options.tahun),
			include_batal: String(options.includeBatal ?? true),
			include_pending: String(options.includePending ?? false)
		});
		const { blob, filename } = await apiClient.download(
			`/laporan/rekap-rincian-biaya/export/excel?${params.toString()}`
		);
		triggerDownload(blob, filename || `Rekap_Rincian_Biaya_${options.tahun}.xlsx`);
	},

	exportBukuPengeluaranSPD: async (options: BukuPengeluaranSpdExportOptions): Promise<void> => {
		const params = new URLSearchParams({
			tahun: String(options.tahun),
			include_batal: String(options.includeBatal ?? false)
		});
		const { blob, filename } = await apiClient.download(
			`/laporan/buku-pengeluaran-spd/export/excel?${params.toString()}`
		);
		triggerDownload(blob, filename || `Buku_Pengeluaran_SPD_${options.tahun}.xlsx`);
	}
};

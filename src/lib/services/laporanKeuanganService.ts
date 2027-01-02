import { apiClient, triggerDownload } from '../api/client';

export interface RekapRincianBiayaExportOptions {
	tahun: number;
	includeBatal?: boolean;
	includePending?: boolean;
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
	}
};

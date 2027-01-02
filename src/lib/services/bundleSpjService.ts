import { apiClient, type DownloadResult } from '../api/client';
import type { BundleSpjCheckResponse } from '../types/bundleSpj';

export const bundleSpjService = {
	checkSppd: async (id: number): Promise<BundleSpjCheckResponse> => {
		return apiClient.get<BundleSpjCheckResponse>(`/sppd/${id}/bundle-spj/check`);
	},

	checkSpt: async (id: number): Promise<BundleSpjCheckResponse> => {
		return apiClient.get<BundleSpjCheckResponse>(`/surat-tugas/${id}/bundle-spj/check`);
	},

	downloadSppd: async (id: number): Promise<DownloadResult> => {
		return apiClient.download(`/sppd/${id}/bundle-spj?format=pdf`);
	},

	downloadSpt: async (id: number): Promise<DownloadResult> => {
		return apiClient.download(`/surat-tugas/${id}/bundle-spj?format=pdf`);
	}
};

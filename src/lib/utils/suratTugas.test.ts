import { describe, it, expect } from 'vitest';
import { formatNomorSuratTugas, formatRentangTanggalIndo, susunParagrafUntuk } from './suratTugas';

describe('utils surat tugas', () => {
	it('memformat rentang tanggal Indonesia', () => {
		expect(formatRentangTanggalIndo('2026-10-08', '2026-10-10')).toBe('8 s.d. 10 Oktober 2026');
		expect(formatRentangTanggalIndo('2026-10-08', '2026-10-08')).toBe('8 Oktober 2026');
		expect(formatRentangTanggalIndo('2026-09-30', '2026-10-02')).toBe(
			'30 September s.d. 2 Oktober 2026'
		);
		expect(formatRentangTanggalIndo('2026-12-30', '2027-01-02')).toBe(
			'30 Desember 2026 s.d. 2 Januari 2027'
		);
	});

	it('menyusun paragraf Untuk tanpa duplikasi tempat/tanggal', () => {
		const hasil = susunParagrafUntuk({
			untuk: 'Dalam Rangka Koordinasi',
			tempat_tujuan: 'Dinas Pariwisata Provinsi Jawa Timur, Kota Surabaya',
			tanggal_mulai: '2026-10-08',
			tanggal_selesai: '2026-10-10'
		});
		expect(hasil).toBe(
			'Dalam Rangka Koordinasi pada Tanggal 8 s.d. 10 Oktober 2026 di Dinas Pariwisata Provinsi Jawa Timur, Kota Surabaya.'
		);

		const sudahLengkap = susunParagrafUntuk({
			untuk: 'Rapat pada Tanggal 8 s.d. 10 Oktober 2026 di Aula Dinas',
			tempat_tujuan: 'Aula Dinas',
			tanggal_mulai: '2026-10-08',
			tanggal_selesai: '2026-10-10'
		});
		expect(sudahLengkap).toBe('Rapat pada Tanggal 8 s.d. 10 Oktober 2026 di Aula Dinas.');
		expect(sudahLengkap.match(/8 s\.d\. 10 Oktober 2026/g)).toHaveLength(1);
		expect(sudahLengkap.match(/Aula Dinas/g)).toHaveLength(1);
	});

	it('memformat nomor SPT dari pengaturan instansi', () => {
		const instansi = { kode_klasifikasi_spt: '000.1.2.3', kode_instansi_surat: 'DISPAR' };
		expect(formatNomorSuratTugas(instansi, 1015, '2026-10-02')).toBe('000.1.2.3/1015/DISPAR/2026');
		expect(formatNomorSuratTugas(instansi, 1100, '2027-01-05')).toBe('000.1.2.3/1100/DISPAR/2027');
		expect(formatNomorSuratTugas(instansi, null, '2026-10-02')).toBe('');
		expect(
			formatNomorSuratTugas({ kode_klasifikasi_spt: '', kode_instansi_surat: '' }, 7, '2026-10-02')
		).toBe('7/2026');
	});
});

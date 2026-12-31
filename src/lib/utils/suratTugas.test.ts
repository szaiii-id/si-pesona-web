import { describe, it, expect } from 'vitest';
import {
	formatNIPIndo,
	formatNomorSuratTugas,
	formatRentangTanggalIndo,
	susunDaftarUntuk,
	susunParagrafUntuk
} from './suratTugas';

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

	it('menyusun beberapa poin Untuk dan menambahkan tempat/tanggal ke poin terakhir', () => {
		const daftar = susunDaftarUntuk({
			untuk_items: ['Koordinasi program', 'Konsultasi pelaksanaan'],
			untuk: 'Diabaikan karena untuk_items diisi',
			tempat_tujuan: 'Aula Dinas',
			tanggal_mulai: '2026-10-08',
			tanggal_selesai: '2026-10-10'
		});
		expect(daftar).toEqual([
			'Koordinasi program.',
			'Konsultasi pelaksanaan pada Tanggal 8 s.d. 10 Oktober 2026 di Aula Dinas.'
		]);
		expect(daftar.join(' ').match(/8 s\.d\. 10 Oktober 2026/g)).toHaveLength(1);
	});

	it('fallback ke uraian lama bila untuk_items kosong', () => {
		expect(
			susunDaftarUntuk({
				untuk: 'Uraian lama',
				untuk_items: [],
				tempat_tujuan: '',
				tanggal_mulai: '',
				tanggal_selesai: ''
			})
		).toEqual(['Uraian lama.']);
	});

	it('memformat nomor SPT dari pengaturan instansi', () => {
		const instansi = { kode_klasifikasi_spt: '000.1.2.3', kode_instansi_surat: 'Dispar' };
		expect(formatNomorSuratTugas(instansi, 1015, '2026-10-02')).toBe('000.1.2.3/1015/DISPAR/2026');
		expect(formatNomorSuratTugas(instansi, 1100, '2027-01-05')).toBe('000.1.2.3/1100/DISPAR/2027');
		expect(formatNomorSuratTugas(instansi, 1100, '2026-10-02', 2029)).toBe(
			'000.1.2.3/1100/DISPAR/2029'
		);
		expect(formatNomorSuratTugas(instansi, null, '2026-10-02')).toBe('');
		expect(
			formatNomorSuratTugas({ kode_klasifikasi_spt: '', kode_instansi_surat: '' }, 7, '2026-10-02')
		).toBe('7/2026');
	});

	it('memformat NIP Indonesia 8-6-1-3', () => {
		expect(formatNIPIndo('199210142025211102')).toBe('19921014 202521 1 102');
		expect(formatNIPIndo('19921014 202521 1 102')).toBe('19921014 202521 1 102');
		expect(formatNIPIndo('12345')).toBe('12345');
		expect(formatNIPIndo(null)).toBe('');
	});
});

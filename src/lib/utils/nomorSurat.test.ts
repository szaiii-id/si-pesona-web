import { describe, expect, it } from 'vitest';
import { formatNomorSuratCuti, parseTahunSurat } from './nomorSurat';

describe('formatNomorSuratCuti', () => {
	it('menggabungkan empat komponen dengan kode instansi kapital', () => {
		expect(
			formatNomorSuratCuti({
				kode_klasifikasi_surat: '800.1.11.4',
				nomor_surat_keluar: '1893',
				nama_instansi: 'dispar',
				tahun_surat: 2026
			})
		).toBe('800.1.11.4/1893/DISPAR/2026');
	});

	it('memakai placeholder bila nomor surat keluar kosong', () => {
		expect(
			formatNomorSuratCuti({
				kode_klasifikasi_surat: '800.1.11.4',
				nomor_surat_keluar: '   ',
				nama_instansi: 'DISPAR',
				tahun_surat: '2026'
			})
		).toBe('800.1.11.4/.........../DISPAR/2026');
	});

	it('melewati komponen kosong tanpa menghasilkan double slash', () => {
		expect(
			formatNomorSuratCuti({
				kode_klasifikasi_surat: '',
				nomor_surat_keluar: '001',
				nama_instansi: '',
				tahun_surat: 2026
			})
		).toBe('001/2026');
	});
});

describe('parseTahunSurat', () => {
	it('menerima tahun valid 1900-2200', () => {
		expect(parseTahunSurat('2026')).toBe(2026);
		expect(parseTahunSurat(1900)).toBe(1900);
		expect(parseTahunSurat('2200')).toBe(2200);
	});

	it('menolak tahun kosong atau di luar rentang', () => {
		expect(parseTahunSurat('')).toBeNull();
		expect(parseTahunSurat('1899')).toBeNull();
		expect(parseTahunSurat('2026.5')).toBeNull();
		expect(parseTahunSurat('abc')).toBeNull();
	});
});

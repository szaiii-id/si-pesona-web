import { describe, expect, it } from 'vitest';
import {
	cutiKodeKlasifikasiDefault,
	DEFAULT_KODE_KLASIFIKASI_SPPD,
	DEFAULT_KODE_KLASIFIKASI_SPPD_LUAR_NEGERI,
	DEFAULT_KODE_KLASIFIKASI_SPT
} from './kodeKlasifikasi';

describe('kodeKlasifikasi utils', () => {
	it('memetakan jenis cuti ke kode Pergub Kalsel 057/2023', () => {
		expect(cutiKodeKlasifikasiDefault({ kode: 'SAKIT' })).toBe('800.1.11.2');
		expect(cutiKodeKlasifikasiDefault({ kode: 'MELAHIRKAN' })).toBe('800.1.11.3');
		expect(cutiKodeKlasifikasiDefault({ kode: 'TAHUNAN' })).toBe('800.1.11.4');
		expect(cutiKodeKlasifikasiDefault({ nama: 'Cuti Karena Alasan Penting' })).toBe('800.1.11.5');
		expect(cutiKodeKlasifikasiDefault({ kode: 'BESAR' })).toBe('800.1.11.6');
		expect(cutiKodeKlasifikasiDefault({ kode: 'LUAR_TANGGUNGAN' })).toBe('800.1.11.7');
		expect(cutiKodeKlasifikasiDefault(null)).toBe('');
	});

	it('memakai default SPT dan SPPD yang benar', () => {
		expect(DEFAULT_KODE_KLASIFIKASI_SPT).toBe('800.1.11.1');
		expect(DEFAULT_KODE_KLASIFIKASI_SPPD).toBe('000.1.2.3');
		expect(DEFAULT_KODE_KLASIFIKASI_SPPD_LUAR_NEGERI).toBe('000.1.3.3');
	});
});

import { describe, it, expect, beforeEach } from 'vitest';
import { confirmDialog } from './confirm.svelte';

describe('ConfirmDialog Store Unit Tests', () => {

    // Reset state sebelum setiap test
    beforeEach(() => {
        confirmDialog.cancel();
    });

    // =========================================
    // 1. INITIAL STATE
    // =========================================
    it('harus memiliki nilai default yang benar saat pertama kali dimuat', () => {
        expect(confirmDialog.isOpen).toBe(false);
    });

    // =========================================
    // 2. BEHAVIORAL TESTING (show)
    // =========================================
    it('show: harus mengubah state isOpen menjadi true dan mengisi judul serta pesan', () => {
        // Jangan pakai 'await' — Promise akan hang sampai confirm/cancel
        confirmDialog.show('Hapus Data', 'Apakah Anda yakin?');

        expect(confirmDialog.isOpen).toBe(true);
        expect(confirmDialog.title).toBe('Hapus Data');
        expect(confirmDialog.message).toBe('Apakah Anda yakin?');
    });

    it('show: harus menimpa title dan message sebelumnya', () => {
        confirmDialog.show('Judul 1', 'Pesan 1');
        confirmDialog.show('Judul 2', 'Pesan 2');

        expect(confirmDialog.title).toBe('Judul 2');
        expect(confirmDialog.message).toBe('Pesan 2');
    });

    // =========================================
    // 3. HAPPY PATH (confirm)
    // =========================================
    it('confirm: harus menutup modal dan mengembalikan nilai Promise "true"', async () => {
        const dialogPromise = confirmDialog.show('Judul', 'Pesan');
        confirmDialog.confirm();

        const result = await dialogPromise;

        expect(result).toBe(true);
        expect(confirmDialog.isOpen).toBe(false);
    });

    // =========================================
    // 4. HAPPY PATH (cancel)
    // =========================================
    it('cancel: harus menutup modal dan mengembalikan nilai Promise "false"', async () => {
        const dialogPromise = confirmDialog.show('Judul', 'Pesan');
        confirmDialog.cancel();

        const result = await dialogPromise;

        expect(result).toBe(false);
        expect(confirmDialog.isOpen).toBe(false);
    });

    // =========================================
    // 5. EDGE CASE — confirm/cancel tanpa show
    // =========================================
    it('tidak boleh crash jika confirm() atau cancel() dipanggil tanpa show()', () => {
        expect(() => confirmDialog.confirm()).not.toThrow();
        expect(() => confirmDialog.cancel()).not.toThrow();
        expect(confirmDialog.isOpen).toBe(false);
    });

    // =========================================
    // 6. EDGE CASE — multiple show() tanpa confirm/cancel
    // =========================================
    it('show: harus membatalkan dialog sebelumnya (Promise lama di-resolve false)', async () => {
        const p1 = confirmDialog.show('Judul 1', 'Pesan 1');
        const p2 = confirmDialog.show('Judul 2', 'Pesan 2');

        confirmDialog.confirm();

        const r1 = await p1; // harus false (dibatalkan)
        const r2 = await p2; // harus true (dikonfirmasi)

        expect(r1).toBe(false);
        expect(r2).toBe(true);
        expect(confirmDialog.isOpen).toBe(false);
    });

    // =========================================
    // 7. BEHAVIORAL — confirm idempotent
    // =========================================
    it('confirm: harus aman dipanggil dua kali berturut-turut', () => {
        confirmDialog.show('Judul', 'Pesan');

        expect(() => {
            confirmDialog.confirm();
            confirmDialog.confirm(); // kedua kali — resolver sudah null
        }).not.toThrow();
    });

    it('cancel: harus aman dipanggil dua kali berturut-turut', () => {
        confirmDialog.show('Judul', 'Pesan');

        expect(() => {
            confirmDialog.cancel();
            confirmDialog.cancel();
        }).not.toThrow();
    });
});
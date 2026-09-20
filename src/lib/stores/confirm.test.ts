import { describe, it, expect, beforeEach } from 'vitest';
import { confirmDialog } from './confirm.svelte'; // Sesuaikan ekstensi import jika perlu

describe('ConfirmDialog Store Unit Tests', () => {
    
    // Karena ini adalah Singleton (satu instance dipakai bersama),
    // kita wajib mereset state-nya sebelum setiap tes berjalan
    // agar sisa data dari tes sebelumnya tidak bocor ke tes selanjutnya.
    beforeEach(() => {
        // Kita panggil cancel untuk mereset Promise dan menutup modal
        confirmDialog.cancel(); 
    });

    // ---------------------------------------------------------
    // 1. INITIAL STATE
    // ---------------------------------------------------------
    it('harus memiliki nilai default yang benar saat pertama kali dimuat', () => {
        expect(confirmDialog.isOpen).toBe(false);
        // title dan message mungkin masih menyimpan sisa dari beforeEach, 
        // tapi yang paling penting isOpen-nya tertutup.
    });

    // ---------------------------------------------------------
    // 2. BEHAVIORAL TESTING (show)
    // ---------------------------------------------------------
    it('show: harus mengubah state isOpen menjadi true dan mengisi judul serta pesan', () => {
        // Ingat: Jangan pakai 'await' di sini, karena fungsinya akan 'hang' (menunggu)
        // sampai ada yang memanggil confirm() atau cancel()
        confirmDialog.show('Hapus Data', 'Apakah Anda yakin?');

        // Memastikan UI Modal akan terbuka
        expect(confirmDialog.isOpen).toBe(true);
        expect(confirmDialog.title).toBe('Hapus Data');
        expect(confirmDialog.message).toBe('Apakah Anda yakin?');
    });

    // ---------------------------------------------------------
    // 3. HAPPY PATH (confirm / "Ya, Hapus")
    // ---------------------------------------------------------
    it('confirm: harus menutup modal dan mengembalikan nilai Promise "true"', async () => {
        // 1. Panggil show dan tampung Promise-nya di dalam variabel
        const dialogPromise = confirmDialog.show('Judul', 'Pesan');
        
        // 2. Simulasikan user menekan tombol "Ya, Hapus"
        confirmDialog.confirm();

        // 3. Tunggu hasil Promise-nya
        const result = await dialogPromise;

        // [Happy Path] Pastikan hasilnya true (User setuju)
        expect(result).toBe(true);
        
        // [Behavioral] Pastikan modal langsung tertutup
        expect(confirmDialog.isOpen).toBe(false);
    });

    // ---------------------------------------------------------
    // 4. HAPPY PATH (cancel / "Batal")
    // ---------------------------------------------------------
    it('cancel: harus menutup modal dan mengembalikan nilai Promise "false"', async () => {
        // 1. Panggil show dan tampung Promise-nya
        const dialogPromise = confirmDialog.show('Judul', 'Pesan');
        
        // 2. Simulasikan user menekan tombol "Batal" (atau tombol X / Escape)
        confirmDialog.cancel();

        // 3. Tunggu hasil Promise-nya
        const result = await dialogPromise;

        // [Happy Path] Pastikan hasilnya false (User batal)
        expect(result).toBe(false);
        
        // [Behavioral] Pastikan modal langsung tertutup
        expect(confirmDialog.isOpen).toBe(false);
    });

    // ---------------------------------------------------------
    // 5. EDGE CASE (Memanggil confirm tanpa show)
    // ---------------------------------------------------------
    it('tidak boleh crash jika confirm() atau cancel() dipanggil secara tidak sengaja tanpa show()', () => {
        // Memanggil tanpa ada yang di-await (resolver masih null)
        expect(() => confirmDialog.confirm()).not.toThrow();
        expect(() => confirmDialog.cancel()).not.toThrow();
        
        // Harus memastikan state isOpen tetap tertutup
        expect(confirmDialog.isOpen).toBe(false);
    });
});
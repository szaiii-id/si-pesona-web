// 1. Tambahkan cleanup pada import ini
import { render, screen, fireEvent, cleanup } from '@testing-library/svelte';
import { describe, it, expect, vi, beforeEach, afterEach, beforeAll } from 'vitest';
import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
import { confirmDialog } from '$lib/stores/confirm.svelte';

describe('ConfirmDialog UI Component', () => {

    beforeAll(() => {
        Element.prototype.animate = vi.fn().mockReturnValue({
            onfinish: vi.fn(),
            cancel: vi.fn(),
            play: vi.fn()
        });
    });

    beforeEach(() => {
        confirmDialog.isOpen = false;
        confirmDialog.title = '';
        confirmDialog.message = '';
        vi.restoreAllMocks();
    });

    // 2. [KUNCI PERBAIKAN]: Bersihkan DOM setelah tiap tes selesai
    afterEach(() => {
        cleanup();
    });

    // ---------------------------------------------------------
    // 1. CONDITIONAL RENDERING (Apakah tersembunyi dengan benar)
    // ---------------------------------------------------------
    it('TIDAK boleh merender apapun jika confirmDialog.isOpen bernilai false', () => {
        confirmDialog.isOpen = false; // State awal tertutup
        
        const { container } = render(ConfirmDialog);
        
        // Memastikan tidak ada elemen HTML yang digambar ke DOM
        expect(container.innerHTML).toBe('<!---->'); 
    });

    // ---------------------------------------------------------
    // 2. HAPPY PATH RENDERING (Apakah teks muncul dengan benar)
    // ---------------------------------------------------------
    it('harus merender judul, pesan, dan tombol saat isOpen bernilai true', () => {
        // Simulasikan state store sedang terbuka
        confirmDialog.title = 'Hapus Pegawai';
        confirmDialog.message = 'Yakin ingin menghapus Budi?';
        confirmDialog.isOpen = true; 

        render(ConfirmDialog);

        // Memastikan UI menampilkan teks yang sesuai dari Store
        expect(screen.getByText('Hapus Pegawai')).toBeTruthy();
        expect(screen.getByText('Yakin ingin menghapus Budi?')).toBeTruthy();
        
        // Memastikan tombol render dengan benar
        expect(screen.getByRole('button', { name: 'Batal' })).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Ya, Hapus Data' })).toBeTruthy();
    });

    // ---------------------------------------------------------
    // 3. INTERACTION TESTING (Klik Tombol Konfirmasi)
    // ---------------------------------------------------------
    it('harus memicu confirmDialog.confirm() saat tombol "Ya, Hapus Data" diklik', async () => {
        confirmDialog.isOpen = true;
        
        // Mata-matai fungsi confirm() di dalam store
        const confirmSpy = vi.spyOn(confirmDialog, 'confirm');

        render(ConfirmDialog);
        
        // Simulasikan user melakukan klik pada tombol merah
        const btnDelete = screen.getByRole('button', { name: 'Ya, Hapus Data' });
        await fireEvent.click(btnDelete);

        // Memastikan klik UI benar-benar memicu fungsi di Store
        expect(confirmSpy).toHaveBeenCalledTimes(1);
    });

    // ---------------------------------------------------------
    // 4. INTERACTION TESTING (Klik Tombol Batal)
    // ---------------------------------------------------------
    it('harus memicu confirmDialog.cancel() saat tombol "Batal" diklik', async () => {
        confirmDialog.isOpen = true;
        const cancelSpy = vi.spyOn(confirmDialog, 'cancel');

        render(ConfirmDialog);
        
        const btnCancel = screen.getByRole('button', { name: 'Batal' });
        await fireEvent.click(btnCancel);

        expect(cancelSpy).toHaveBeenCalledTimes(1);
    });

    // ---------------------------------------------------------
    // 5. ACCESSIBILITY & UX (Tekan tombol Escape)
    // ---------------------------------------------------------
    it('harus menutup modal (memanggil cancel) saat tombol Escape ditekan', async () => {
        confirmDialog.isOpen = true;
        const cancelSpy = vi.spyOn(confirmDialog, 'cancel');

        render(ConfirmDialog);
        
        // Simulasikan user menekan tombol Escape di keyboard
        await fireEvent.keyDown(window, { key: 'Escape' });

        expect(cancelSpy).toHaveBeenCalledTimes(1);
    });

    // ---------------------------------------------------------
    // 6. ACCESSIBILITY & UX (Klik area luar modal / Backdrop)
    // ---------------------------------------------------------
    it('harus memicu cancel() saat user mengklik area gelap di luar modal (backdrop)', async () => {
        confirmDialog.isOpen = true;
        const cancelSpy = vi.spyOn(confirmDialog, 'cancel');

        const { container } = render(ConfirmDialog);
        
        // Ambil elemen div pembungkus paling luar (yang memiliki background gelap)
        const backdrop = container.querySelector('.fixed.inset-0');
        if (backdrop) await fireEvent.click(backdrop);

        expect(cancelSpy).toHaveBeenCalledTimes(1);
    });
});
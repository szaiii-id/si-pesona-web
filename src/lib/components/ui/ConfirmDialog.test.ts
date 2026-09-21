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

    afterEach(() => {
        cleanup();
    });

    // =========================================
    // 1. CONDITIONAL RENDERING
    // =========================================
    it('TIDAK boleh merender apapun jika confirmDialog.isOpen bernilai false', () => {
        confirmDialog.isOpen = false;

        render(ConfirmDialog);

        // Gunakan queryByRole (lebih semantic, tidak terikat ke Svelte comment placeholder)
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // =========================================
    // 2. HAPPY PATH RENDERING
    // =========================================
    it('harus merender judul, pesan, dan tombol saat isOpen bernilai true', () => {
        confirmDialog.title = 'Hapus Pegawai';
        confirmDialog.message = 'Yakin ingin menghapus Budi?';
        confirmDialog.isOpen = true;

        render(ConfirmDialog);

        expect(screen.getByText('Hapus Pegawai')).toBeTruthy();
        expect(screen.getByText('Yakin ingin menghapus Budi?')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Batal' })).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Ya, Hapus Data' })).toBeTruthy();
    });

    // =========================================
    // 3. INTERACTION — Klik Tombol Konfirmasi
    // =========================================
    it('harus memicu confirmDialog.confirm() saat tombol "Ya, Hapus Data" diklik', async () => {
        confirmDialog.isOpen = true;
        const confirmSpy = vi.spyOn(confirmDialog, 'confirm');

        render(ConfirmDialog);

        const btnDelete = screen.getByRole('button', { name: 'Ya, Hapus Data' });
        await fireEvent.click(btnDelete);

        expect(confirmSpy).toHaveBeenCalledTimes(1);
    });

    // =========================================
    // 4. INTERACTION — Klik Tombol Batal
    // =========================================
    it('harus memicu confirmDialog.cancel() saat tombol "Batal" diklik', async () => {
        confirmDialog.isOpen = true;
        const cancelSpy = vi.spyOn(confirmDialog, 'cancel');

        render(ConfirmDialog);

        const btnCancel = screen.getByRole('button', { name: 'Batal' });
        await fireEvent.click(btnCancel);

        expect(cancelSpy).toHaveBeenCalledTimes(1);
    });

    // =========================================
    // 5. ACCESSIBILITY — Tekan Escape
    // =========================================
    it('harus menutup modal (memanggil cancel) saat tombol Escape ditekan', async () => {
        confirmDialog.isOpen = true;
        const cancelSpy = vi.spyOn(confirmDialog, 'cancel');

        render(ConfirmDialog);

        await fireEvent.keyDown(window, { key: 'Escape' });

        expect(cancelSpy).toHaveBeenCalledTimes(1);
        expect(confirmDialog.isOpen).toBe(false); // verifikasi state store
    });

    it('TIDAK boleh memicu cancel saat Escape ditekan dan modal tertutup', async () => {
        confirmDialog.isOpen = false;
        const cancelSpy = vi.spyOn(confirmDialog, 'cancel');

        render(ConfirmDialog);

        await fireEvent.keyDown(window, { key: 'Escape' });

        expect(cancelSpy).not.toHaveBeenCalled();
    });

    // =========================================
    // 6. ACCESSIBILITY — Klik Backdrop
    // =========================================
    it('harus memicu cancel() saat user mengklik backdrop', async () => {
        confirmDialog.isOpen = true;
        const cancelSpy = vi.spyOn(confirmDialog, 'cancel');

        render(ConfirmDialog);

        const backdrop = screen.getByTestId('confirm-backdrop');
        await fireEvent.click(backdrop);

        expect(cancelSpy).toHaveBeenCalledTimes(1);
    });

    it('TIDAK boleh memicu cancel() saat user klik di dalam modal', async () => {
        confirmDialog.isOpen = true;
        const cancelSpy = vi.spyOn(confirmDialog, 'cancel');

        render(ConfirmDialog);

        const dialog = screen.getByRole('dialog');
        await fireEvent.click(dialog);

        expect(cancelSpy).not.toHaveBeenCalled();
    });

    // =========================================
    // 7. ACCESSIBILITY — ARIA Attributes
    // =========================================
    it('harus punya role="dialog" dan aria-modal="true" saat terbuka', () => {
        confirmDialog.isOpen = true;

        render(ConfirmDialog);

        const dialog = screen.getByRole('dialog');
        expect(dialog).toBeTruthy();
        expect(dialog.getAttribute('aria-modal')).toBe('true');
    });
});
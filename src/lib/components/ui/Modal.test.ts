import { render, screen, fireEvent, cleanup } from '@testing-library/svelte';
import { describe, it, expect, vi, afterEach, beforeAll } from 'vitest';
import Modal from './Modal.svelte';
import type { Snippet } from 'svelte';

describe('Modal UI Component', () => {

    beforeAll(() => {
        Element.prototype.animate = vi.fn().mockReturnValue({
            onfinish: vi.fn(),
            cancel: vi.fn(),
            play: vi.fn()
        });
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    // Snippet dummy yang benar-benar render sesuatu
    const createSnippet = (content: string): Snippet => {
        return (() => content) as unknown as Snippet;
    };
    // Catatan: ini masih dummy — untuk verifikasi render anak, gunakan wrapper component.

    const dummySnippet = (() => {}) as unknown as Snippet;

    // =========================================
    // 1. CONDITIONAL RENDERING
    // =========================================
    it('TIDAK boleh merender apapun jika isOpen bernilai false', () => {
        render(Modal, {
            props: {
                isOpen: false,
                title: 'Tes Modal',
                onClose: vi.fn(),
                children: dummySnippet
            }
        });

        // Gunakan queryByRole — lebih semantic dari container.innerHTML
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // =========================================
    // 2. HAPPY PATH
    // =========================================
    it('harus merender judul modal jika isOpen bernilai true', () => {
        render(Modal, {
            props: {
                isOpen: true,
                title: 'Form Tambah Satker',
                onClose: vi.fn(),
                children: dummySnippet
            }
        });

        expect(screen.getByText('Form Tambah Satker')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Tutup modal' })).toBeTruthy();
    });

    it('harus punya role="dialog" dan aria-modal="true"', () => {
        render(Modal, {
            props: {
                isOpen: true,
                title: 'Test',
                onClose: vi.fn(),
                children: dummySnippet
            }
        });

        const dialog = screen.getByRole('dialog');
        expect(dialog.getAttribute('aria-modal')).toBe('true');
        expect(dialog.getAttribute('aria-labelledby')).toBeTruthy();
    });

    // =========================================
    // 3. INTERACTION — Tombol Close
    // =========================================
    it('harus memanggil onClose saat tombol silang (X) diklik', async () => {
        const onCloseMock = vi.fn();

        render(Modal, {
            props: {
                isOpen: true,
                title: 'Test',
                onClose: onCloseMock,
                children: dummySnippet
            }
        });

        const closeBtn = screen.getByRole('button', { name: 'Tutup modal' });
        await fireEvent.click(closeBtn);

        expect(onCloseMock).toHaveBeenCalledTimes(1);
    });

    // =========================================
    // 4. INTERACTION — Backdrop
    // =========================================
    it('harus memanggil onClose saat area latar gelap (backdrop) diklik', async () => {
        const onCloseMock = vi.fn();

        render(Modal, {
            props: { isOpen: true, title: 'Test', onClose: onCloseMock, children: dummySnippet }
        });

        const backdrop = screen.getByTestId('modal-backdrop');
        await fireEvent.click(backdrop);

        expect(onCloseMock).toHaveBeenCalledTimes(1);
    });

    // =========================================
    // 5. EDGE CASE — stopPropagation
    // =========================================
    it('TIDAK boleh memanggil onClose saat user mengklik area putih di dalam Modal', async () => {
        const onCloseMock = vi.fn();

        render(Modal, {
            props: { isOpen: true, title: 'Test', onClose: onCloseMock, children: dummySnippet }
        });

        const dialog = screen.getByRole('dialog');
        await fireEvent.click(dialog);

        expect(onCloseMock).not.toHaveBeenCalled();
    });

    it('TIDAK memanggil onClose saat user klik di header modal', async () => {
        const onCloseMock = vi.fn();

        render(Modal, {
            props: { isOpen: true, title: 'Test', onClose: onCloseMock, children: dummySnippet }
        });

        const header = screen.getByText('Test');
        await fireEvent.click(header);

        expect(onCloseMock).not.toHaveBeenCalled();
    });

    // =========================================
    // 6. ACCESSIBILITY — Escape
    // =========================================
    it('harus memanggil onClose saat user menekan tombol Escape di keyboard', async () => {
        const onCloseMock = vi.fn();

        render(Modal, {
            props: { isOpen: true, title: 'Test', onClose: onCloseMock, children: dummySnippet }
        });

        await fireEvent.keyDown(window, { key: 'Escape' });

        expect(onCloseMock).toHaveBeenCalledTimes(1);
    });

    it('TIDAK memanggil onClose saat Escape ditekan dan modal tertutup', async () => {
        const onCloseMock = vi.fn();

        render(Modal, {
            props: { isOpen: false, title: 'Test', onClose: onCloseMock, children: dummySnippet }
        });

        await fireEvent.keyDown(window, { key: 'Escape' });

        expect(onCloseMock).not.toHaveBeenCalled();
    });
});
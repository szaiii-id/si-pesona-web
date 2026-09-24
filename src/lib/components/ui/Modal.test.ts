import { render, screen, fireEvent, cleanup } from '@testing-library/svelte';
import { describe, it, expect, vi, afterEach, beforeAll } from 'vitest';
import Modal from './Modal.svelte';
import type { Snippet } from 'svelte';

describe('Modal UI Component', () => {

    beforeAll(() => {
        // Mock Web Animations API (Svelte transitions pakai animate())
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

    // Snippet dummy — tidak render apa-apa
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
    // 3. INTERACTION — Tombol Close (X)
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
    // 4. INTERACTION — BACKDROP (DEFAULT FALSE)
    // =========================================
    // ⚠️ PERILAKU BARU: default canCloseByBackdrop=false → klik backdrop TIDAK close
    it('(default) TIDAK memanggil onClose saat backdrop diklik (canCloseByBackdrop=false)', async () => {
        const onCloseMock = vi.fn();

        render(Modal, {
            props: {
                isOpen: true,
                title: 'Test',
                onClose: onCloseMock,
                // canCloseByBackdrop default false
                children: dummySnippet
            }
        });

        const backdrop = screen.getByTestId('modal-backdrop');
        await fireEvent.click(backdrop);

        expect(onCloseMock).not.toHaveBeenCalled();
    });

    it('(opsional) MEMANGGIL onClose saat backdrop diklik jika canCloseByBackdrop=true', async () => {
        const onCloseMock = vi.fn();

        render(Modal, {
            props: {
                isOpen: true,
                title: 'Test',
                onClose: onCloseMock,
                canCloseByBackdrop: true,
                children: dummySnippet
            }
        });

        const backdrop = screen.getByTestId('modal-backdrop');
        await fireEvent.click(backdrop);

        expect(onCloseMock).toHaveBeenCalledTimes(1);
    });

    // =========================================
    // 5. EDGE CASE — klik di dalam modal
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
    // 6. ACCESSIBILITY — Escape (DEFAULT FALSE)
    // =========================================
    // ⚠️ PERILAKU BARU: default canCloseByBackdrop=false → Escape TIDAK close
    it('(default) TIDAK memanggil onClose saat Escape ditekan (canCloseByBackdrop=false)', async () => {
        const onCloseMock = vi.fn();

        render(Modal, {
            props: {
                isOpen: true,
                title: 'Test',
                onClose: onCloseMock,
                // canCloseByBackdrop default false
                children: dummySnippet
            }
        });

        await fireEvent.keyDown(window, { key: 'Escape' });

        expect(onCloseMock).not.toHaveBeenCalled();
    });

    it('(opsional) MEMANGGIL onClose saat Escape ditekan jika canCloseByBackdrop=true', async () => {
        const onCloseMock = vi.fn();

        render(Modal, {
            props: {
                isOpen: true,
                title: 'Test',
                onClose: onCloseMock,
                canCloseByBackdrop: true,
                children: dummySnippet
            }
        });

        await fireEvent.keyDown(window, { key: 'Escape' });

        expect(onCloseMock).toHaveBeenCalledTimes(1);
    });

    it('TIDAK memanggil onClose saat Escape ditekan dan modal tertutup', async () => {
        const onCloseMock = vi.fn();

        render(Modal, {
            props: {
                isOpen: false,
                title: 'Test',
                onClose: onCloseMock,
                canCloseByBackdrop: true, // sengaja true, tapi isOpen=false
                children: dummySnippet
            }
        });

        await fireEvent.keyDown(window, { key: 'Escape' });

        expect(onCloseMock).not.toHaveBeenCalled();
    });

    // =========================================
    // 7. CUSTOM maxWidth
    // =========================================
    it('harus pakai max-w-lg sebagai default', () => {
        const { container } = render(Modal, {
            props: {
                isOpen: true,
                title: 'Test',
                onClose: vi.fn(),
                children: dummySnippet
            }
        });

        const dialog = container.querySelector('[role="dialog"]');
        expect(dialog?.className).toContain('max-w-lg');
    });

    it('harus bisa custom maxWidth (mis. max-w-5xl)', () => {
        const { container } = render(Modal, {
            props: {
                isOpen: true,
                title: 'Test',
                onClose: vi.fn(),
                maxWidth: 'max-w-5xl',
                children: dummySnippet
            }
        });

        const dialog = container.querySelector('[role="dialog"]');
        expect(dialog?.className).toContain('max-w-5xl');
        expect(dialog?.className).not.toContain('max-w-lg');
    });
});
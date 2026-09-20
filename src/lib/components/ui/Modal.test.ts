import { render, screen, fireEvent, cleanup } from '@testing-library/svelte';
import { describe, it, expect, vi, beforeEach, afterEach, beforeAll } from 'vitest';
import Modal from './Modal.svelte';
import type { Snippet } from 'svelte';

describe('Modal UI Component', () => {

    // 1. Memalsukan Web Animations API agar jsdom tidak crash oleh transition Svelte 5
    beforeAll(() => {
        Element.prototype.animate = vi.fn().mockReturnValue({
            onfinish: vi.fn(),
            cancel: vi.fn(),
            play: vi.fn()
        });
    });

    afterEach(() => {
        // Membersihkan DOM setelah setiap tes agar elemen tidak menumpuk
        cleanup();
        vi.restoreAllMocks();
    });

    // Dummy function untuk memalsukan Snippet Svelte 5
    const dummySnippet = (() => {}) as unknown as Snippet;

    // ---------------------------------------------------------
    // 1. CONDITIONAL RENDERING (Apakah tersembunyi saat isOpen = false)
    // ---------------------------------------------------------
    it('TIDAK boleh merender apapun jika isOpen bernilai false', () => {
        const { container } = render(Modal, {
            props: {
                isOpen: false,
                title: 'Tes Modal',
                onClose: vi.fn(),
                children: dummySnippet
            }
        });
        
        expect(container.innerHTML).toBe('<!---->'); 
    });

    // ---------------------------------------------------------
    // 2. HAPPY PATH (Merender judul dengan benar)
    // ---------------------------------------------------------
    it('harus merender judul modal jika isOpen bernilai true', () => {
        render(Modal, {
            props: {
                isOpen: true,
                title: 'Form Tambah Satker',
                onClose: vi.fn(),
                children: dummySnippet
            }
        });

        // Memastikan judul dicetak ke layar
        expect(screen.getByText('Form Tambah Satker')).toBeTruthy();
        // Memastikan tombol silang (X) dirender
        expect(screen.getByRole('button', { name: 'Tutup modal' })).toBeTruthy();
    });

    // ---------------------------------------------------------
    // 3. INTERACTION (Tombol Close/X diklik)
    // ---------------------------------------------------------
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

    // ---------------------------------------------------------
    // 4. INTERACTION (Backdrop / Area Gelap diklik)
    // ---------------------------------------------------------
    it('harus memanggil onClose saat area latar gelap (backdrop) diklik', async () => {
        const onCloseMock = vi.fn();
        
        const { container } = render(Modal, {
            props: { isOpen: true, title: 'Test', onClose: onCloseMock, children: dummySnippet }
        });

        const backdrop = container.querySelector('.fixed.inset-0');
        if (backdrop) await fireEvent.click(backdrop);

        expect(onCloseMock).toHaveBeenCalledTimes(1);
    });

    // ---------------------------------------------------------
    // 5. EDGE CASE (Memastikan stopPropagation berfungsi)
    // ---------------------------------------------------------
    it('TIDAK boleh memanggil onClose saat user mengklik area putih di dalam Modal', async () => {
        const onCloseMock = vi.fn();
        
        render(Modal, {
            props: { isOpen: true, title: 'Test', onClose: onCloseMock, children: dummySnippet }
        });

        // Ambil elemen div modal utama (area putih)
        const modalBox = screen.getByRole('dialog');
        await fireEvent.click(modalBox);

        // Fungsi stopPropagation() harus bekerja sehingga onClose TIDAK terpanggil
        expect(onCloseMock).not.toHaveBeenCalled();
    });

    // ---------------------------------------------------------
    // 6. ACCESSIBILITY / UX (Tombol Escape ditekan)
    // ---------------------------------------------------------
    it('harus memanggil onClose saat user menekan tombol Escape di keyboard', async () => {
        const onCloseMock = vi.fn();
        
        render(Modal, {
            props: { isOpen: true, title: 'Test', onClose: onCloseMock, children: dummySnippet }
        });

        await fireEvent.keyDown(window, { key: 'Escape' });

        expect(onCloseMock).toHaveBeenCalledTimes(1);
    });
});
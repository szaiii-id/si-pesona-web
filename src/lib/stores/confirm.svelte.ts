// Svelte 5 class-based reactive state
class ConfirmDialogState {
    isOpen = $state(false);
    title = $state('');
    message = $state('');

    // Penampung Promise untuk menunggu jawaban user
    private resolver: ((value: boolean) => void) | null = null;

    // Fungsi yang akan dipanggil dari halaman manapun
    show(title: string, message: string): Promise<boolean> {
        // Kalau ada dialog sebelumnya yang masih pending,
        // resolve dulu dengan false (batalkan)
        if (this.resolver) {
            this.resolver(false);
            this.resolver = null;
        }

        this.title = title;
        this.message = message;
        this.isOpen = true;

        return new Promise((resolve) => {
            this.resolver = resolve;
        });
    }

    // Dipanggil saat user klik "Ya, Hapus"
    confirm() {
        this.isOpen = false;
        if (this.resolver) {
            this.resolver(true);
            this.resolver = null; // reset
        }
    }

    // Dipanggil saat user klik "Batal" atau tutup modal
    cancel() {
        this.isOpen = false;
        if (this.resolver) {
            this.resolver(false);
            this.resolver = null; // reset
        }
    }
}

// Ekspor satu instance (Singleton) untuk dipakai di seluruh aplikasi
export const confirmDialog = new ConfirmDialogState();
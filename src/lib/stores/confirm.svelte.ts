// Svelte 5 class-based reactive state
class ConfirmDialogState {
    isOpen = $state(false);
    title = $state('');
    message = $state('');
    
    // Penampung Promise untuk menunggu jawaban user
    private resolver: ((value: boolean) => void) | null = null;

    // Fungsi yang akan dipanggil dari halaman manapun
    show(title: string, message: string): Promise<boolean> {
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
        if (this.resolver) this.resolver(true);
    }

    // Dipanggil saat user klik "Batal" atau tutup modal
    cancel() {
        this.isOpen = false;
        if (this.resolver) this.resolver(false);
    }
}

// Ekspor satu instance (Singleton) untuk dipakai di seluruh aplikasi
export const confirmDialog = new ConfirmDialogState();
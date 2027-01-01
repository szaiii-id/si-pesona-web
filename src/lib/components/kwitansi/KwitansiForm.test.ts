import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import KwitansiForm from './KwitansiForm.svelte';
import { kwitansiService } from '$lib/services/kwitansiService';

vi.mock('$lib/services/instansiService', () => ({
	instansiService: { get: vi.fn().mockResolvedValue({}) }
}));
vi.mock('$lib/services/kwitansiService', () => ({
	kwitansiService: { create: vi.fn(), update: vi.fn() }
}));

describe('KwitansiForm', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(kwitansiService.create).mockResolvedValue({} as never);
	});

	afterEach(() => cleanup());

	it('tidak menampilkan toggle kotak paraf PPK dan tidak mengirim field deprecated', async () => {
		render(KwitansiForm, { props: { mode: 'tambah' } });

		expect(screen.queryByText(/Tampilkan kotak paraf/i)).not.toBeInTheDocument();
		expect(screen.queryByLabelText(/kotak paraf/i)).not.toBeInTheDocument();

		await fireEvent.click(screen.getByRole('button', { name: 'Simpan Kwitansi' }));
		await waitFor(() => expect(kwitansiService.create).toHaveBeenCalledTimes(1));
		const payload = vi.mocked(kwitansiService.create).mock.calls[0][0];
		expect(payload).not.toHaveProperty('tampilkan_kotak_paraf_ppk');
	});
});

<script lang="ts">
	import { confirmDialog } from '$lib/stores/confirm.svelte';
	import { triggerDownload } from '$lib/api/client';
	import { suratTugasService } from '$lib/services/suratTugasService';
	import type { LaporanPD, LaporanPenandatangan } from '$lib/types/perjalananDinas';

	interface Props {
		sptId: number;
		canMutate?: boolean;
	}

	let { sptId, canMutate = false }: Props = $props();

	let laporan = $state<LaporanPD | null>(null);
	let loading = $state(false);
	let saving = $state(false);
	let uploading = $state(false);
	let downloading = $state<'docx' | 'pdf' | null>(null);
	let errorMessage = $state<string | null>(null);
	let successMessage = $state<string | null>(null);
	let initialized = $state(false);

	let form = $state({
		dasar_items: [''],
		tanggal_tempat: '',
		keperluan: '',
		hasil_laporan: '',
		tindak_lanjut: '',
		penandatangan_peserta: [] as LaporanPenandatangan[]
	});
	let fotoFile = $state<File | null>(null);
	let fotoKeterangan = $state('');
	let fotoInput = $state<HTMLInputElement | null>(null);

	function isiForm(data: LaporanPD) {
		form = {
			dasar_items: data.dasar_items?.length ? [...data.dasar_items] : [''],
			tanggal_tempat: data.tanggal_tempat || '',
			keperluan: data.keperluan || '',
			hasil_laporan: data.hasil_laporan || '',
			tindak_lanjut: data.tindak_lanjut || '',
			penandatangan_peserta: (data.penandatangan_peserta || []).map((p) => ({ ...p }))
		};
	}

	async function load() {
		loading = true;
		errorMessage = null;
		try {
			const data = await suratTugasService.getLaporan(sptId);
			laporan = data;
			isiForm(data);
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal memuat laporan PD.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		if (!initialized) {
			initialized = true;
			void load();
		}
	});

	function tambahDasar() {
		form.dasar_items = [...form.dasar_items, ''];
	}

	function hapusDasar(index: number) {
		form.dasar_items =
			form.dasar_items.length === 1 ? [''] : form.dasar_items.filter((_, i) => i !== index);
	}

	async function handleSave(event: Event) {
		event.preventDefault();
		if (saving) return;
		saving = true;
		errorMessage = null;
		successMessage = null;
		try {
			const data = await suratTugasService.saveLaporan(sptId, {
				dasar_items: form.dasar_items.map((d) => d.trim()).filter(Boolean),
				tanggal_tempat: form.tanggal_tempat.trim(),
				keperluan: form.keperluan.trim(),
				hasil_laporan: form.hasil_laporan.trim(),
				tindak_lanjut: form.tindak_lanjut.trim(),
				penandatangan_peserta: form.penandatangan_peserta.map((p) => ({
					pegawai_id: p.pegawai_id ?? undefined,
					nama: p.nama.trim(),
					nip: p.nip.trim(),
					jabatan: p.jabatan.trim(),
					urutan: p.urutan
				}))
			});
			laporan = data;
			isiForm(data);
			successMessage = 'Laporan perjalanan dinas berhasil disimpan.';
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal menyimpan laporan PD.';
		} finally {
			saving = false;
		}
	}

	function pilihFoto(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		fotoFile = input.files?.[0] ?? null;
	}

	async function handleUploadFoto(event: Event) {
		event.preventDefault();
		if (uploading) return;
		if (!fotoFile) {
			errorMessage = 'File foto wajib dipilih.';
			return;
		}
		if (!fotoKeterangan.trim()) {
			errorMessage = 'Keterangan foto wajib diisi.';
			return;
		}
		uploading = true;
		errorMessage = null;
		successMessage = null;
		try {
			const data = await suratTugasService.uploadLaporanFoto(
				sptId,
				fotoFile,
				fotoKeterangan.trim()
			);
			laporan = data;
			fotoFile = null;
			fotoKeterangan = '';
			if (fotoInput) fotoInput.value = '';
			successMessage = 'Foto laporan berhasil diunggah.';
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengunggah foto laporan.';
		} finally {
			uploading = false;
		}
	}

	async function handleHapusFoto(fotoId: number) {
		const ok = await confirmDialog.show('Hapus Foto Laporan', 'Hapus foto dokumentasi ini?');
		if (!ok) return;
		errorMessage = null;
		try {
			const data = await suratTugasService.deleteLaporanFoto(sptId, fotoId);
			laporan = data;
			successMessage = 'Foto laporan berhasil dihapus.';
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal menghapus foto laporan.';
		}
	}

	async function handlePratinjauFoto(fotoId: number) {
		errorMessage = null;
		try {
			const { blob } = await suratTugasService.downloadLaporanFoto(sptId, fotoId, true);
			const url = URL.createObjectURL(blob);
			window.open(url, '_blank', 'noopener');
			setTimeout(() => URL.revokeObjectURL(url), 10000);
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal memuat foto.';
		}
	}

	async function handleDokumen(format: 'docx' | 'pdf') {
		downloading = format;
		errorMessage = null;
		try {
			const { blob, filename } = await suratTugasService.dokumenLaporan(sptId, format);
			triggerDownload(blob, filename || `laporan_pd.${format}`);
			successMessage = `Dokumen laporan PD ${format.toUpperCase()} berhasil diunduh.`;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengunduh laporan PD.';
		} finally {
			downloading = null;
		}
	}
</script>

<div class="space-y-4" data-testid="laporan-pd-panel">
	{#if errorMessage}
		<div class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
			{errorMessage}
		</div>
	{/if}
	{#if successMessage}
		<div class="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
			{successMessage}
		</div>
	{/if}
	{#if loading}
		<p class="text-sm text-gray-500">Memuat laporan perjalanan dinas...</p>
	{:else}
		<div class="flex flex-wrap justify-end gap-2">
			<button
				type="button"
				onclick={() => handleDokumen('docx')}
				disabled={downloading !== null}
				class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
			>
				{downloading === 'docx' ? 'Menyiapkan...' : 'Cetak Word (.docx)'}
			</button>
			<button
				type="button"
				onclick={() => handleDokumen('pdf')}
				disabled={downloading !== null}
				class="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
			>
				{downloading === 'pdf' ? 'Menyiapkan...' : 'Cetak PDF (.pdf)'}
			</button>
		</div>

		<form onsubmit={handleSave} class="space-y-4">
			<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
				<div class="mb-2 flex items-center justify-between">
					<h3 class="text-sm font-semibold tracking-wider text-gray-400 uppercase">I. Dasar</h3>
					{#if canMutate}
						<button
							type="button"
							onclick={tambahDasar}
							class="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700"
							>+ Tambah Dasar</button
						>
					{/if}
				</div>
				<div class="space-y-2">
					{#each form.dasar_items as _, index (index)}
						<div class="flex gap-2">
							<input
								type="text"
								aria-label={`Dasar ${index + 1}`}
								bind:value={form.dasar_items[index]}
								disabled={!canMutate}
								maxlength="2000"
								class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
							/>
							{#if canMutate}
								<button
									type="button"
									onclick={() => hapusDasar(index)}
									class="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
									>Hapus</button
								>
							{/if}
						</div>
					{/each}
				</div>
			</div>

			<div
				class="grid grid-cols-1 gap-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm sm:grid-cols-2"
			>
				<div>
					<label for="laporan_tanggal_tempat" class="mb-1 block text-sm font-medium text-gray-700"
						>II. Tanggal/Tempat</label
					>
					<input
						id="laporan_tanggal_tempat"
						type="text"
						bind:value={form.tanggal_tempat}
						disabled={!canMutate}
						maxlength="500"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label for="laporan_keperluan" class="mb-1 block text-sm font-medium text-gray-700"
						>III. Keperluan</label
					>
					<textarea
						id="laporan_keperluan"
						bind:value={form.keperluan}
						disabled={!canMutate}
						rows="2"
						maxlength="5000"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"></textarea>
				</div>
				<div class="sm:col-span-2">
					<label for="laporan_hasil" class="mb-1 block text-sm font-medium text-gray-700"
						>IV. Hasil</label
					>
					<textarea
						id="laporan_hasil"
						bind:value={form.hasil_laporan}
						disabled={!canMutate}
						rows="4"
						maxlength="10000"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"></textarea>
				</div>
				<div class="sm:col-span-2">
					<label for="laporan_tindak_lanjut" class="mb-1 block text-sm font-medium text-gray-700"
						>Tindak Lanjut</label
					>
					<textarea
						id="laporan_tindak_lanjut"
						bind:value={form.tindak_lanjut}
						disabled={!canMutate}
						rows="3"
						maxlength="5000"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"></textarea>
				</div>
			</div>

			<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
				<h3 class="mb-3 text-sm font-semibold tracking-wider text-gray-400 uppercase">
					Penandatangan Peserta
				</h3>
				<div class="space-y-3">
					{#each form.penandatangan_peserta as peserta, index (index)}
						<div
							class="grid grid-cols-1 gap-2 rounded-lg border border-gray-100 p-3 sm:grid-cols-3"
						>
							<input
								type="text"
								aria-label={`Nama penandatangan ${index + 1}`}
								placeholder="Nama"
								bind:value={peserta.nama}
								disabled={!canMutate}
								maxlength="200"
								class="rounded-lg border border-gray-200 px-3 py-2 text-sm"
							/>
							<input
								type="text"
								aria-label={`NIP penandatangan ${index + 1}`}
								placeholder="NIP"
								bind:value={peserta.nip}
								disabled={!canMutate}
								maxlength="100"
								class="rounded-lg border border-gray-200 px-3 py-2 text-sm"
							/>
							<input
								type="text"
								aria-label={`Jabatan penandatangan ${index + 1}`}
								placeholder="Jabatan"
								bind:value={peserta.jabatan}
								disabled={!canMutate}
								maxlength="255"
								class="rounded-lg border border-gray-200 px-3 py-2 text-sm"
							/>
						</div>
					{/each}
				</div>
			</div>

			{#if canMutate}
				<div class="flex justify-end">
					<button
						type="submit"
						disabled={saving}
						class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
					>
						{saving ? 'Menyimpan...' : 'Simpan Laporan'}
					</button>
				</div>
			{/if}
		</form>

		<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<h3 class="mb-3 text-sm font-semibold tracking-wider text-gray-400 uppercase">
				Foto Dokumentasi
			</h3>
			{#if canMutate}
				<form
					onsubmit={handleUploadFoto}
					class="mb-4 space-y-3 rounded-lg border border-gray-100 p-3"
				>
					<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<div>
							<label for="laporan_foto_file" class="mb-1 block text-sm font-medium text-gray-700"
								>File Foto (JPG/PNG, maks 10 MB)</label
							>
							<input
								id="laporan_foto_file"
								bind:this={fotoInput}
								type="file"
								accept=".jpg,.jpeg,.png"
								onchange={pilihFoto}
								class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
							/>
						</div>
						<div>
							<label
								for="laporan_foto_keterangan"
								class="mb-1 block text-sm font-medium text-gray-700">Keterangan Foto</label
							>
							<input
								id="laporan_foto_keterangan"
								type="text"
								bind:value={fotoKeterangan}
								maxlength="2000"
								class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
							/>
						</div>
					</div>
					<div class="flex justify-end">
						<button
							type="submit"
							disabled={uploading}
							class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
						>
							{uploading ? 'Mengunggah...' : 'Unggah Foto'}
						</button>
					</div>
				</form>
			{/if}
			{#if !laporan?.foto?.length}
				<p class="text-sm text-gray-400 italic">Belum ada foto dokumentasi.</p>
			{:else}
				<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
					{#each laporan.foto as foto (foto.id)}
						<div class="rounded-lg border border-gray-100 p-3 text-sm">
							<p class="font-medium text-gray-800">
								{foto.urutan}. {foto.keterangan_foto || 'Foto'}
							</p>
							<p class="text-xs text-gray-500">{foto.mime_type} • {foto.ukuran_bytes} bytes</p>
							<div class="mt-2 flex gap-2">
								<button
									type="button"
									onclick={() => handlePratinjauFoto(foto.id)}
									class="rounded-md bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700"
									>Pratinjau</button
								>
								{#if canMutate}
									<button
										type="button"
										onclick={() => handleHapusFoto(foto.id)}
										class="rounded-md bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700"
										>Hapus</button
									>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
</div>

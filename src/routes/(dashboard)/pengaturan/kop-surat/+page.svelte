<script lang="ts">
	import type { PageData } from './$types';
	import { instansiService, instansiLogoUrl } from '$lib/services/instansiService';
	import type { Instansi } from '$lib/types/instansi';
	import { confirmDialog } from '$lib/stores/confirm.svelte';
	import { user } from '$lib/stores/authStore';
	import type { KopSnapshotSummary } from '$lib/types/kopSnapshot';

	let { data }: { data: PageData } = $props();

	let instansi = $state<Instansi | null>(data.instansi);
	let form = $state({
		pemprov: data.instansi?.pemprov ?? '',
		dinas: data.instansi?.dinas ?? '',
		alamat: data.instansi?.alamat ?? '',
		telepon: data.instansi?.telepon ?? '',
		website: data.instansi?.website ?? '',
		email: data.instansi?.email ?? '',
		kota: data.instansi?.kota ?? '',
		kode_klasifikasi_surat: data.instansi?.kode_klasifikasi_surat ?? '',
		kode_instansi_surat: data.instansi?.kode_instansi_surat ?? '',
		pejabat_atas_jabatan: data.instansi?.pejabat_atas_jabatan ?? '',
		pejabat_atas_nama: data.instansi?.pejabat_atas_nama ?? '',
		pejabat_atas_pangkat: data.instansi?.pejabat_atas_pangkat ?? '',
		pejabat_atas_nip: data.instansi?.pejabat_atas_nip ?? '',
		formulir_kepada: data.instansi?.formulir_kepada ?? '',
		formulir_cq: data.instansi?.formulir_cq ?? '',
		formulir_kota_tujuan: data.instansi?.formulir_kota_tujuan ?? '',
		kode_klasifikasi_spt: data.instansi?.kode_klasifikasi_spt ?? '',
		spt_ditetapkan_di: data.instansi?.spt_ditetapkan_di ?? '',
		spt_penandatangan_label: data.instansi?.spt_penandatangan_label ?? '',
		spt_penandatangan_nama: data.instansi?.spt_penandatangan_nama ?? '',
		spt_penandatangan_pangkat: data.instansi?.spt_penandatangan_pangkat ?? '',
		spt_penandatangan_nip: data.instansi?.spt_penandatangan_nip ?? '',
		judul_sppd: data.instansi?.judul_sppd ?? 'SPD',
		tampilkan_pangkat_pa_sppd: data.instansi?.tampilkan_pangkat_pa_sppd ?? false,
		teks_perhatian_sppd: data.instansi?.teks_perhatian_sppd ?? '',
		pa_label: data.instansi?.pa_label ?? 'Pengguna Anggaran',
		ppk_label: data.instansi?.ppk_label ?? 'PPK-SKPD',
		bendahara_pegawai_id: data.instansi?.bendahara_pegawai_id ?? null,
		bendahara_nama: data.instansi?.bendahara_nama ?? '',
		bendahara_nip: data.instansi?.bendahara_nip ?? '',
		pptk_pegawai_id: data.instansi?.pptk_pegawai_id ?? null,
		pptk_nama: data.instansi?.pptk_nama ?? '',
		pptk_nip: data.instansi?.pptk_nip ?? ''
	});

	let sptNomorAwal = $state(data.instansi?.spt_nomor_awal?.toString() ?? '');

	let selectedFile = $state<File | null>(null);
	let localLogoPreview = $state<string | null>(null);
	let isSaving = $state(false);
	let isUploading = $state(false);
	let isDeleting = $state(false);
	let errorMessage = $state<string | null>(data.error);
	let successMessage = $state<string | null>(null);

	const isAdmin = $derived($user?.role === 'admin');
	let kopSnapshots = $state.raw<KopSnapshotSummary[]>([]);
	let legacyUnpinnedCount = $state(0);
	let loadingSnapshots = $state(false);
	let backfilling = $state(false);

	const logoSrc = $derived(localLogoPreview || instansiLogoUrl(instansi));

	function formatDateTime(value: string): string {
		if (!value) return '-';
		const d = new Date(value);
		return Number.isNaN(d.getTime())
			? value
			: d.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
	}

	async function loadKopSnapshots() {
		if (!isAdmin) return;
		loadingSnapshots = true;
		try {
			const res = await instansiService.listKopSnapshots();
			kopSnapshots = res.data ?? [];
			legacyUnpinnedCount = res.legacy_unpinned_count ?? 0;
		} catch {
			// Riwayat bersifat informasi tambahan; jangan ganggu form utama.
			kopSnapshots = [];
			legacyUnpinnedCount = 0;
		} finally {
			loadingSnapshots = false;
		}
	}

	async function handleBackfillKop() {
		if (!isAdmin || backfilling) return;
		backfilling = true;
		clearMessages();
		try {
			const res = await instansiService.backfillKopSnapshots();
			successMessage = `Backfill arsip kop selesai: ${res.total} dokumen final dibekukan.`;
			await loadKopSnapshots();
		} catch (error) {
			errorMessage =
				error instanceof Error ? error.message : 'Gagal menjalankan backfill arsip kop.';
		} finally {
			backfilling = false;
		}
	}

	$effect(() => {
		if (isAdmin) void loadKopSnapshots();
	});

	function clearMessages() {
		errorMessage = null;
		successMessage = null;
	}

	function handleFileChange(event: Event) {
		clearMessages();
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0] ?? null;
		if (localLogoPreview) URL.revokeObjectURL(localLogoPreview);
		localLogoPreview = null;
		selectedFile = null;
		if (!file) return;
		if (!['image/png', 'image/jpeg'].includes(file.type)) {
			errorMessage = 'Logo harus berformat PNG atau JPG.';
			input.value = '';
			return;
		}
		if (file.size > 2 * 1024 * 1024) {
			errorMessage = 'Ukuran logo maksimal 2 MB.';
			input.value = '';
			return;
		}
		selectedFile = file;
		localLogoPreview = URL.createObjectURL(file);
	}

	async function handleSave(event: Event) {
		event.preventDefault();
		if (isSaving) return;
		clearMessages();
		const nomorAwal = sptNomorAwal.trim();
		if (nomorAwal !== '' && (!Number.isInteger(Number(nomorAwal)) || Number(nomorAwal) < 1)) {
			errorMessage = 'Nomor urut awal SPT harus bilangan bulat minimal 1 atau dikosongkan.';
			return;
		}
		isSaving = true;
		try {
			const updated = await instansiService.update({
				...form,
				spt_nomor_awal: nomorAwal === '' ? null : Number(nomorAwal)
			});
			instansi = updated;
			successMessage = 'Pengaturan kop surat berhasil disimpan.';
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : 'Gagal menyimpan pengaturan.';
		} finally {
			isSaving = false;
		}
	}

	async function handleUploadLogo() {
		if (!selectedFile || isUploading) return;
		clearMessages();
		isUploading = true;
		try {
			const updated = await instansiService.uploadLogo(selectedFile);
			instansi = updated;
			selectedFile = null;
			if (localLogoPreview) URL.revokeObjectURL(localLogoPreview);
			localLogoPreview = null;
			successMessage = 'Logo kop surat berhasil diperbarui.';
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : 'Gagal mengunggah logo.';
		} finally {
			isUploading = false;
		}
	}

	async function handleDeleteLogo() {
		if (!instansi?.has_logo || isDeleting) return;
		const confirmed = await confirmDialog.show(
			'Hapus Logo Kop Surat',
			'Logo akan dihapus dari kop surat dan dokumen. Lanjutkan?'
		);
		if (!confirmed) return;
		clearMessages();
		isDeleting = true;
		try {
			instansi = await instansiService.deleteLogo();
			if (localLogoPreview) URL.revokeObjectURL(localLogoPreview);
			localLogoPreview = null;
			selectedFile = null;
			successMessage = 'Logo kop surat berhasil dihapus.';
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : 'Gagal menghapus logo.';
		} finally {
			isDeleting = false;
		}
	}
</script>

<svelte:head>
	<title>Pengaturan Instansi & Kop Surat — SI-PESONA</title>
</svelte:head>

<div class="mx-auto max-w-5xl p-4 md:p-6">
	<div class="mb-6">
		<h1 class="text-2xl font-bold text-gray-800">Pengaturan Instansi &amp; Kop Surat</h1>
		<p class="mt-1 text-sm text-gray-500">
			Atur identitas instansi, logo, tujuan formulir, pejabat atas dokumen cuti, serta default
			penandatangan dan penomoran Surat Perintah Tugas (Word, PDF, dan Excel).
		</p>
	</div>

	{#if errorMessage}
		<div class="mb-4 rounded-lg border-l-4 border-red-500 bg-red-50 p-4">
			<p class="text-sm text-red-700">{errorMessage}</p>
		</div>
	{/if}
	{#if successMessage}
		<div class="mb-4 rounded-lg border-l-4 border-emerald-500 bg-emerald-50 p-4">
			<p class="text-sm text-emerald-700">{successMessage}</p>
		</div>
	{/if}

	<div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
		<form
			class="space-y-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm lg:col-span-2"
			onsubmit={handleSave}
		>
			<h2 class="text-sm font-semibold tracking-wider text-gray-500 uppercase">
				Identitas Instansi
			</h2>

			<div>
				<label for="pemprov" class="mb-1.5 block text-sm font-medium text-gray-700"
					>Nama Pemerintah</label
				>
				<input
					id="pemprov"
					bind:value={form.pemprov}
					required
					maxlength="200"
					class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
				/>
			</div>

			<div>
				<label for="dinas" class="mb-1.5 block text-sm font-medium text-gray-700">Nama Dinas</label>
				<input
					id="dinas"
					bind:value={form.dinas}
					required
					maxlength="200"
					class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
				/>
			</div>

			<div>
				<label for="alamat" class="mb-1.5 block text-sm font-medium text-gray-700">Alamat</label>
				<textarea
					id="alamat"
					bind:value={form.alamat}
					required
					rows="2"
					maxlength="500"
					class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
				></textarea>
			</div>

			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<div>
					<label for="telepon" class="mb-1.5 block text-sm font-medium text-gray-700">Telepon</label
					>
					<input
						id="telepon"
						bind:value={form.telepon}
						maxlength="100"
						class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
					/>
				</div>
				<div>
					<label for="kota" class="mb-1.5 block text-sm font-medium text-gray-700">Kota</label>
					<input
						id="kota"
						bind:value={form.kota}
						required
						maxlength="100"
						class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
					/>
				</div>
				<div>
					<label for="website" class="mb-1.5 block text-sm font-medium text-gray-700">Website</label
					>
					<input
						id="website"
						bind:value={form.website}
						maxlength="200"
						class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
					/>
				</div>
				<div>
					<label for="email" class="mb-1.5 block text-sm font-medium text-gray-700">Email</label>
					<input
						id="email"
						type="email"
						bind:value={form.email}
						maxlength="150"
						class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
					/>
				</div>
				<div>
					<label for="kode_klasifikasi_surat" class="mb-1.5 block text-sm font-medium text-gray-700"
						>Kode Klasifikasi Surat</label
					>
					<input
						id="kode_klasifikasi_surat"
						bind:value={form.kode_klasifikasi_surat}
						required
						maxlength="50"
						class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
					/>
				</div>
				<div>
					<label for="kode_instansi_surat" class="mb-1.5 block text-sm font-medium text-gray-700"
						>Kode Instansi Surat</label
					>
					<input
						id="kode_instansi_surat"
						bind:value={form.kode_instansi_surat}
						required
						maxlength="50"
						placeholder="cth: DISPAR"
						class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
					/>
					<p class="mt-1 text-xs text-gray-500">
						Dipakai pada nomor surat; segmen kode instansi di nomor SPT otomatis kapital.
					</p>
				</div>
			</div>

			<div class="border-t border-gray-100 pt-4">
				<h2 class="mb-1 text-sm font-semibold tracking-wider text-gray-500 uppercase">
					Tujuan Formulir Cuti
				</h2>
				<p class="mb-3 text-xs text-gray-500">
					Blok tujuan pada Formulir Permintaan Cuti. Kosongkan ketiganya jika blok tujuan tidak
					ingin ditampilkan.
				</p>
				<div class="space-y-4">
					<div>
						<label for="formulir_kepada" class="mb-1.5 block text-sm font-medium text-gray-700"
							>Baris Tujuan (Yth.)</label
						>
						<input
							id="formulir_kepada"
							bind:value={form.formulir_kepada}
							maxlength="300"
							placeholder="cth: Yth. BUPATI ..."
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
						/>
					</div>
					<div>
						<label for="formulir_cq" class="mb-1.5 block text-sm font-medium text-gray-700"
							>Baris Cq.</label
						>
						<input
							id="formulir_cq"
							bind:value={form.formulir_cq}
							maxlength="300"
							placeholder="cth: Cq. Kepala BKPSDM ..."
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
						/>
					</div>
					<div>
						<label for="formulir_kota_tujuan" class="mb-1.5 block text-sm font-medium text-gray-700"
							>Kota Tujuan</label
						>
						<input
							id="formulir_kota_tujuan"
							bind:value={form.formulir_kota_tujuan}
							maxlength="150"
							placeholder="cth: Banjarbaru"
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
						/>
					</div>
				</div>
			</div>

			<div class="border-t border-gray-100 pt-4">
				<h2 class="mb-1 text-sm font-semibold tracking-wider text-gray-500 uppercase">
					Pejabat Atas / Pimpinan Tertinggi
				</h2>
				<p class="mb-3 text-xs text-gray-500">
					Menjadi default penandatangan utama SPT, SPPD, rincian biaya/DPR, kwitansi, dan surat
					cuti. Nama, pangkat, dan NIP yang diisi akan disimpan sebagai snapshot pada dokumen.
				</p>
				<div class="space-y-4">
					<div>
						<label for="pejabat_atas_jabatan" class="mb-1.5 block text-sm font-medium text-gray-700"
							>Jabatan Pejabat Atas</label
						>
						<input
							id="pejabat_atas_jabatan"
							bind:value={form.pejabat_atas_jabatan}
							maxlength="200"
							placeholder="cth: Kepala Dinas Pariwisata"
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
						/>
					</div>
					<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<div>
							<label for="pejabat_atas_nama" class="mb-1.5 block text-sm font-medium text-gray-700"
								>Nama Pejabat Atas</label
							>
							<input
								id="pejabat_atas_nama"
								bind:value={form.pejabat_atas_nama}
								maxlength="150"
								placeholder="cth: Nama lengkap pimpinan"
								class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
							/>
						</div>
						<div>
							<label for="pejabat_atas_nip" class="mb-1.5 block text-sm font-medium text-gray-700"
								>NIP Pejabat Atas</label
							>
							<input
								id="pejabat_atas_nip"
								bind:value={form.pejabat_atas_nip}
								maxlength="50"
								placeholder="NIP pimpinan"
								class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
							/>
						</div>
						<div class="sm:col-span-2">
							<label
								for="pejabat_atas_pangkat"
								class="mb-1.5 block text-sm font-medium text-gray-700"
								>Pangkat / Golongan Pejabat Atas</label
							>
							<input
								id="pejabat_atas_pangkat"
								bind:value={form.pejabat_atas_pangkat}
								maxlength="200"
								placeholder="cth: Pembina Utama Muda/IV.c"
								class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
							/>
						</div>
					</div>
				</div>
			</div>

			<div class="border-t border-gray-100 pt-4">
				<h2 class="mb-1 text-sm font-semibold tracking-wider text-gray-500 uppercase">
					Pengaturan SPPD &amp; Penandatangan
				</h2>
				<p class="mb-3 text-xs text-gray-500">
					Dipakai sebagai nilai default dokumen SPPD dan buku penomoran surat.
				</p>
				<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
					<div>
						<label for="judul_sppd" class="mb-1.5 block text-sm font-medium text-gray-700"
							>Judul SPPD</label
						>
						<input
							id="judul_sppd"
							type="text"
							bind:value={form.judul_sppd}
							maxlength="100"
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
						/>
					</div>
					<div>
						<label for="pa_label" class="mb-1.5 block text-sm font-medium text-gray-700"
							>Label PA</label
						>
						<input
							id="pa_label"
							type="text"
							bind:value={form.pa_label}
							maxlength="200"
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
						/>
					</div>
					<div>
						<label for="ppk_label" class="mb-1.5 block text-sm font-medium text-gray-700"
							>Label PPK</label
						>
						<input
							id="ppk_label"
							type="text"
							bind:value={form.ppk_label}
							maxlength="200"
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
						/>
					</div>
					<label class="flex items-center gap-2 pt-6 text-sm text-gray-700">
						<input
							id="tampilkan_pangkat_pa_sppd"
							type="checkbox"
							bind:checked={form.tampilkan_pangkat_pa_sppd}
						/>
						Tampilkan pangkat PA pada SPPD
					</label>
					<div class="sm:col-span-2">
						<label for="teks_perhatian_sppd" class="mb-1.5 block text-sm font-medium text-gray-700"
							>Teks Perhatian SPPD</label
						>
						<textarea
							id="teks_perhatian_sppd"
							bind:value={form.teks_perhatian_sppd}
							rows="2"
							maxlength="5000"
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
						></textarea>
					</div>
					{#each [{ prefix: 'bendahara', label: 'Bendahara' }, { prefix: 'pptk', label: 'PPTK' }] as item}
						<div class="sm:col-span-2">
							<p class="mb-2 text-xs font-semibold tracking-wider text-gray-400 uppercase">
								{item.label}
							</p>
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
								<div>
									<label
										for={`${item.prefix}_nama`}
										class="mb-1 block text-xs font-medium text-gray-600">Nama</label
									>
									<input
										id={`${item.prefix}_nama`}
										type="text"
										bind:value={form[`${item.prefix}_nama` as 'bendahara_nama' | 'pptk_nama']}
										maxlength="200"
										class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
									/>
								</div>
								<div>
									<label
										for={`${item.prefix}_nip`}
										class="mb-1 block text-xs font-medium text-gray-600">NIP</label
									>
									<input
										id={`${item.prefix}_nip`}
										type="text"
										bind:value={form[`${item.prefix}_nip` as 'bendahara_nip' | 'pptk_nip']}
										maxlength="100"
										class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
									/>
								</div>
								<div>
									<label
										for={`${item.prefix}_pegawai_id`}
										class="mb-1 block text-xs font-medium text-gray-600"
										>ID Pegawai (opsional)</label
									>
									<input
										id={`${item.prefix}_pegawai_id`}
										type="number"
										min="1"
										value={form[
											`${item.prefix}_pegawai_id` as 'bendahara_pegawai_id' | 'pptk_pegawai_id'
										] ?? ''}
										oninput={(event) =>
											(form[
												`${item.prefix}_pegawai_id` as 'bendahara_pegawai_id' | 'pptk_pegawai_id'
											] = event.currentTarget.value ? Number(event.currentTarget.value) : null)}
										class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
									/>
								</div>
							</div>
						</div>
					{/each}
				</div>
			</div>

			<div class="border-t border-gray-100 pt-4">
				<h2 class="mb-1 text-sm font-semibold tracking-wider text-gray-500 uppercase">
					Default Surat Perintah Tugas (SPT)
				</h2>
				<p class="mb-3 text-xs text-gray-500">
					Nilai default untuk form dan dokumen SPT. Semua field dapat di-override per SPT. Penomoran
					berlanjut lintas bulan dan hanya reset saat berganti tahun kalender.
				</p>
				<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
					<div>
						<label for="kode_klasifikasi_spt" class="mb-1.5 block text-sm font-medium text-gray-700"
							>Kode Klasifikasi SPT</label
						>
						<input
							id="kode_klasifikasi_spt"
							bind:value={form.kode_klasifikasi_spt}
							maxlength="100"
							placeholder="cth: 000.1.2.3"
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
						/>
					</div>
					<div>
						<label for="spt_nomor_awal" class="mb-1.5 block text-sm font-medium text-gray-700"
							>Nomor Urut Awal per Tahun</label
						>
						<input
							id="spt_nomor_awal"
							type="number"
							min="1"
							step="1"
							value={sptNomorAwal}
							oninput={(event) => (sptNomorAwal = event.currentTarget.value)}
							placeholder="Kosong = 1"
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
						/>
					</div>
					<div>
						<label for="spt_ditetapkan_di" class="mb-1.5 block text-sm font-medium text-gray-700"
							>Ditetapkan Di</label
						>
						<input
							id="spt_ditetapkan_di"
							bind:value={form.spt_ditetapkan_di}
							maxlength="200"
							placeholder="cth: Banjarbaru"
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
						/>
					</div>
					<div>
						<label
							for="spt_penandatangan_label"
							class="mb-1.5 block text-sm font-medium text-gray-700"
							>Label Jabatan Penandatangan (Opsional)</label
						>
						<input
							id="spt_penandatangan_label"
							bind:value={form.spt_penandatangan_label}
							maxlength="200"
							placeholder="Kosongkan = ikut Pejabat Atas"
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
						/>
					</div>
					<div>
						<label
							for="spt_penandatangan_nama"
							class="mb-1.5 block text-sm font-medium text-gray-700">Nama Penandatangan</label
						>
						<input
							id="spt_penandatangan_nama"
							bind:value={form.spt_penandatangan_nama}
							maxlength="200"
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
						/>
						<p class="mt-1 text-xs text-gray-500">
							Isi blok penandatangan SPT hanya bila berbeda dari Pejabat Atas (mis. Plt/Plh/a.n.).
							Kosongkan agar otomatis mengikuti Pejabat Atas.
						</p>
					</div>
					<div>
						<label
							for="spt_penandatangan_nip"
							class="mb-1.5 block text-sm font-medium text-gray-700">NIP Penandatangan</label
						>
						<input
							id="spt_penandatangan_nip"
							bind:value={form.spt_penandatangan_nip}
							maxlength="100"
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
						/>
					</div>
					<div class="sm:col-span-2">
						<label
							for="spt_penandatangan_pangkat"
							class="mb-1.5 block text-sm font-medium text-gray-700"
							>Pangkat / Golongan Penandatangan</label
						>
						<input
							id="spt_penandatangan_pangkat"
							bind:value={form.spt_penandatangan_pangkat}
							maxlength="200"
							placeholder="cth: Pembina Utama Madya/IV.d"
							class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
						/>
					</div>
				</div>
			</div>

			<div class="flex justify-end pt-2">
				<button
					type="submit"
					disabled={isSaving}
					class="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
				>
					{isSaving ? 'Menyimpan...' : 'Simpan Pengaturan'}
				</button>
			</div>
		</form>

		<div class="space-y-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<h2 class="text-sm font-semibold tracking-wider text-gray-500 uppercase">Logo Kop</h2>
			<p class="rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs text-blue-800">
				Perubahan kop &amp; logo hanya berlaku untuk draft dan dokumen baru; dokumen yang sudah
				terbit tetap memakai arsip kop saat diterbitkan.
			</p>

			<div
				class="flex min-h-36 items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4"
			>
				{#if logoSrc}
					<img src={logoSrc} alt="Logo instansi" class="max-h-28 max-w-full object-contain" />
				{:else}
					<p class="text-center text-sm text-gray-400">Belum ada logo</p>
				{/if}
			</div>

			<div>
				<label for="logo" class="mb-1.5 block text-sm font-medium text-gray-700"
					>Pilih Logo (PNG/JPG, maks 2 MB)</label
				>
				<input
					id="logo"
					type="file"
					accept="image/png,image/jpeg"
					onchange={handleFileChange}
					class="block w-full text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
				/>
			</div>

			<div class="flex flex-wrap gap-2">
				<button
					type="button"
					onclick={handleUploadLogo}
					disabled={!selectedFile || isUploading}
					class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
				>
					{isUploading ? 'Mengunggah...' : 'Unggah Logo'}
				</button>
				{#if instansi?.has_logo && !instansi?.is_default_logo}
					<button
						type="button"
						onclick={handleDeleteLogo}
						disabled={isDeleting}
						class="rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
					>
						{isDeleting ? 'Menghapus...' : 'Hapus Logo'}
					</button>
				{/if}
			</div>

			<div class="rounded-lg bg-gray-50 p-4">
				<p class="mb-3 text-xs font-semibold tracking-wider text-gray-400 uppercase">Preview Kop</p>
				<div class="flex items-center gap-3 border-b-2 border-gray-800 pb-2">
					{#if logoSrc}
						<img src={logoSrc} alt="" class="h-14 w-14 shrink-0 object-contain" />
					{/if}
					<div class="min-w-0 flex-1 text-center leading-tight">
						<p class="truncate text-[11px] font-bold text-gray-800">{form.pemprov}</p>
						<p class="truncate text-sm font-bold text-gray-900">{form.dinas}</p>
						<p class="truncate text-[10px] text-gray-600">{form.alamat}</p>
						<p class="truncate text-[10px] text-gray-600">
							Telepon: {form.telepon}{form.website ? `; Laman: ${form.website}` : ''}{form.email
								? `; Pos-el: ${form.email}`
								: ''}
						</p>
					</div>
				</div>
			</div>
		</div>
	</div>

	{#if isAdmin}
		<div class="mt-6 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
				<div>
					<h2 class="text-sm font-semibold tracking-wider text-gray-500 uppercase">
						Riwayat Versi Kop
					</h2>
					<p class="mt-1 text-xs text-gray-500">
						Arsip kop yang sudah dipakai dokumen terbit. Baris snapshot bersifat permanen.
					</p>
				</div>
				{#if legacyUnpinnedCount > 0}
					<button
						type="button"
						onclick={handleBackfillKop}
						disabled={backfilling}
						class="rounded-lg bg-amber-50 px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-50"
					>
						{backfilling ? 'Membekukan...' : `Bekukan Arsip Lama (${legacyUnpinnedCount})`}
					</button>
				{/if}
			</div>
			{#if loadingSnapshots}
				<p class="py-4 text-sm text-gray-400">Memuat riwayat kop...</p>
			{:else if kopSnapshots.length === 0}
				<p class="py-4 text-sm text-gray-400">
					Belum ada snapshot kop. Snapshot dibuat otomatis saat dokumen diterbitkan atau saat
					pengaturan kop diubah.
				</p>
			{:else}
				<div class="overflow-x-auto">
					<table class="w-full min-w-[640px] border-collapse text-left text-sm">
						<thead>
							<tr class="border-b border-gray-100 bg-gray-50 text-xs text-gray-500 uppercase">
								<th class="px-3 py-2">Tanggal</th>
								<th class="px-3 py-2">Instansi</th>
								<th class="px-3 py-2">Logo</th>
								<th class="px-3 py-2">Sumber</th>
								<th class="px-3 py-2 text-right">Dokumen</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-gray-100">
							{#each kopSnapshots as item (item.id)}
								<tr class="align-top">
									<td class="px-3 py-2 text-xs text-gray-600">{formatDateTime(item.captured_at)}</td
									>
									<td class="px-3 py-2">
										<p class="font-medium text-gray-800">{item.nama_instansi || '-'}</p>
									</td>
									<td class="px-3 py-2 text-xs">
										{item.has_logo ? 'Ada' : 'Tanpa logo'}
									</td>
									<td class="px-3 py-2 text-xs text-gray-600">{item.source_reason}</td>
									<td class="px-3 py-2 text-right text-xs font-medium text-gray-700">
										{item.document_count}
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</div>
	{/if}
</div>

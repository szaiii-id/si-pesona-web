<script lang="ts">
	import { page } from '$app/stores';
	import { user } from '$lib/stores/authStore';
	import { confirmDialog } from '$lib/stores/confirm.svelte';
	import Modal from '$lib/components/ui/Modal.svelte';
	import KlasifikasiPicker from '$lib/components/kode-klasifikasi/KlasifikasiPicker.svelte';
	import { nomorSuratService } from '$lib/services/nomorSuratService';
	import { formatNomorUrut } from '$lib/utils/nomorSurat';
	import type {
		AuditInternal,
		JenisBukuPenomoran,
		JenisSurat,
		NextNomorSurat,
		NomorSurat,
		NomorSuratPayload
	} from '$lib/types/nomorSurat';

	interface BookConfig {
		title: string;
		subtitle: string;
		nombreHeader: string;
		showKodeKlasifikasi: boolean;
		bidangHeader: string;
		readOnly?: boolean;
	}
	const BOOKS: Record<JenisBukuPenomoran, BookConfig> = {
		spt: {
			title: 'SPT',
			subtitle: 'Daftar nomor Surat Perintah Tugas dari modul SPT (hanya baca).',
			nombreHeader: 'NO SPT',
			showKodeKlasifikasi: true,
			bidangHeader: 'BIDANG',
			readOnly: true
		},
		sppd: {
			title: 'SPPD',
			subtitle: 'Daftar nomor Surat Perintah Perjalanan Dinas dari modul SPPD (hanya baca).',
			nombreHeader: 'NO SPPD',
			showKodeKlasifikasi: true,
			bidangHeader: 'BIDANG',
			readOnly: true
		},
		nota_dinas: {
			title: 'Nota Dinas',
			subtitle: 'Penomoran dan buku Nota Dinas instansi.',
			nombreHeader: 'NO NOTA DINAS',
			showKodeKlasifikasi: false,
			bidangHeader: 'BIDANG (DIVISI)'
		},
		surat_keluar: {
			title: 'Surat Keluar',
			subtitle: 'Penomoran dan buku Surat Keluar instansi.',
			nombreHeader: 'NO SURAT KELUAR',
			showKodeKlasifikasi: true,
			bidangHeader: 'DIVISI (BIDANG)'
		},
		sk: {
			title: 'SK',
			subtitle: 'Penomoran dan buku Surat Keputusan instansi.',
			nombreHeader: 'NO SK',
			showKodeKlasifikasi: false,
			bidangHeader: 'BIDANG'
		},
		order: {
			title: 'Order',
			subtitle: 'Penomoran dan buku Order instansi.',
			nombreHeader: 'NO ORDER',
			showKodeKlasifikasi: false,
			bidangHeader: 'BIDANG'
		}
	};

	const PAGE_SIZE = 10;
	const FILE_ACCEPT = '.pdf,.docx,.xlsx,.pptx,.jpg,.jpeg,.png';
	const isOperator = $derived($user?.role === 'admin' || $user?.role === 'operator');
	const isPimpinan = $derived($user?.role === 'pimpinan');
	const isPegawai = $derived($user?.role === 'pegawai');

	const jenisParam = $derived(($page.params.jenis ?? '').toLowerCase());
	const isKnownBook = $derived(jenisParam in BOOKS);
	const config = $derived(isKnownBook ? BOOKS[jenisParam as JenisBukuPenomoran] : null);
	const canExport = $derived(config !== null && (isOperator || isPimpinan));
	const canMutate = $derived((isOperator || isPegawai) && config !== null && !config.readOnly);

	const BOOK_TABS: { label: string; jenis: JenisBukuPenomoran }[] = [
		{ label: 'SPT', jenis: 'spt' },
		{ label: 'SPPD', jenis: 'sppd' },
		{ label: 'Surat Keluar', jenis: 'surat_keluar' },
		{ label: 'Nota Dinas', jenis: 'nota_dinas' },
		{ label: 'SK', jenis: 'sk' },
		{ label: 'Order', jenis: 'order' }
	];

	let jenisList = $state.raw<JenisSurat[]>([]);
	let jenisInfo = $derived(jenisList.find((j) => j.kode === jenisParam) ?? null);
	let isManual = $derived(jenisInfo?.mode_penomoran === 'manual');
	let nextInfo = $state<NextNomorSurat | null>(null);

	let items = $state.raw<NomorSurat[]>([]);
	let pagination = $state.raw<{
		page: number;
		limit: number;
		total: number;
		total_pages: number;
	} | null>(null);
	let loading = $state(false);
	let errorMessage = $state<string | null>(null);
	let successMessage = $state<string | null>(null);

	let filterTahun = $state(String(new Date().getFullYear()));
	let filterBulan = $state('');
	let filterStatus = $state('');
	let filterQ = $state('');
	let reloadKey = $state(0);

	let isModalOpen = $state(false);
	let modalMode = $state<'tambah' | 'edit'>('tambah');
	let editing = $state<NomorSurat | null>(null);
	let formError = $state('');
	let isSubmitting = $state(false);
	let submitIntent = $state<'save' | 'publish'>('save');
	const todayIso = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Makassar' });
	let form = $state({
		tanggal_surat: todayIso,
		nomor_urut: '',
		kode_klasifikasi: '',
		perihal: '',
		bidang_nama: '',
		pengaju_nama: '',
		keterangan: '',
		alasan_audit: ''
	});
	let tahunForm = $derived(form.tanggal_surat.slice(0, 4));
	let isBackdateForm = $derived(Boolean(form.tanggal_surat && form.tanggal_surat < todayIso));

	let cancelTarget = $state<NomorSurat | null>(null);
	let cancelReason = $state('');
	let cancelError = $state('');
	let cancelSubmitting = $state(false);
	let uploadingId = $state<number | null>(null);
	let fileInput = $state<HTMLInputElement | null>(null);
	let uploadTargetId = $state<number | null>(null);
	let deletingId = $state<number | null>(null);
	let exporting = $state(false);
	let includeBatal = $state(true);
	let auditItems = $state<AuditInternal[]>([]);
	let auditLoading = $state(false);
	let nextSeq = 0;

	function formatDate(value: string): string {
		if (!value) return '-';
		const d = new Date(value);
		return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
	}

	function statusBadge(status: string): string {
		if (status === 'terbit') return 'bg-emerald-100 text-emerald-700';
		if (status === 'batal') return 'bg-red-100 text-red-700';
		return 'bg-amber-100 text-amber-700';
	}

	function kodeKlasifikasiFor(item: NomorSurat): string {
		return item.kode_klasifikasi || '-';
	}

	function firstNomor(item: NomorSurat): string {
		return (
			item.nomor_lengkap ||
			item.nomor_urut_formatted ||
			(item.nomor_urut ? formatNomorUrut(item.nomor_urut) : '-')
		);
	}

	function isStandalone(item: NomorSurat): boolean {
		return !item.source_type || item.source_type === 'standalone';
	}

	function sourceLabel(item: NomorSurat): string {
		if (item.source_type === 'surat_tugas') return 'SPT';
		if (item.source_type === 'sppd') return 'SPPD';
		if (item.source_type === 'pengajuan_cuti') return 'Cuti';
		return 'Mandiri';
	}

	function sourceHref(item: NomorSurat): string | null {
		if (!item.source_id) return null;
		if (item.source_type === 'surat_tugas') return `/surat-tugas/${item.source_id}`;
		if (item.source_type === 'sppd') return `/sppd/${item.source_id}`;
		if (item.source_type === 'pengajuan_cuti') return `/cuti/${item.source_id}`;
		return null;
	}

	$effect(() => {
		const jenis = jenisParam;
		if (!isKnownBook) {
			items = [];
			pagination = null;
			errorMessage = 'Jenis buku Penomoran Surat tidak dikenal.';
			return;
		}
		void reloadKey;
		const tahun = filterTahun.trim();
		const bulan = filterBulan.trim();
		const status = filterStatus.trim();
		const q = filterQ.trim();
		let active = true;
		loading = true;
		errorMessage = null;
		Promise.all([
			nomorSuratService.listJenis(),
			nomorSuratService.list(jenis, {
				tahun: tahun || undefined,
				bulan: bulan || undefined,
				status: status || undefined,
				q: q || undefined,
				page: 1,
				limit: PAGE_SIZE
			})
		])
			.then(([jenisData, res]) => {
				if (!active) return;
				jenisList = jenisData;
				items = res.data;
				pagination = res.pagination;
			})
			.catch((err: unknown) => {
				if (!active) return;
				items = [];
				pagination = null;
				errorMessage = err instanceof Error ? err.message : 'Gagal memuat data Penomoran Surat.';
			})
			.finally(() => {
				if (active) loading = false;
			});
		return () => {
			active = false;
		};
	});

	async function loadPage(pageNumber: number) {
		if (!isKnownBook) return;
		loading = true;
		errorMessage = null;
		try {
			const res = await nomorSuratService.list(jenisParam, {
				tahun: filterTahun.trim() || undefined,
				bulan: filterBulan.trim() || undefined,
				status: filterStatus.trim() || undefined,
				q: filterQ.trim() || undefined,
				page: pageNumber,
				limit: PAGE_SIZE
			});
			items = res.data;
			pagination = res.pagination;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal memuat data.';
		} finally {
			loading = false;
		}
	}

	async function loadNextNumber() {
		if (!isKnownBook || !isModalOpen || isManual) {
			nextInfo = null;
			return;
		}
		const seq = ++nextSeq;
		try {
			const res = await nomorSuratService.nextNumber(jenisParam, form.tanggal_surat || undefined);
			if (seq === nextSeq) nextInfo = res;
		} catch {
			if (seq === nextSeq) nextInfo = null;
		}
	}

	$effect(() => {
		if (!isModalOpen) return;
		void form.tanggal_surat;
		void isManual;
		void loadNextNumber();
	});

	function resetForm() {
		const today = new Date();
		const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
		form = {
			tanggal_surat: iso,
			nomor_urut: '',
			kode_klasifikasi: jenisInfo?.kode_klasifikasi_default ?? '',
			perihal: '',
			bidang_nama: '',
			pengaju_nama: '',
			keterangan: '',
			alasan_audit: ''
		};
		nextInfo = null;
		formError = '';
	}

	function openCreate() {
		modalMode = 'tambah';
		editing = null;
		resetForm();
		isModalOpen = true;
	}

	async function loadAudit(item: NomorSurat) {
		auditLoading = true;
		auditItems = [];
		try {
			auditItems = await nomorSuratService.getAudit(jenisParam, item.id);
		} catch {
			auditItems = [];
		} finally {
			auditLoading = false;
		}
	}

	function openEdit(item: NomorSurat) {
		modalMode = 'edit';
		editing = item;
		formError = '';
		void loadAudit(item);
		form = {
			tanggal_surat: item.tanggal_surat,
			nomor_urut: item.nomor_urut ? String(item.nomor_urut) : '',
			kode_klasifikasi: item.kode_klasifikasi,
			perihal: item.perihal,
			bidang_nama: item.bidang_nama,
			pengaju_nama: item.pengaju_nama,
			keterangan: item.keterangan,
			alasan_audit: item.alasan_audit ?? ''
		};
		isModalOpen = true;
	}

	function closeModal() {
		if (isSubmitting) return;
		isModalOpen = false;
		editing = null;
		formError = '';
	}

	function validateForm(): string {
		if (!form.tanggal_surat) return 'Tanggal surat wajib diisi.';
		if (!form.perihal.trim()) return 'Perihal wajib diisi.';
		if (isBackdateForm && !form.alasan_audit.trim())
			return 'Backdate wajib mengisi catatan internal.';
		if (isManual && form.nomor_urut.trim()) {
			const raw = form.nomor_urut.trim();
			if (!/^\d+$/.test(raw) || Number(raw) < 1) return 'Nomor urut minimal 1.';
		}
		if (!form.kode_klasifikasi.trim()) return 'Kode klasifikasi arsip wajib dipilih.';
		return '';
	}

	async function handleSubmit(event: Event) {
		event.preventDefault();
		if (isSubmitting) return;
		const intent = submitIntent;
		formError = validateForm();
		if (formError) return;
		let manualNomor = '';
		if (intent === 'publish' && isManual) {
			manualNomor =
				window.prompt('Masukkan nomor urut manual (contoh: 1 atau 0001):', '')?.trim() ?? '';
			if (!manualNomor) {
				formError = 'Nomor urut wajib diisi untuk mode manual.';
				return;
			}
		}
		const payload: NomorSuratPayload = {
			kode_klasifikasi: form.kode_klasifikasi.trim(),
			tanggal_surat: form.tanggal_surat,
			perihal: form.perihal.trim(),
			bidang_nama: form.bidang_nama.trim(),
			pengaju_nama: form.pengaju_nama.trim(),
			keterangan: form.keterangan.trim(),
			alasan_audit: form.alasan_audit.trim()
		};
		isSubmitting = true;
		try {
			let saved: NomorSurat;
			if (modalMode === 'tambah') {
				saved = await nomorSuratService.create(jenisParam, payload);
			} else if (editing) {
				saved = await nomorSuratService.update(jenisParam, editing.id, payload);
			} else {
				return;
			}
			if (intent === 'publish' && isOperator) {
				try {
					await nomorSuratService.publish(jenisParam, saved.id, {
						nomor_urut: manualNomor,
						alasan_audit: form.alasan_audit.trim()
					});
					successMessage = 'Nomor surat berhasil disimpan dan diterbitkan.';
				} catch (publishErr: unknown) {
					errorMessage = `Draft tersimpan, tetapi gagal diterbitkan: ${
						publishErr instanceof Error ? publishErr.message : 'kesalahan tidak diketahui'
					}`;
				}
			} else {
				successMessage =
					modalMode === 'tambah'
						? 'Nomor surat berhasil dibuat.'
						: 'Nomor surat berhasil diperbarui.';
			}
			isModalOpen = false;
			editing = null;
			reloadKey += 1;
		} catch (err: unknown) {
			formError = err instanceof Error ? err.message : 'Gagal menyimpan nomor surat.';
		} finally {
			submitIntent = 'save';
			isSubmitting = false;
		}
	}

	async function handlePublish(item: NomorSurat) {
		errorMessage = null;
		try {
			let nomorUrut = '';
			if (isManual) {
				nomorUrut =
					window.prompt('Masukkan nomor urut manual (contoh: 1 atau 0001):', '')?.trim() ?? '';
				if (!nomorUrut) return;
			}
			const alasan =
				item.alasan_audit ||
				window.prompt('Catatan internal (wajib untuk backdate/susulan):', '')?.trim() ||
				'';
			await nomorSuratService.publish(jenisParam, item.id, {
				nomor_urut: nomorUrut,
				alasan_audit: alasan
			});
			successMessage = 'Nomor surat berhasil diterbitkan.';
			reloadKey += 1;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal menerbitkan nomor surat.';
		}
	}

	async function handleSubmitDraft(item: NomorSurat) {
		errorMessage = null;
		try {
			const alasan =
				window
					.prompt('Catatan internal (wajib untuk backdate):', item.alasan_audit ?? '')
					?.trim() ?? '';
			await nomorSuratService.submit(jenisParam, item.id, alasan);
			successMessage = 'Draft berhasil diajukan ke TU.';
			reloadKey += 1;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengajukan draft.';
		}
	}

	async function handleReturnDraft(item: NomorSurat) {
		errorMessage = null;
		try {
			const catatan = window.prompt('Catatan revisi wajib:', '')?.trim() ?? '';
			if (!catatan) return;
			await nomorSuratService.returnToDraft(jenisParam, item.id, catatan);
			successMessage = 'Draft dikembalikan ke pengusul.';
			reloadKey += 1;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengembalikan draft.';
		}
	}

	function openCancel(item: NomorSurat) {
		cancelTarget = item;
		cancelReason = '';
		cancelError = '';
	}

	async function submitCancel(event: Event) {
		event.preventDefault();
		if (!cancelTarget || cancelSubmitting) return;
		if (!cancelReason.trim()) {
			cancelError = 'Alasan batal wajib diisi.';
			return;
		}
		cancelSubmitting = true;
		cancelError = '';
		try {
			await nomorSuratService.cancel(jenisParam, cancelTarget.id, cancelReason.trim());
			successMessage = 'Nomor surat berhasil dibatalkan.';
			cancelTarget = null;
			reloadKey += 1;
		} catch (err: unknown) {
			cancelError = err instanceof Error ? err.message : 'Gagal membatalkan nomor surat.';
		} finally {
			cancelSubmitting = false;
		}
	}

	async function handleDelete(item: NomorSurat) {
		if (deletingId !== null) return;
		const ok = await confirmDialog.show(
			'Hapus Draft Nomor Surat',
			`Hapus draft nomor surat "${item.perihal || item.nomor_lengkap || item.id}"?`
		);
		if (!ok) return;
		deletingId = item.id;
		errorMessage = null;
		try {
			await nomorSuratService.delete(jenisParam, item.id);
			successMessage = 'Draft nomor surat berhasil dihapus.';
			reloadKey += 1;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal menghapus draft.';
		} finally {
			deletingId = null;
		}
	}

	function triggerUpload(item: NomorSurat) {
		uploadTargetId = item.id;
		fileInput?.click();
	}

	async function handleFileChange(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0] ?? null;
		input.value = '';
		if (!file || uploadTargetId === null) return;
		const id = uploadTargetId;
		uploadTargetId = null;
		uploadingId = id;
		errorMessage = null;
		try {
			await nomorSuratService.uploadLampiran(jenisParam, id, file);
			successMessage = 'Lampiran berhasil diunggah.';
			reloadKey += 1;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengunggah lampiran.';
		} finally {
			uploadingId = null;
		}
	}

	async function handleDownload(item: NomorSurat) {
		errorMessage = null;
		try {
			const { blob, filename } = await nomorSuratService.downloadLampiran(jenisParam, item.id);
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = filename || item.lampiran_nama_asli || `lampiran_${item.id}`;
			document.body.appendChild(a);
			a.click();
			a.remove();
			URL.revokeObjectURL(url);
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal mengunduh lampiran.';
		}
	}

	async function handleDeleteLampiran(item: NomorSurat) {
		const ok = await confirmDialog.show(
			'Hapus Lampiran',
			`Hapus lampiran "${item.lampiran_nama_asli ?? ''}"?`
		);
		if (!ok) return;
		errorMessage = null;
		try {
			await nomorSuratService.deleteLampiran(jenisParam, item.id);
			successMessage = 'Lampiran berhasil dihapus.';
			reloadKey += 1;
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal menghapus lampiran.';
		}
	}

	async function handleExport() {
		if (exporting) return;
		const tahun = Number(filterTahun) || new Date().getFullYear();
		exporting = true;
		errorMessage = null;
		try {
			await nomorSuratService.exportExcel(jenisParam, tahun, includeBatal);
			successMessage = 'Export Excel berhasil diunduh.';
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Gagal export Excel.';
		} finally {
			exporting = false;
		}
	}

	function applyFilter(event: Event) {
		event.preventDefault();
		reloadKey += 1;
	}
</script>

<svelte:head>
	<title>{config?.title ?? 'Penomoran Surat'} — SI-PESONA</title>
</svelte:head>

<div class="mx-auto max-w-7xl p-4 md:p-6">
	<div class="mb-6 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
		<div>
			<h1 class="text-2xl font-bold text-gray-800">
				Penomoran Surat — {config?.title ?? jenisParam}
			</h1>
			<p class="mt-1 text-sm text-gray-500">{config?.subtitle ?? 'Pilih buku Penomoran Surat.'}</p>
		</div>
		{#if canExport && config}
			<div class="flex flex-wrap gap-2">
				<label class="flex items-center gap-2 text-xs text-gray-600">
					<input type="checkbox" bind:checked={includeBatal} />
					Sertakan batal
				</label>
				<button
					type="button"
					onclick={handleExport}
					disabled={exporting}
					class="rounded-lg bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
				>
					{exporting ? 'Mengekspor...' : 'Export Excel'}
				</button>
				{#if canMutate}
					<button
						type="button"
						onclick={openCreate}
						class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
					>
						+ Tambah
					</button>
				{/if}
			</div>
		{/if}
	</div>

	<nav class="mb-4 flex flex-wrap gap-2" aria-label="Buku Penomoran Surat">
		{#each BOOK_TABS as tab (tab.jenis)}
			<a
				href={`/penomoran-surat/${tab.jenis}`}
				class="rounded-lg px-3 py-1.5 text-sm font-medium transition-colors {jenisParam ===
				tab.jenis
					? 'bg-blue-600 text-white'
					: 'bg-white text-gray-600 hover:bg-gray-100'}"
			>
				{tab.label}
			</a>
		{/each}
	</nav>

	{#if errorMessage}
		<div
			class="mb-4 rounded-lg border-l-4 border-red-500 bg-red-50 p-4 text-sm text-red-700"
			role="alert"
		>
			{errorMessage}
		</div>
	{/if}
	{#if successMessage}
		<div
			class="mb-4 rounded-lg border-l-4 border-emerald-500 bg-emerald-50 p-4 text-sm text-emerald-700"
		>
			{successMessage}
		</div>
	{/if}

	{#if isKnownBook && config}
		<form
			onsubmit={applyFilter}
			class="mb-4 grid grid-cols-1 gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm md:grid-cols-6"
		>
			<div>
				<label for="filter_tahun" class="mb-1 block text-xs font-medium text-gray-500">Tahun</label>
				<input
					id="filter_tahun"
					type="number"
					min="1900"
					max="2200"
					bind:value={filterTahun}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="filter_bulan" class="mb-1 block text-xs font-medium text-gray-500">Bulan</label>
				<select
					id="filter_bulan"
					bind:value={filterBulan}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				>
					<option value="">Semua</option>
					{#each ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'] as nama, i}
						<option value={String(i + 1)}>{nama}</option>
					{/each}
				</select>
			</div>
			<div>
				<label for="filter_status" class="mb-1 block text-xs font-medium text-gray-500"
					>Status</label
				>
				<select
					id="filter_status"
					bind:value={filterStatus}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				>
					<option value="">Semua</option>
					<option value="draft">Draft</option>
					<option value="terbit">Terbit</option>
					<option value="batal">Batal</option>
				</select>
			</div>
			<div class="md:col-span-2">
				<label for="filter_q" class="mb-1 block text-xs font-medium text-gray-500">Pencarian</label>
				<input
					id="filter_q"
					type="search"
					bind:value={filterQ}
					placeholder="Nomor, perihal, bidang, pengaju, keterangan..."
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div class="flex items-end">
				<button
					type="submit"
					class="w-full rounded-lg bg-gray-800 px-4 py-2 text-sm font-medium text-white hover:bg-gray-900"
				>
					Terapkan Filter
				</button>
			</div>
		</form>

		<div class="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
			<div class="overflow-x-auto">
				<table class="w-full text-sm">
					<thead class="bg-gray-50">
						<tr>
							<th class="px-4 py-3 text-left font-medium whitespace-nowrap text-gray-500"
								>{config.nombreHeader}</th
							>
							{#if config.showKodeKlasifikasi}
								<th class="px-4 py-3 text-left font-medium text-gray-500">KODE KLASIFIKASI</th>
							{/if}
							<th class="px-4 py-3 text-left font-medium text-gray-500">PERIHAL</th>
							<th class="px-4 py-3 text-left font-medium text-gray-500">{config.bidangHeader}</th>
							<th class="px-4 py-3 text-left font-medium text-gray-500">KETERANGAN</th>
							<th class="px-4 py-3 text-left font-medium text-gray-500">SUMBER</th>
							<th class="px-4 py-3 text-left font-medium text-gray-500">STATUS</th>
							<th class="px-4 py-3 text-right font-medium text-gray-500">AKSI</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-gray-100">
						{#if loading}
							<tr
								><td colspan="9" class="px-4 py-10 text-center text-gray-500">Memuat data...</td
								></tr
							>
						{:else if items.length === 0}
							<tr
								><td colspan="9" class="px-4 py-10 text-center text-gray-400">Belum ada data.</td
								></tr
							>
						{:else}
							{#each items as item (item.id)}
								<tr
									class={item.status === 'batal' ? 'bg-gray-50 text-gray-500' : 'hover:bg-gray-50'}
								>
									<td class="px-4 py-3 font-medium whitespace-nowrap text-gray-800"
										>{firstNomor(item)}</td
									>
									{#if config.showKodeKlasifikasi}
										<td class="px-4 py-3 font-mono text-xs text-gray-700"
											>{kodeKlasifikasiFor(item)}</td
										>
									{/if}
									<td class="px-4 py-3 text-gray-800">
										<div class="font-medium">{item.perihal || '-'}</div>
										<div class="text-xs text-gray-400">{formatDate(item.tanggal_surat)}</div>
									</td>
									<td class="px-4 py-3 text-gray-700">{item.bidang_nama || '-'}</td>
									<td class="px-4 py-3 whitespace-pre-line text-gray-600">
										{#if item.status === 'batal'}<span class="mr-1 font-semibold text-red-600"
												>[BATAL]</span
											>{/if}{item.keterangan || '-'}
									</td>
									<td class="px-4 py-3 text-xs text-gray-600">
										{#if sourceHref(item)}
											<a
												href={sourceHref(item)}
												class="font-medium text-blue-600 hover:text-blue-700 hover:underline"
												>{sourceLabel(item)}</a
											>
										{:else}
											{sourceLabel(item)}
										{/if}
									</td>
									<td class="px-4 py-3">
										<span class="rounded-full px-2 py-1 text-xs {statusBadge(item.status)}"
											>{item.status}</span
										>
									</td>
									<td class="px-4 py-3">
										<div class="flex flex-wrap justify-end gap-1.5">
											{#if canMutate && isStandalone(item)}
												{#if item.status === 'draft'}
													<button
														type="button"
														onclick={() => openEdit(item)}
														class="rounded-md bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
														>Edit</button
													>
													{#if isOperator}
														<button
															type="button"
															onclick={() => handlePublish(item)}
															class="rounded-md bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
															>Terbitkan</button
														>
													{/if}
													{#if isPegawai && item.created_by === $user?.id}
														<button
															type="button"
															onclick={() => handleSubmitDraft(item)}
															class="rounded-md bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
															>Ajukan ke TU</button
														>
													{/if}
													{#if isOperator && item.submitted_at}
														<button
															type="button"
															onclick={() => handleReturnDraft(item)}
															class="rounded-md bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-100"
															>Kembalikan ke Draft</button
														>
													{/if}
													<button
														type="button"
														onclick={() => handleDelete(item)}
														disabled={deletingId === item.id}
														class="rounded-md bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
														>{deletingId === item.id ? 'Menghapus...' : 'Hapus Draft'}</button
													>
												{:else if item.status === 'terbit'}
													<button
														type="button"
														onclick={() => openEdit(item)}
														class="rounded-md bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
														>Edit</button
													>
													<button
														type="button"
														onclick={() => openCancel(item)}
														class="rounded-md bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
														>Batalkan</button
													>
												{/if}
												<button
													type="button"
													onclick={() => triggerUpload(item)}
													disabled={uploadingId === item.id}
													class="rounded-md bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-100 disabled:opacity-50"
													>{uploadingId === item.id
														? 'Mengunggah...'
														: item.lampiran_ada
															? 'Ganti Lampiran'
															: 'Unggah Lampiran'}</button
												>
												{#if item.lampiran_ada}
													<button
														type="button"
														onclick={() => handleDownload(item)}
														class="rounded-md bg-gray-100 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200"
														>Unduh Lampiran</button
													>
													<button
														type="button"
														onclick={() => handleDeleteLampiran(item)}
														class="rounded-md bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
														>Hapus Lampiran</button
													>
												{/if}
											{:else if item.lampiran_ada}
												<button
													type="button"
													onclick={() => handleDownload(item)}
													class="rounded-md bg-gray-100 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200"
													>Unduh Lampiran</button
												>
											{/if}
										</div>
									</td>
								</tr>
							{/each}
						{/if}
					</tbody>
				</table>
			</div>
		</div>
		<input
			bind:this={fileInput}
			type="file"
			accept={FILE_ACCEPT}
			onchange={handleFileChange}
			class="hidden"
		/>
		<p class="mt-2 text-xs text-gray-500">
			Lampiran: PDF, DOCX, XLSX, PPTX, JPG, atau PNG maksimal 10 MB.
		</p>

		{#if pagination && pagination.total_pages > 1}
			<div class="mt-4 flex items-center justify-between text-sm text-gray-600">
				<span
					>Halaman {pagination.page} dari {pagination.total_pages} ({pagination.total} data)</span
				>
				<div class="flex gap-2">
					<button
						type="button"
						disabled={pagination.page <= 1}
						onclick={() => loadPage(pagination!.page - 1)}
						class="rounded-lg border border-gray-200 px-3 py-1.5 disabled:opacity-40"
						>Sebelumnya</button
					>
					<button
						type="button"
						disabled={pagination.page >= pagination.total_pages}
						onclick={() => loadPage(pagination!.page + 1)}
						class="rounded-lg border border-gray-200 px-3 py-1.5 disabled:opacity-40"
						>Berikutnya</button
					>
				</div>
			</div>
		{/if}
	{/if}
</div>

<Modal
	isOpen={isModalOpen}
	title={modalMode === 'tambah' ? `Tambah ${config?.title ?? ''}` : `Edit ${config?.title ?? ''}`}
	onClose={closeModal}
	maxWidth="max-w-2xl"
>
	<form onsubmit={handleSubmit} class="space-y-4">
		{#if formError}<div
				class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
				role="alert"
			>
				{formError}
			</div>{/if}
		{#if editing}
			<div
				class="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600"
			>
				<p class="font-semibold text-slate-700">Audit internal (tidak tercetak)</p>
				<div class="flex flex-wrap gap-x-4 gap-y-1">
					{#if editing.submitted_at}<span>Diajukan: {editing.submitted_at}</span>{/if}
					{#if editing.status !== 'draft' && editing.published_at}<span
							>Dipublikasikan: {editing.published_at}</span
						>{/if}
					{#if editing.catatan_revisi}<span>Revisi: {editing.catatan_revisi}</span>{/if}
					{#if editing.alasan_audit}<span>Alasan: {editing.alasan_audit}</span>{/if}
				</div>
				{#if auditLoading}
					<p>Memuat riwayat audit...</p>
				{:else if auditItems.length > 0}
					<ul class="max-h-40 space-y-1 overflow-y-auto border-t border-slate-200 pt-2">
						{#each auditItems as log (log.id + log.sumber)}
							<li>
								<span class="font-mono">{log.server_time}</span> —
								<span class="font-medium">{log.aksi}</span>
								<span class="text-slate-400">({log.sumber})</span>
								{#if log.actor_nama || log.actor_id}
									oleh {log.actor_nama || `#${log.actor_id}`}{/if}
								{#if log.alasan}
									— {log.alasan}{/if}
							</li>
						{/each}
					</ul>
				{:else}
					<p>Belum ada riwayat audit.</p>
				{/if}
				<p class="text-[11px] text-slate-500">
					Catatan ini hanya internal, tidak tercetak pada Word/PDF/Excel.
				</p>
			</div>
		{/if}
		{#if modalMode === 'tambah' && !isManual && nextInfo}
			<div class="rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">
				Pratinjau nomor berikutnya: <span class="font-mono font-semibold"
					>{nextInfo.nomor_lengkap}</span
				>
			</div>
		{/if}
		<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
			<div>
				<label for="ns_tanggal_surat" class="mb-1 block text-sm font-medium text-gray-700"
					>Tanggal Surat <span class="text-red-500">*</span></label
				>
				<input
					id="ns_tanggal_surat"
					type="date"
					bind:value={form.tanggal_surat}
					disabled={editing?.status === 'terbit'}
					required
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="ns_tahun" class="mb-1 block text-sm font-medium text-gray-700">Tahun</label>
				<input
					id="ns_tahun"
					type="text"
					value={tahunForm}
					readonly
					class="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-600 focus:outline-none"
				/>
			</div>
			{#if isManual}
				<div
					class="rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs text-blue-800 sm:col-span-2"
				>
					Buku ini memakai mode manual. Nomor urut diminta saat tombol Terbitkan ditekan.
				</div>
			{/if}
			<div>
				<label for="ns_kode_klasifikasi" class="mb-1 block text-sm font-medium text-gray-700"
					>Kode Klasifikasi</label
				>
				<KlasifikasiPicker
					id="ns_kode_klasifikasi"
					bind:value={form.kode_klasifikasi}
					placeholder="Pilih kode klasifikasi..."
				/>
			</div>
			<div class="sm:col-span-2">
				<label for="ns_perihal" class="mb-1 block text-sm font-medium text-gray-700"
					>Perihal <span class="text-red-500">*</span></label
				>
				<textarea
					id="ns_perihal"
					bind:value={form.perihal}
					rows="3"
					required
					maxlength="5000"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				></textarea>
			</div>
			<div>
				<label for="ns_bidang_nama" class="mb-1 block text-sm font-medium text-gray-700"
					>Bidang</label
				>
				<input
					id="ns_bidang_nama"
					type="text"
					bind:value={form.bidang_nama}
					maxlength="255"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="ns_pengaju_nama" class="mb-1 block text-sm font-medium text-gray-700"
					>Pengaju / Penanggung Jawab</label
				>
				<input
					id="ns_pengaju_nama"
					type="text"
					bind:value={form.pengaju_nama}
					maxlength="200"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div class="sm:col-span-2">
				<label for="ns_keterangan" class="mb-1 block text-sm font-medium text-gray-700"
					>Keterangan</label
				>
				<textarea
					id="ns_keterangan"
					bind:value={form.keterangan}
					rows="3"
					maxlength="5000"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				></textarea>
			</div>
			{#if isBackdateForm}
				<div class="rounded-lg border border-amber-200 bg-amber-50 p-3 sm:col-span-2">
					<p class="mb-2 text-xs font-medium text-amber-800">
						Backdate — wajib catatan internal; penerbitan khusus Admin.
					</p>
					<textarea
						id="ns_alasan_audit"
						bind:value={form.alasan_audit}
						rows="2"
						maxlength="2000"
						placeholder="Catatan internal (tidak tercetak)"
						class="w-full rounded-lg border border-amber-200 px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
					></textarea>
				</div>
			{/if}
		</div>
		{#if editing?.status === 'terbit'}<p class="text-xs text-amber-700">
				Nomor urut dan tahun terkunci karena nomor sudah terbit.
			</p>{/if}
		<div class="flex justify-end gap-3 border-t border-gray-100 pt-4">
			<button
				type="button"
				onclick={closeModal}
				disabled={isSubmitting}
				class="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
				>Batal</button
			>
			<button
				type="submit"
				onclick={() => (submitIntent = 'save')}
				disabled={isSubmitting}
				class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
				>{isSubmitting ? 'Menyimpan...' : 'Simpan'}</button
			>
			{#if isOperator && (modalMode === 'tambah' || editing?.status === 'draft')}
				<button
					type="submit"
					onclick={() => (submitIntent = 'publish')}
					disabled={isSubmitting}
					class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
					>{isSubmitting ? 'Memproses...' : 'Simpan & Terbitkan'}</button
				>
			{/if}
		</div>
	</form>
</Modal>

<Modal
	isOpen={cancelTarget !== null}
	title="Batalkan Nomor Surat"
	onClose={() => (cancelTarget = null)}
	maxWidth="max-w-lg"
>
	<form onsubmit={submitCancel} class="space-y-4">
		{#if cancelError}<div
				class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
				role="alert"
			>
				{cancelError}
			</div>{/if}
		<p class="text-sm text-gray-600">
			Nomor yang dibatalkan tetap tersimpan dan tidak dipakai ulang.
		</p>
		<div>
			<label for="ns_alasan_batal" class="mb-1 block text-sm font-medium text-gray-700"
				>Alasan Batal <span class="text-red-500">*</span></label
			>
			<textarea
				id="ns_alasan_batal"
				bind:value={cancelReason}
				rows="3"
				required
				maxlength="2000"
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			></textarea>
		</div>
		<div class="flex justify-end gap-3">
			<button
				type="button"
				onclick={() => (cancelTarget = null)}
				disabled={cancelSubmitting}
				class="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
				>Batal</button
			>
			<button
				type="submit"
				disabled={cancelSubmitting}
				class="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
				>{cancelSubmitting ? 'Memproses...' : 'Batalkan Nomor'}</button
			>
		</div>
	</form>
</Modal>

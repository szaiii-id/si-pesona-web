<script lang="ts">
	import { goto } from '$app/navigation';
	import { instansiService } from '$lib/services/instansiService';
	import { pegawaiService } from '$lib/services/pegawaiService';
	import { suratTugasService } from '$lib/services/suratTugasService';
	import type { Pegawai } from '$lib/types/pegawai';
	import type { SuratTugas, SuratTugasPayload } from '$lib/types/suratTugas';
	import { susunDaftarUntuk } from '$lib/utils/suratTugas';
	import { DEFAULT_KODE_KLASIFIKASI_SPT } from '$lib/utils/kodeKlasifikasi';
	import KlasifikasiPicker from '$lib/components/kode-klasifikasi/KlasifikasiPicker.svelte';
	import { tanggalHariIni } from '$lib/utils/tanggal';
	import { user } from '$lib/stores/authStore';
	import { tick } from 'svelte';

	interface Props {
		mode: 'tambah' | 'edit';
		initial?: SuratTugas | null;
		onSaved?: (saved: SuratTugas) => void | Promise<void>;
	}

	let { mode, initial = null, onSaved }: Props = $props();

	const today = tanggalHariIni();
	const currentYear = String(new Date().getFullYear());
	const uid = $props.id();
	const isOperator = $derived($user?.role === 'admin' || $user?.role === 'operator');

	interface SelectedPeserta {
		pegawai_id: number;
		nama: string;
		nama_panggilan?: string;
		satuan_kerja_alias?: string;
		satuan_kerja_nama?: string;
		nip: string;
		jabatan?: string;
	}

	interface SelectedPengaju {
		pegawai_id: number | null;
		nama: string;
		nip: string;
	}

	const initialUntukItems = initial?.untuk_items?.length
		? [...initial.untuk_items]
		: initial?.untuk
			? [initial.untuk]
			: [''];

	let form = $state({
		tanggal_surat: initial?.tanggal_surat ?? today,
		tahun_surat: String(initial?.tahun_surat ?? currentYear),
		alasan_audit: initial?.alasan_audit ?? '',
		kode_klasifikasi_spt: initial?.kode_klasifikasi_spt ?? '',
		perihal: initial?.perihal ?? '',
		dasar: initial?.dasar?.length ? [...initial.dasar] : [''],
		untuk_items: initialUntukItems,
		tujuan_daerah: initial?.tujuan_daerah ?? '',
		tempat_tujuan: initial?.tempat_tujuan ?? '',
		tanggal_mulai: initial?.tanggal_mulai ?? today,
		tanggal_selesai: initial?.tanggal_selesai ?? today,
		tanpa_paraf_hierarki: initial?.tanpa_paraf_hierarki ?? false
	});

	let initialized = $state(false);
	let kodeKlasifikasiTouched = $state(Boolean(initial?.kode_klasifikasi_spt));
	let instansiPejabatAtasNip = $state('');

	let selectedPeserta = $state<SelectedPeserta[]>(
		(initial?.peserta ?? [])
			.filter((p) => p.pegawai_id !== null)
			.slice()
			.sort((a, b) => a.urutan - b.urutan)
			.map((p) => ({
				pegawai_id: p.pegawai_id as number,
				nama: p.nama,
				nama_panggilan: p.nama_panggilan,
				satuan_kerja_alias: p.satuan_kerja_alias,
				satuan_kerja_nama: p.satuan_kerja_nama,
				nip: p.nip,
				jabatan: p.jabatan
			}))
	);

	let selectedPengaju = $state<SelectedPengaju | null>(
		initial?.pengaju_pegawai_id
			? {
					pegawai_id: initial.pengaju_pegawai_id,
					nama: initial.pengaju_nama ?? '',
					nip: initial.pengaju_nip ?? ''
				}
			: initial?.pengaju_nama
				? { pegawai_id: null, nama: initial.pengaju_nama, nip: initial.pengaju_nip ?? '' }
				: null
	);
	const tahunSuratDerived = $derived(form.tanggal_surat.slice(0, 4));
	const postDate = $derived(Boolean(form.tanggal_surat && form.tanggal_surat > today));

	function digitsOnly(value: string | undefined | null): string {
		return (value ?? '').replace(/\D/g, '');
	}

	const isPesertaUtamaPimpinan = $derived.by(() => {
		const nipPesertaUtama = digitsOnly(selectedPeserta[0]?.nip);
		const nipPejabatAtas = digitsOnly(instansiPejabatAtasNip);
		return nipPesertaUtama !== '' && nipPejabatAtas !== '' && nipPesertaUtama === nipPejabatAtas;
	});
	const tanpaParafEfektif = $derived(form.tanpa_paraf_hierarki || isPesertaUtamaPimpinan);
	const backdate = $derived(Boolean(form.tanggal_surat && form.tanggal_surat < today));
	const susulan = $derived(
		Boolean(
			form.tanggal_surat && form.tanggal_surat === today && form.tanggal_surat > form.tanggal_mulai
		)
	);

	let searchQuery = $state('');
	let searchResults = $state.raw<Pegawai[]>([]);
	let searching = $state(false);
	let searchSeq = 0;

	let pengajuSearch = $state('');
	let pengajuResults = $state.raw<Pegawai[]>([]);
	let pengajuSearching = $state(false);
	let pengajuSeq = 0;

	let isSubmitting = $state(false);
	let formError = $state('');
	let submitIntent = $state<'save' | 'publish'>('save');
	let savedId = $state<number | null>(null);

	const tahunSuratParsed = $derived.by(() => parseTahunSurat(form.tahun_surat));

	const previewUntukItems = $derived(
		susunDaftarUntuk({
			untuk_items: form.untuk_items,
			tempat_tujuan: form.tempat_tujuan,
			tanggal_mulai: form.tanggal_mulai,
			tanggal_selesai: form.tanggal_selesai
		})
	);

	function parseTahunSurat(value: string): number | null {
		const raw = value.trim();
		if (!raw) return null;
		const n = Number(raw);
		return Number.isInteger(n) && n >= 1900 && n <= 2200 ? n : null;
	}

	function namaLengkapPegawai(p: Pegawai): string {
		return [p.gelar_depan, p.nama, p.gelar_belakang]
			.map((v) => v?.trim())
			.filter(Boolean)
			.join(' ');
	}

	function labelPesertaPegawai(p: {
		nama: string;
		nama_panggilan?: string;
		satuan_kerja_alias?: string;
		satuan_kerja_nama?: string;
		jabatan?: string;
	}): string {
		const nama = (p.nama_panggilan ?? '').trim() || (p.nama ?? '').trim();
		const jabatan = (p.jabatan ?? '').trim().toLowerCase();
		if (jabatan.startsWith('kepala dinas')) return `${nama} (KADIS)`;
		const bidang = (p.satuan_kerja_alias ?? '').trim() || (p.satuan_kerja_nama ?? '').trim();
		return bidang ? `${nama} (${bidang})` : nama;
	}

	async function loadInitial() {
		try {
			const data = await instansiService.get();
			instansiPejabatAtasNip = data.pejabat_atas_nip ?? '';
			if (mode === 'tambah' && !kodeKlasifikasiTouched) {
				form.kode_klasifikasi_spt =
					(data.kode_klasifikasi_spt ?? '').trim() || DEFAULT_KODE_KLASIFIKASI_SPT;
			}
		} catch {
			// Pengaturan instansi tetap dapat diisi manual di form.
		}
		initialized = true;
	}

	$effect(() => {
		if (!initialized) void loadInitial();
	});

	$effect(() => {
		const q = searchQuery.trim();
		const seq = ++searchSeq;
		const timer = setTimeout(async () => {
			searching = true;
			try {
				const res = await pegawaiService.getAll(q, 1, 20);
				if (seq === searchSeq) searchResults = res.data ?? [];
			} catch {
				if (seq === searchSeq) searchResults = [];
			} finally {
				if (seq === searchSeq) searching = false;
			}
		}, 300);
		return () => clearTimeout(timer);
	});

	$effect(() => {
		const q = pengajuSearch.trim();
		if (!q) {
			pengajuResults = [];
			pengajuSearching = false;
			return;
		}
		const seq = ++pengajuSeq;
		const timer = setTimeout(async () => {
			pengajuSearching = true;
			try {
				const res = await pegawaiService.getAll(q, 1, 20);
				if (seq === pengajuSeq) pengajuResults = res.data ?? [];
			} catch {
				if (seq === pengajuSeq) pengajuResults = [];
			} finally {
				if (seq === pengajuSeq) pengajuSearching = false;
			}
		}, 300);
		return () => clearTimeout(timer);
	});

	function handleKodeKlasifikasiChange() {
		kodeKlasifikasiTouched = true;
	}

	function addPeserta(p: Pegawai) {
		if (!p?.id || selectedPeserta.some((x) => x.pegawai_id === p.id)) return;
		selectedPeserta = [
			...selectedPeserta,
			{
				pegawai_id: p.id,
				nama: namaLengkapPegawai(p),
				nama_panggilan: p.nama_panggilan,
				satuan_kerja_alias: p.satuan_kerja_alias,
				satuan_kerja_nama: p.satuan_kerja_nama,
				nip: p.nip,
				jabatan: p.status_pegawai
			}
		];
	}

	function removePeserta(index: number) {
		selectedPeserta = selectedPeserta.filter((_, i) => i !== index);
	}

	function movePeserta(index: number, delta: number) {
		const target = index + delta;
		if (target < 0 || target >= selectedPeserta.length) return;
		const next = [...selectedPeserta];
		[next[index], next[target]] = [next[target], next[index]];
		selectedPeserta = next;
	}

	function addDasar() {
		form.dasar = [...form.dasar, ''];
	}

	function removeDasar(index: number) {
		if (form.dasar.length === 1) {
			form.dasar = [''];
			return;
		}
		form.dasar = form.dasar.filter((_, i) => i !== index);
	}

	function addUntuk() {
		form.untuk_items = [...form.untuk_items, ''];
	}

	function removeUntuk(index: number) {
		if (form.untuk_items.length === 1) {
			form.untuk_items = [''];
			return;
		}
		form.untuk_items = form.untuk_items.filter((_, i) => i !== index);
	}

	function daftarUntukBersih(): string[] {
		return form.untuk_items.map((item) => item.trim()).filter((item) => item !== '');
	}

	function pilihPengaju(p: Pegawai) {
		selectedPengaju = {
			pegawai_id: p.id,
			nama: namaLengkapPegawai(p),
			nip: p.nip
		};
		pengajuSearch = '';
		pengajuResults = [];
	}

	function hapusPengaju() {
		selectedPengaju = null;
	}

	function validateForm(): string {
		if (!form.tanggal_surat) return 'Tanggal surat wajib diisi.';
		if (!tahunSuratParsed) return 'Tahun surat wajib diisi (1900-2200).';
		if (!form.perihal.trim()) return 'Perihal wajib diisi.';
		const untukItems = daftarUntukBersih();
		if (untukItems.length === 0) return 'Uraian untuk wajib diisi.';
		if (untukItems.length > 50) return 'Maksimal 50 poin untuk.';
		if (!form.tujuan_daerah.trim()) return 'Tujuan daerah/kota wajib diisi.';
		if (!form.tempat_tujuan.trim()) return 'Tempat/alamat tujuan wajib diisi.';
		if (!form.tanggal_mulai) return 'Tanggal mulai wajib diisi.';
		if (!form.tanggal_selesai) return 'Tanggal selesai wajib diisi.';
		if (form.tanggal_selesai < form.tanggal_mulai) {
			return 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.';
		}
		if (selectedPeserta.length === 0) return 'Minimal satu peserta wajib dipilih.';
		if ((backdate || susulan) && !form.alasan_audit.trim())
			return 'Catatan internal wajib diisi untuk backdate atau penugasan susulan.';
		return '';
	}

	async function handleSubmit(event: Event) {
		event.preventDefault();
		if (isSubmitting) return;
		const intent = submitIntent;
		formError = validateForm();
		if (formError) return;
		const untukItems = daftarUntukBersih();
		isSubmitting = true;
		try {
			const payload: SuratTugasPayload = {
				tanggal_surat: form.tanggal_surat,
				tahun_surat: Number(tahunSuratDerived) || (tahunSuratParsed as number),
				alasan_audit: form.alasan_audit.trim(),
				kode_klasifikasi_spt: form.kode_klasifikasi_spt.trim(),
				perihal: form.perihal.trim(),
				dasar: form.dasar.map((v) => v.trim()).filter((v) => v !== ''),
				untuk: untukItems.join('; '),
				untuk_items: untukItems,
				tujuan_daerah: form.tujuan_daerah.trim(),
				tempat_tujuan: form.tempat_tujuan.trim(),
				tanggal_mulai: form.tanggal_mulai,
				tanggal_selesai: form.tanggal_selesai,
				pengaju_pegawai_id: selectedPengaju?.pegawai_id ?? null,
				pengaju_nama: selectedPengaju?.nama ?? '',
				peserta: selectedPeserta.map((p) => ({ pegawai_id: p.pegawai_id })),
				tanpa_paraf_hierarki: tanpaParafEfektif
			};
			let saved =
				mode === 'tambah' && savedId === null
					? await suratTugasService.create(payload)
					: await suratTugasService.update(savedId ?? initial!.id, payload);
			savedId = saved.id;
			if (intent === 'publish') {
				try {
					saved = await suratTugasService.publish(saved.id, {
						alasan_audit: form.alasan_audit.trim()
					});
				} catch (publishErr: unknown) {
					formError = `Draft tersimpan, tetapi gagal diterbitkan: ${
						publishErr instanceof Error ? publishErr.message : 'kesalahan tidak diketahui'
					}`;
					return;
				}
			}
			if (onSaved) {
				await onSaved(saved);
			} else {
				await tick();
				await goto(`/surat-tugas/${saved.id}`);
			}
		} catch (err: unknown) {
			formError = err instanceof Error ? err.message : 'Gagal menyimpan Surat Perintah Tugas.';
		} finally {
			submitIntent = 'save';
			isSubmitting = false;
		}
	}
</script>

<form onsubmit={handleSubmit} class="space-y-5" data-testid="spt-form">
	{#if formError}
		<div class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
			{formError}
		</div>
	{/if}
	{#if postDate}
		<div class="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
			Surat bertanggal setelah hari ini hanya dapat disimpan sebagai Draft sampai tanggal tiba.
		</div>
	{:else if backdate}
		<div class="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
			Backdate — wajib catatan internal; penerbitan khusus Admin.
		</div>
	{:else if susulan}
		<div class="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
			Penugasan susulan — wajib catatan internal.
		</div>
	{/if}

	<section class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
		<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-500 uppercase">
			Identitas Surat
		</h2>
		<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
			<div>
				<label for="spt_tanggal_surat" class="mb-1 block text-sm font-medium text-gray-700"
					>Tanggal Surat <span class="text-red-500">*</span></label
				>
				<input
					id="spt_tanggal_surat"
					type="date"
					bind:value={form.tanggal_surat}
					required
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="spt_tahun_surat" class="mb-1 block text-sm font-medium text-gray-700"
					>Tahun Surat</label
				>
				<input
					id="spt_tahun_surat"
					type="text"
					value={tahunSuratDerived}
					readonly
					class="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-600 focus:outline-none"
				/>
				<p class="mt-1 text-xs text-gray-500">Mengikuti tanggal surat.</p>
			</div>
			<div class="md:col-span-2">
				<label for="spt_perihal" class="mb-1 block text-sm font-medium text-gray-700"
					>Perihal / Nama Kegiatan <span class="text-red-500">*</span></label
				>
				<input
					id="spt_perihal"
					type="text"
					bind:value={form.perihal}
					maxlength="255"
					placeholder="cth: Koordinasi Sertifikasi Halal"
					required
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div class="md:col-span-2">
				<label for="spt_kode_klasifikasi_spt" class="mb-1 block text-sm font-medium text-gray-700"
					>Kode Klasifikasi SPT</label
				>
				<div class="md:max-w-xl">
					<KlasifikasiPicker
						id="spt_kode_klasifikasi_spt"
						bind:value={form.kode_klasifikasi_spt}
						onchange={handleKodeKlasifikasiChange}
						placeholder="Pilih kode klasifikasi SPT..."
					/>
				</div>
				<p class="mt-1 text-xs text-gray-500">
					Default SPT 800.1.11.1 (Surat Perintah Dinas/Surat Tugas). Nomor urut dan nomor surat
					lengkap dibuat otomatis saat disimpan.
				</p>
			</div>
		</div>
	</section>

	<section class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
		<div class="mb-4 flex items-center justify-between gap-2">
			<h2 class="text-sm font-semibold tracking-wider text-gray-500 uppercase">Dasar Hukum</h2>
			<button
				type="button"
				onclick={addDasar}
				class="rounded-md bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
			>
				+ Tambah Dasar
			</button>
		</div>
		<div class="space-y-2">
			{#each form.dasar as item, index (index)}
				<div class="flex items-start gap-2">
					<textarea
						id={`spt_dasar_${index}`}
						bind:value={form.dasar[index]}
						rows="2"
						maxlength="2000"
						aria-label={`Dasar ${index + 1}`}
						placeholder="Tuliskan dasar hukum/kegiatan (boleh multi-baris)"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
					></textarea>
					<button
						type="button"
						onclick={() => removeDasar(index)}
						class="mt-1 rounded-md bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
					>
						Hapus
					</button>
				</div>
			{/each}
		</div>
	</section>

	<section class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
		<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-500 uppercase">
			Peserta &amp; Uraian Tugas
		</h2>
		<div class="space-y-4">
			<div>
				<label for="spt_peserta_search" class="mb-1 block text-sm font-medium text-gray-700"
					>Cari Pegawai untuk Ditugaskan <span class="text-red-500">*</span></label
				>
				<input
					id="spt_peserta_search"
					type="search"
					bind:value={searchQuery}
					placeholder="Cari nama atau NIP..."
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
				{#if searching}
					<p class="mt-1 text-xs text-gray-400">Mencari pegawai...</p>
				{:else if searchResults.length > 0}
					<ul
						class="mt-2 max-h-44 space-y-1 overflow-y-auto rounded-lg border border-gray-100 bg-gray-50 p-2"
					>
						{#each searchResults.filter((p) => !selectedPeserta.some((s) => s.pegawai_id === p.id)) as p (p.id)}
							<li>
								<button
									type="button"
									onclick={() => addPeserta(p)}
									class="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-white"
								>
									<span class="min-w-0">
										<span class="block truncate font-medium text-gray-800"
											>{labelPesertaPegawai(p)}</span
										>
										<span class="block truncate font-mono text-xs text-gray-500">{p.nip}</span>
									</span>
									<span class="text-xs font-medium text-blue-600">Tambah</span>
								</button>
							</li>
						{/each}
					</ul>
				{/if}
			</div>

			<div>
				<p class="mb-2 text-sm font-medium text-gray-700">
					Daftar Peserta ({selectedPeserta.length})
				</p>
				{#if selectedPeserta.length === 0}
					<p class="rounded-lg border border-dashed border-gray-200 p-3 text-xs text-gray-400">
						Belum ada peserta dipilih.
					</p>
				{:else}
					<ol class="space-y-2">
						{#each selectedPeserta as p, index (p.pegawai_id)}
							<li
								class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-100 bg-gray-50 p-3"
							>
								<div class="min-w-0">
									<p class="text-sm font-medium text-gray-800">
										{index + 1}. {labelPesertaPegawai(p)}
									</p>
									<p class="text-xs text-gray-500">{p.nip}</p>
								</div>
								<div class="flex items-center gap-1">
									<button
										type="button"
										onclick={() => movePeserta(index, -1)}
										disabled={index === 0}
										aria-label={`Naikkan ${labelPesertaPegawai(p)}`}
										class="rounded-md border border-gray-200 bg-white px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 disabled:opacity-40"
									>
										↑
									</button>
									<button
										type="button"
										onclick={() => movePeserta(index, 1)}
										disabled={index === selectedPeserta.length - 1}
										aria-label={`Turunkan ${labelPesertaPegawai(p)}`}
										class="rounded-md border border-gray-200 bg-white px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 disabled:opacity-40"
									>
										↓
									</button>
									<button
										type="button"
										onclick={() => removePeserta(index)}
										class="rounded-md bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
									>
										Hapus
									</button>
								</div>
							</li>
						{/each}
					</ol>
				{/if}
			</div>

			<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
				<div>
					<label for="spt_tujuan_daerah" class="mb-1 block text-sm font-medium text-gray-700"
						>Tujuan Daerah / Kota <span class="text-red-500">*</span></label
					>
					<input
						id="spt_tujuan_daerah"
						type="text"
						bind:value={form.tujuan_daerah}
						maxlength="150"
						placeholder="cth: Surabaya"
						required
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
					/>
					<p class="mt-1 text-xs text-gray-500">Tampil di kolom TUJUAN pada export Excel.</p>
				</div>
				<div class="md:row-span-2">
					<label for="spt_pengaju_search" class="mb-1 block text-sm font-medium text-gray-700"
						>Pengaju / Penanggung Jawab</label
					>
					{#if selectedPengaju}
						<div
							class="flex items-center justify-between gap-2 rounded-lg border border-blue-100 bg-blue-50/60 p-3"
							data-testid="pengaju-terpilih"
						>
							<div class="min-w-0">
								<p class="truncate text-sm font-medium text-gray-800">{selectedPengaju.nama}</p>
								{#if selectedPengaju.nip}
									<p class="font-mono text-xs text-gray-500">{selectedPengaju.nip}</p>
								{/if}
							</div>
							<button
								type="button"
								onclick={hapusPengaju}
								class="shrink-0 rounded-md bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
							>
								Hapus
							</button>
						</div>
					{:else}
						<input
							id="spt_pengaju_search"
							type="search"
							bind:value={pengajuSearch}
							placeholder="Cari nama atau NIP pegawai pengaju..."
							class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
						/>
						{#if pengajuSearching}
							<p class="mt-1 text-xs text-gray-400">Mencari pegawai...</p>
						{:else if pengajuSearch.trim() !== '' && pengajuResults.length > 0}
							<ul
								class="mt-2 max-h-44 space-y-1 overflow-y-auto rounded-lg border border-gray-100 bg-gray-50 p-2"
							>
								{#each pengajuResults.filter((p) => p.id !== selectedPengaju?.pegawai_id) as p (p.id)}
									<li>
										<button
											type="button"
											onclick={() => pilihPengaju(p)}
											class="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-white"
										>
											<span class="min-w-0">
												<span class="block truncate font-medium text-gray-800"
													>{namaLengkapPegawai(p)}</span
												>
												<span class="block truncate font-mono text-xs text-gray-500">{p.nip}</span>
											</span>
											<span class="text-xs font-medium text-blue-600">Pilih</span>
										</button>
									</li>
								{/each}
							</ul>
						{:else if pengajuSearch.trim() !== '' && !pengajuSearching}
							<p
								class="mt-2 rounded-lg border border-dashed border-gray-200 p-2 text-xs text-gray-400"
							>
								Pegawai tidak ditemukan.
							</p>
						{/if}
					{/if}
					<p class="mt-1 text-xs text-gray-500">
						Pilih pegawai yang meminta/menanggung jawab pembuatan SPT. Tercatat otomatis sebagai
						penanggung jawab dan tampil di kolom keterangan Excel.
					</p>
				</div>
				<div>
					<label for="spt_tempat_tujuan" class="mb-1 block text-sm font-medium text-gray-700"
						>Tempat / Alamat Tujuan Lengkap <span class="text-red-500">*</span></label
					>
					<textarea
						id="spt_tempat_tujuan"
						bind:value={form.tempat_tujuan}
						rows="2"
						maxlength="500"
						placeholder="cth: Dinas Kebudayaan dan Pariwisata Provinsi Jawa Timur, Jalan Wisata Menanggal, Kota Surabaya"
						required
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
					></textarea>
				</div>
			</div>

			<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
				<div>
					<label for="spt_tanggal_mulai" class="mb-1 block text-sm font-medium text-gray-700"
						>Tanggal Mulai <span class="text-red-500">*</span></label
					>
					<input
						id="spt_tanggal_mulai"
						type="date"
						bind:value={form.tanggal_mulai}
						required
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
					/>
				</div>
				<div>
					<label for="spt_tanggal_selesai" class="mb-1 block text-sm font-medium text-gray-700"
						>Tanggal Selesai <span class="text-red-500">*</span></label
					>
					<input
						id="spt_tanggal_selesai"
						type="date"
						bind:value={form.tanggal_selesai}
						required
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
					/>
				</div>
			</div>

			<div>
				<div class="mb-2 flex items-center justify-between gap-2">
					<label for="spt_untuk_0" class="block text-sm font-medium text-gray-700">
						Uraian Untuk <span class="text-red-500">*</span>
					</label>
					<button
						type="button"
						onclick={addUntuk}
						class="rounded-md bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
					>
						+ Tambah Poin
					</button>
				</div>
				<div class="space-y-2">
					{#each form.untuk_items as _, index (index)}
						<div class="flex items-start gap-2">
							<span class="mt-2 w-5 shrink-0 text-right text-sm text-gray-500">{index + 1}.</span>
							<textarea
								id={`spt_untuk_${index}`}
								bind:value={form.untuk_items[index]}
								rows="2"
								maxlength="5000"
								aria-label={`Poin Untuk ${index + 1}`}
								placeholder={index === 0
									? 'cth: Dalam Rangka Koordinasi dan Konsultasi Mengenai Prosedur Pembuatan Sertifikasi'
									: 'Tambah poin uraian...'}
								required
								class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
							></textarea>
							<button
								type="button"
								onclick={() => removeUntuk(index)}
								class="mt-1 rounded-md bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
							>
								Hapus
							</button>
						</div>
					{/each}
				</div>
				<p class="mt-1 text-xs text-gray-500">
					Tempat dan rentang tanggal ditambahkan otomatis ke poin terakhir; jangan tulis ulang di
					uraian.
				</p>
			</div>

			<div class="rounded-lg border border-blue-100 bg-blue-50/60 p-3">
				<p class="mb-1 text-xs font-semibold tracking-wider text-blue-700 uppercase">
					Pratinjau {previewUntukItems.length > 1 ? 'Poin' : 'Paragraf'} "Untuk"
				</p>
				{#if previewUntukItems.length === 1}
					<p class="text-sm text-gray-800" data-testid="spt-untuk-preview">
						{previewUntukItems[0]}
					</p>
				{:else}
					<ol
						class="list-decimal space-y-1 pl-5 text-sm text-gray-800"
						data-testid="spt-untuk-preview"
					>
						{#each previewUntukItems as item, index (index)}
							<li>{item}</li>
						{/each}
					</ol>
				{/if}
			</div>
		</div>
	</section>

	<section class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
		<h2 class="mb-2 text-sm font-semibold tracking-wider text-gray-500 uppercase">
			Paraf &amp; Penandatangan
		</h2>
		<label class="flex items-start gap-2 text-sm text-gray-700">
			<input
				id="spt_tanpa_paraf"
				type="checkbox"
				checked={tanpaParafEfektif}
				disabled={isPesertaUtamaPimpinan}
				onchange={(event) =>
					(form.tanpa_paraf_hierarki = (event.currentTarget as HTMLInputElement).checked)}
				class="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
			/>
			<span>
				Sembunyikan paraf jabatan
				<span class="mt-1 block text-xs text-gray-500">
					{#if isPesertaUtamaPimpinan}
						Peserta utama yang ditugaskan adalah pimpinan/pejabat atas, sehingga tabel paraf
						otomatis disembunyikan. Tanda tangan tetap pimpinan.
					{:else}
						Paraf jabatan tetap ditampilkan meskipun surat dibuat oleh pimpinan. Centang hanya bila
						tabel paraf memang ingin disembunyikan.
					{/if}
				</span>
			</span>
		</label>
	</section>

	<div class="flex flex-wrap justify-end gap-3">
		<a
			href="/surat-tugas"
			class="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
		>
			Batal
		</a>
		<button
			type="submit"
			onclick={() => (submitIntent = 'save')}
			disabled={isSubmitting}
			class="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
		>
			{isSubmitting ? 'Menyimpan...' : 'Simpan Draft'}
		</button>
		{#if isOperator}
			<button
				type="submit"
				onclick={() => (submitIntent = 'publish')}
				disabled={isSubmitting}
				class="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
			>
				{isSubmitting ? 'Memproses...' : 'Simpan & Terbitkan'}
			</button>
		{/if}
	</div>
	{#if backdate || susulan}
		<section class="rounded-xl border border-amber-200 bg-amber-50 p-5">
			<label for="spt_alasan_audit" class="mb-1 block text-sm font-medium text-amber-900">
				Catatan Internal (tidak tercetak)
			</label>
			<textarea
				id="spt_alasan_audit"
				bind:value={form.alasan_audit}
				rows="2"
				maxlength="2000"
				required
				class="w-full rounded-lg border border-amber-200 px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
			></textarea>
		</section>
	{/if}
</form>

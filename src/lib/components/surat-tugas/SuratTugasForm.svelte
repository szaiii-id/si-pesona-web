<script lang="ts">
	import { goto } from '$app/navigation';
	import { instansiService } from '$lib/services/instansiService';
	import { pegawaiService } from '$lib/services/pegawaiService';
	import { suratTugasService } from '$lib/services/suratTugasService';
	import type { Instansi } from '$lib/types/instansi';
	import type { Pegawai } from '$lib/types/pegawai';
	import type { SuratTugas, SuratTugasPayload } from '$lib/types/suratTugas';
	import { formatNomorSuratTugas, susunParagrafUntuk } from '$lib/utils/suratTugas';
	import { tanggalHariIni } from '$lib/utils/tanggal';
	import { tick } from 'svelte';

	interface Props {
		mode: 'tambah' | 'edit';
		initial?: SuratTugas | null;
		onSaved?: (saved: SuratTugas) => void | Promise<void>;
	}

	let { mode, initial = null, onSaved }: Props = $props();

	const today = tanggalHariIni();
	const uid = $props.id();

	interface SelectedPeserta {
		pegawai_id: number;
		nama: string;
		nip: string;
		jabatan?: string;
	}

	let form = $state({
		tanggal_surat: initial?.tanggal_surat ?? today,
		perihal: initial?.perihal ?? '',
		dasar: initial?.dasar?.length ? [...initial.dasar] : [''],
		untuk: initial?.untuk ?? '',
		tujuan_daerah: initial?.tujuan_daerah ?? '',
		tempat_tujuan: initial?.tempat_tujuan ?? '',
		tanggal_mulai: initial?.tanggal_mulai ?? today,
		tanggal_selesai: initial?.tanggal_selesai ?? today,
		pengaju_nama: initial?.pengaju_nama ?? '',
		ditetapkan_di: initial?.ditetapkan_di ?? '',
		penandatangan_label: initial?.penandatangan_label ?? '',
		penandatangan_nama: initial?.penandatangan_nama ?? '',
		penandatangan_pangkat: initial?.penandatangan_pangkat ?? '',
		penandatangan_nip: initial?.penandatangan_nip ?? ''
	});

	let nomorUrutInput = $state(initial?.nomor_urut ? String(initial.nomor_urut) : '');
	let nomorSurat = $state(initial?.nomor_surat ?? '');
	let tahunSuratInput = $state(String(initial?.tahun_surat ?? new Date().getFullYear()));
	let nomorAuto = $state(mode === 'tambah');
	let nomorSuratManual = $state(false);
	let instansi = $state<Instansi | null>(null);
	let parafMode = $state<'auto' | 'manual'>(mode === 'edit' ? 'manual' : 'auto');
	let manualParaf = $state<string[]>(
		initial?.paraf_hierarki?.length ? [...initial.paraf_hierarki] : ['']
	);
	let parafPreview = $state<string[]>([]);
	let penandatanganDirty = $state(false);
	let initialized = $state(false);

	let selectedPeserta = $state<SelectedPeserta[]>(
		(initial?.peserta ?? [])
			.filter((p) => p.pegawai_id !== null)
			.slice()
			.sort((a, b) => a.urutan - b.urutan)
			.map((p) => ({
				pegawai_id: p.pegawai_id as number,
				nama: p.nama,
				nip: p.nip,
				jabatan: p.jabatan
			}))
	);

	let searchQuery = $state('');
	let searchResults = $state.raw<Pegawai[]>([]);
	let searching = $state(false);
	let searchSeq = 0;
	let isSubmitting = $state(false);
	let formError = $state('');

	const nomorUrutParsed = $derived.by(() => {
		const raw = nomorUrutInput.trim();
		if (!raw) return null;
		const n = Number(raw);
		return Number.isInteger(n) && n > 0 ? n : null;
	});

	function parseTahunSurat(value: string): number | null {
		const raw = value.trim();
		if (!raw) return null;
		const n = Number(raw);
		return Number.isInteger(n) && n >= 1900 && n <= 2200 ? n : null;
	}

	const tahunSuratParsed = $derived(parseTahunSurat(tahunSuratInput));

	const previewUntuk = $derived(
		susunParagrafUntuk({
			untuk: form.untuk,
			tempat_tujuan: form.tempat_tujuan,
			tanggal_mulai: form.tanggal_mulai,
			tanggal_selesai: form.tanggal_selesai
		})
	);

	function namaLengkapPegawai(p: Pegawai): string {
		return [p.gelar_depan, p.nama, p.gelar_belakang]
			.map((v) => v?.trim())
			.filter(Boolean)
			.join(' ');
	}

	async function refreshNextNomor(tahunOverride?: number) {
		if (mode !== 'tambah' || !form.tanggal_surat) return;
		try {
			const next = await suratTugasService.nextNomor(
				form.tanggal_surat,
				tahunOverride ?? tahunSuratParsed ?? undefined
			);
			if (nomorAuto) {
				nomorUrutInput = String(next.nomor_urut);
				nomorSurat = next.nomor_surat;
			}
		} catch {
			// Preview gagal tidak menghalangi penyimpanan; backend tetap generate saat simpan.
		}
	}

	async function refreshDefaultsForParticipant() {
		if (mode !== 'tambah' || selectedPeserta.length === 0) return;
		const first = selectedPeserta[0];
		try {
			const defaults = await suratTugasService.defaults(first.pegawai_id);
			parafPreview = defaults.paraf_hierarki ?? [];
			if (!penandatanganDirty) {
				form.ditetapkan_di = defaults.ditetapkan_di ?? '';
				form.penandatangan_label = defaults.penandatangan_label ?? '';
				form.penandatangan_nama = defaults.penandatangan_nama ?? '';
				form.penandatangan_pangkat = defaults.penandatangan_pangkat ?? '';
				form.penandatangan_nip = defaults.penandatangan_nip ?? '';
			}
		} catch {
			parafPreview = [];
		}
	}

	async function loadInitial() {
		try {
			const data = await instansiService.get();
			instansi = data;
			if (mode === 'tambah' && !penandatanganDirty) {
				form.ditetapkan_di = data.spt_ditetapkan_di ?? '';
				form.penandatangan_label = data.spt_penandatangan_label ?? '';
				form.penandatangan_nama = data.spt_penandatangan_nama ?? '';
				form.penandatangan_pangkat = data.spt_penandatangan_pangkat ?? '';
				form.penandatangan_nip = data.spt_penandatangan_nip ?? '';
			}
		} catch {
			// Pengaturan instansi dapat diisi manual di form.
		}
		if (mode === 'tambah') {
			await refreshNextNomor();
			if (selectedPeserta.length > 0) await refreshDefaultsForParticipant();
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
				if (seq === searchSeq) {
					searchResults = res.data ?? [];
				}
			} catch {
				if (seq === searchSeq) searchResults = [];
			} finally {
				if (seq === searchSeq) searching = false;
			}
		}, 300);
		return () => clearTimeout(timer);
	});

	function handleTanggalSuratInput() {
		if (mode === 'tambah' && nomorAuto) {
			void refreshNextNomor();
		}
	}

	function handleTahunSuratInput(event: Event) {
		const value = (event.currentTarget as HTMLInputElement).value;
		tahunSuratInput = value;
		const parsed = parseTahunSurat(value);
		if (mode === 'tambah' && nomorAuto) {
			void refreshNextNomor(parsed ?? undefined);
		} else if (!nomorSuratManual && nomorUrutInput.trim() !== '' && parsed) {
			nomorSurat = formatNomorSuratTugas(instansi, nomorUrutParsed, form.tanggal_surat, parsed);
		}
	}

	function handleNomorUrutInput(event: Event) {
		const value = (event.currentTarget as HTMLInputElement).value;
		nomorAuto = false;
		nomorSuratManual = false;
		nomorUrutInput = value;
		const n = Number(value);
		if (value.trim() === '') {
			nomorSurat = '';
		} else if (Number.isInteger(n) && n > 0) {
			nomorSurat = formatNomorSuratTugas(
				instansi,
				n,
				form.tanggal_surat,
				tahunSuratParsed ?? undefined
			);
		}
	}

	function handleNomorSuratInput(event: Event) {
		const value = (event.currentTarget as HTMLInputElement).value;
		nomorAuto = false;
		nomorSuratManual = true;
		nomorSurat = value;
		if (value.trim() === '') {
			nomorUrutInput = '';
			return;
		}
		const parts = value.split('/');
		let parsed: number | null = null;
		if (parts.length >= 2) {
			const n = Number(parts[1].trim());
			if (Number.isInteger(n) && n > 0) parsed = n;
		}
		nomorUrutInput = parsed ? String(parsed) : '';
	}

	function handleKosongkanNomor() {
		nomorAuto = false;
		nomorSuratManual = false;
		nomorUrutInput = '';
		nomorSurat = '';
	}

	function handleGunakanNomorOtomatis() {
		nomorAuto = true;
		nomorSuratManual = false;
		void refreshNextNomor();
	}

	function addPeserta(p: Pegawai) {
		if (!p?.id || selectedPeserta.some((x) => x.pegawai_id === p.id)) return;
		selectedPeserta = [
			...selectedPeserta,
			{
				pegawai_id: p.id,
				nama: namaLengkapPegawai(p),
				nip: p.nip,
				jabatan: p.status_pegawai
			}
		];
		if (selectedPeserta.length === 1) void refreshDefaultsForParticipant();
	}

	function removePeserta(index: number) {
		const wasFirst = index === 0;
		selectedPeserta = selectedPeserta.filter((_, i) => i !== index);
		if (wasFirst) void refreshDefaultsForParticipant();
	}

	function movePeserta(index: number, delta: number) {
		const target = index + delta;
		if (target < 0 || target >= selectedPeserta.length) return;
		const next = [...selectedPeserta];
		[next[index], next[target]] = [next[target], next[index]];
		selectedPeserta = next;
		if (index === 0 || target === 0) void refreshDefaultsForParticipant();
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

	function addParaf() {
		manualParaf = [...manualParaf, ''];
	}

	function removeParaf(index: number) {
		if (manualParaf.length === 1) {
			manualParaf = [''];
			return;
		}
		manualParaf = manualParaf.filter((_, i) => i !== index);
	}

	function setParafMode(value: 'auto' | 'manual') {
		parafMode = value;
		if (value === 'manual' && manualParaf.every((v) => !v.trim())) {
			manualParaf = parafPreview.length > 0 ? [...parafPreview] : [''];
		}
	}

	function validateForm(): string {
		if (!form.tanggal_surat) return 'Tanggal surat wajib diisi.';
		if (!tahunSuratParsed) return 'Tahun surat wajib diisi (1900-2200).';
		if (!form.perihal.trim()) return 'Perihal wajib diisi.';
		if (!form.untuk.trim()) return 'Uraian untuk wajib diisi.';
		if (!form.tujuan_daerah.trim()) return 'Tujuan daerah/kota wajib diisi.';
		if (!form.tempat_tujuan.trim()) return 'Tempat/alamat tujuan wajib diisi.';
		if (!form.tanggal_mulai) return 'Tanggal mulai wajib diisi.';
		if (!form.tanggal_selesai) return 'Tanggal selesai wajib diisi.';
		if (form.tanggal_selesai < form.tanggal_mulai) {
			return 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.';
		}
		if (selectedPeserta.length === 0) return 'Minimal satu peserta wajib dipilih.';
		if (parafMode === 'manual' && manualParaf.some((v) => v.length > 300)) {
			return 'Setiap baris paraf hierarki maksimal 300 karakter.';
		}
		return '';
	}

	async function handleSubmit(event: Event) {
		event.preventDefault();
		if (isSubmitting) return;
		formError = validateForm();
		if (formError) return;
		isSubmitting = true;
		try {
			let nomorPayload: Pick<SuratTugasPayload, 'nomor_urut' | 'nomor_surat' | 'auto_nomor'>;
			if (mode === 'tambah' && nomorAuto) {
				nomorPayload = { auto_nomor: true, nomor_urut: null, nomor_surat: null };
			} else if (!nomorUrutInput.trim() && !nomorSurat.trim()) {
				nomorPayload = { auto_nomor: false, nomor_urut: null, nomor_surat: '' };
			} else {
				nomorPayload = {
					auto_nomor: false,
					nomor_urut: nomorUrutParsed,
					nomor_surat: nomorSurat.trim()
				};
			}
			const payload: SuratTugasPayload = {
				tanggal_surat: form.tanggal_surat,
				tahun_surat: tahunSuratParsed as number,
				perihal: form.perihal.trim(),
				dasar: form.dasar.map((v) => v.trim()).filter((v) => v !== ''),
				untuk: form.untuk.trim(),
				tujuan_daerah: form.tujuan_daerah.trim(),
				tempat_tujuan: form.tempat_tujuan.trim(),
				tanggal_mulai: form.tanggal_mulai,
				tanggal_selesai: form.tanggal_selesai,
				pengaju_nama: form.pengaju_nama.trim(),
				ditetapkan_di: form.ditetapkan_di.trim(),
				penandatangan_label: form.penandatangan_label.trim(),
				penandatangan_nama: form.penandatangan_nama.trim(),
				penandatangan_pangkat: form.penandatangan_pangkat.trim(),
				penandatangan_nip: form.penandatangan_nip.trim(),
				paraf_hierarki:
					parafMode === 'auto' ? null : manualParaf.map((v) => v.trim()).filter((v) => v !== ''),
				peserta: selectedPeserta.map((p) => ({ pegawai_id: p.pegawai_id })),
				...nomorPayload
			};
			const saved =
				mode === 'tambah'
					? await suratTugasService.create(payload)
					: await suratTugasService.update(initial!.id, payload);
			if (onSaved) {
				await onSaved(saved);
			} else {
				await tick();
				await goto(`/surat-tugas/${saved.id}`);
			}
		} catch (err: unknown) {
			formError = err instanceof Error ? err.message : 'Gagal menyimpan Surat Perintah Tugas.';
		} finally {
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
					onchange={handleTanggalSuratInput}
					required
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="spt_tahun_surat" class="mb-1 block text-sm font-medium text-gray-700"
					>Tahun Surat <span class="text-red-500">*</span></label
				>
				<input
					id="spt_tahun_surat"
					type="number"
					min="1900"
					max="2200"
					step="1"
					value={tahunSuratInput}
					oninput={handleTahunSuratInput}
					required
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
				<p class="mt-1 text-xs text-gray-500">
					Default tahun berjalan; dapat diubah untuk penomoran tahun lain.
				</p>
			</div>
			<div>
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
			<div>
				<label for="spt_nomor_urut" class="mb-1 block text-sm font-medium text-gray-700"
					>Nomor Urut SPT</label
				>
				<input
					id="spt_nomor_urut"
					type="number"
					min="1"
					step="1"
					value={nomorUrutInput}
					oninput={handleNomorUrutInput}
					placeholder="Kosongkan bila belum bernomor"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="spt_nomor_surat" class="mb-1 block text-sm font-medium text-gray-700"
					>Nomor Surat Lengkap</label
				>
				<input
					id="spt_nomor_surat"
					type="text"
					value={nomorSurat}
					oninput={handleNomorSuratInput}
					maxlength="150"
					placeholder="cth: 000.1.2.3/1015/DISPAR/2026"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
				<div class="mt-2 flex flex-wrap items-center gap-2 text-xs">
					{#if mode === 'tambah' && nomorAuto}
						<span class="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700"
							>Nomor otomatis saat disimpan</span
						>
					{/if}
					{#if mode === 'tambah'}
						<button
							type="button"
							onclick={handleGunakanNomorOtomatis}
							class="font-medium text-blue-600 hover:text-blue-800"
						>
							Gunakan nomor otomatis
						</button>
					{/if}
					<button
						type="button"
						onclick={handleKosongkanNomor}
						class="font-medium text-gray-500 hover:text-gray-700"
					>
						Kosongkan nomor
					</button>
				</div>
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
											>{namaLengkapPegawai(p)}</span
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
										{index + 1}. {p.nama}
									</p>
									<p class="text-xs text-gray-500">{p.nip}</p>
								</div>
								<div class="flex items-center gap-1">
									<button
										type="button"
										onclick={() => movePeserta(index, -1)}
										disabled={index === 0}
										aria-label={`Naikkan ${p.nama}`}
										class="rounded-md border border-gray-200 bg-white px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 disabled:opacity-40"
									>
										↑
									</button>
									<button
										type="button"
										onclick={() => movePeserta(index, 1)}
										disabled={index === selectedPeserta.length - 1}
										aria-label={`Turunkan ${p.nama}`}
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
				<div>
					<label for="spt_pengaju" class="mb-1 block text-sm font-medium text-gray-700"
						>Pengaju / Penanggung Jawab</label
					>
					<input
						id="spt_pengaju"
						type="text"
						bind:value={form.pengaju_nama}
						list={`${uid}-pengaju`}
						maxlength="200"
						placeholder="Pilih peserta atau ketik nama"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
					/>
					<datalist id={`${uid}-pengaju`}>
						{#each selectedPeserta as p (p.pegawai_id)}
							<option value={p.nama}></option>
						{/each}
						{#each searchResults as p (p.id)}
							<option value={namaLengkapPegawai(p)}></option>
						{/each}
					</datalist>
				</div>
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
				<label for="spt_untuk" class="mb-1 block text-sm font-medium text-gray-700"
					>Uraian Untuk <span class="text-red-500">*</span></label
				>
				<textarea
					id="spt_untuk"
					bind:value={form.untuk}
					rows="3"
					maxlength="5000"
					placeholder="cth: Dalam Rangka Koordinasi dan Konsultasi Mengenai Prosedur Pembuatan Sertifikasi"
					required
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				></textarea>
				<p class="mt-1 text-xs text-gray-500">
					Tempat dan rentang tanggal ditambahkan otomatis; jangan tulis ulang di uraian.
				</p>
			</div>

			<div class="rounded-lg border border-blue-100 bg-blue-50/60 p-3">
				<p class="mb-1 text-xs font-semibold tracking-wider text-blue-700 uppercase">
					Pratinjau Paragraf "Untuk"
				</p>
				<p class="text-sm text-gray-800" data-testid="spt-untuk-preview">{previewUntuk}</p>
			</div>
		</div>
	</section>

	<section class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
		<div class="mb-4">
			<h2 class="text-sm font-semibold tracking-wider text-gray-500 uppercase">
				Penandatangan &amp; Paraf Hierarki
			</h2>
			<p class="mt-1 text-xs text-gray-500">
				Nilai default diambil dari Pengaturan Instansi. Ubah field di bawah untuk override pada SPT
				ini.
			</p>
		</div>
		<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
			<div>
				<label for="spt_ditetapkan_di" class="mb-1 block text-sm font-medium text-gray-700"
					>Ditetapkan Di</label
				>
				<input
					id="spt_ditetapkan_di"
					type="text"
					bind:value={form.ditetapkan_di}
					oninput={() => (penandatanganDirty = true)}
					maxlength="200"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="spt_penandatangan_label" class="mb-1 block text-sm font-medium text-gray-700"
					>Label Jabatan Penandatangan</label
				>
				<input
					id="spt_penandatangan_label"
					type="text"
					bind:value={form.penandatangan_label}
					oninput={() => (penandatanganDirty = true)}
					maxlength="200"
					placeholder="cth: PENGGUNA ANGGARAN"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="spt_penandatangan_nama" class="mb-1 block text-sm font-medium text-gray-700"
					>Nama Penandatangan</label
				>
				<input
					id="spt_penandatangan_nama"
					type="text"
					bind:value={form.penandatangan_nama}
					oninput={() => (penandatanganDirty = true)}
					maxlength="200"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="spt_penandatangan_nip" class="mb-1 block text-sm font-medium text-gray-700"
					>NIP Penandatangan</label
				>
				<input
					id="spt_penandatangan_nip"
					type="text"
					bind:value={form.penandatangan_nip}
					oninput={() => (penandatanganDirty = true)}
					maxlength="100"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div class="md:col-span-2">
				<label for="spt_penandatangan_pangkat" class="mb-1 block text-sm font-medium text-gray-700"
					>Pangkat / Golongan Penandatangan</label
				>
				<input
					id="spt_penandatangan_pangkat"
					type="text"
					bind:value={form.penandatangan_pangkat}
					oninput={() => (penandatanganDirty = true)}
					maxlength="200"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
		</div>

		<div class="mt-5 border-t border-gray-100 pt-4">
			<p class="mb-2 text-sm font-medium text-gray-700">Paraf Hierarki</p>
			<div class="space-y-2">
				<label class="flex cursor-pointer items-start gap-2 text-sm text-gray-700">
					<input
						type="radio"
						name={`${uid}-paraf`}
						value="auto"
						checked={parafMode === 'auto'}
						onchange={() => setParafMode('auto')}
						class="mt-0.5"
					/>
					<span>
						Otomatis dari hierarki satuan kerja peserta pertama
						{#if parafPreview.length > 0}
							<span class="mt-1 block text-xs text-gray-500">
								Default: {parafPreview.join(' → ')}
							</span>
						{:else}
							<span class="mt-1 block text-xs text-gray-500">
								Hierarki dihitung saat peserta pertama dipilih/disimpan.
							</span>
						{/if}
					</span>
				</label>
				<label class="flex cursor-pointer items-start gap-2 text-sm text-gray-700">
					<input
						type="radio"
						name={`${uid}-paraf`}
						value="manual"
						checked={parafMode === 'manual'}
						onchange={() => setParafMode('manual')}
						class="mt-0.5"
					/>
					<span>Override manual (atur daftar jabatan dari atas ke bawah)</span>
				</label>
			</div>
			{#if parafMode === 'manual'}
				<div class="mt-3 space-y-2">
					{#each manualParaf as _, index (index)}
						<div class="flex items-center gap-2">
							<input
								id={`spt_paraf_${index}`}
								type="text"
								bind:value={manualParaf[index]}
								maxlength="300"
								aria-label={`Paraf hierarki ${index + 1}`}
								placeholder="Nama jabatan"
								class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
							/>
							<button
								type="button"
								onclick={() => removeParaf(index)}
								class="rounded-md bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
							>
								Hapus
							</button>
						</div>
					{/each}
					<button
						type="button"
						onclick={addParaf}
						class="rounded-md bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
					>
						+ Tambah Baris Paraf
					</button>
				</div>
			{/if}
		</div>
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
			disabled={isSubmitting}
			class="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
		>
			{isSubmitting ? 'Menyimpan...' : 'Simpan SPT'}
		</button>
	</div>
</form>

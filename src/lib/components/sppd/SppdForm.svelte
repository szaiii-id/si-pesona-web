<script lang="ts">
	import { instansiService } from '$lib/services/instansiService';
	import { pegawaiService } from '$lib/services/pegawaiService';
	import { sppdService } from '$lib/services/sppdService';
	import type { Pegawai } from '$lib/types/pegawai';
	import type { Sppd, SppdPayload, SppdPengikut } from '$lib/types/sppd';
	import { parseLocalDate, tanggalHariIni } from '$lib/utils/tanggal';
	import { DEFAULT_KODE_KLASIFIKASI_SPPD } from '$lib/utils/kodeKlasifikasi';
	import { nomorSuratService } from '$lib/services/nomorSuratService';
	import KlasifikasiPicker from '$lib/components/kode-klasifikasi/KlasifikasiPicker.svelte';
	import { user } from '$lib/stores/authStore';

	interface Props {
		mode: 'tambah' | 'edit';
		initial?: Sppd | null;
		onSaved?: (saved: Sppd) => void | Promise<void>;
	}

	let { mode, initial = null, onSaved }: Props = $props();

	const today = tanggalHariIni();
	const currentYear = String(new Date().getFullYear());
	const isOperator = $derived($user?.role === 'admin' || $user?.role === 'operator');

	let form = $state({
		pegawai_id: initial?.pegawai_id ?? 0,
		surat_tugas_id: initial?.surat_tugas_id ?? null,
		pengaju_pegawai_id: initial?.pengaju_pegawai_id ?? null,
		tahun_surat: String(initial?.tahun_surat ?? currentYear),
		alasan_audit: initial?.alasan_audit ?? '',
		kode_klasifikasi: initial?.kode_klasifikasi ?? '',
		perihal: initial?.perihal ?? '',
		lembar_ke: initial?.lembar_ke || '1',
		tanggal_dikeluarkan: initial?.tanggal_dikeluarkan ?? today,
		tempat_dikeluarkan: initial?.tempat_dikeluarkan ?? '',
		pegawai_label_identitas: initial?.pegawai_label_identitas ?? 'NIP',
		pegawai_nomor_identitas: initial?.pegawai_nomor_identitas ?? '',
		pegawai_pangkat_golongan: initial?.pegawai_pangkat_golongan ?? '',
		pengaju_nama: initial?.pengaju_nama ?? '',
		pa_label: initial?.pa_label ?? '',
		pemberi_perintah: initial?.pemberi_perintah ?? '',
		tingkat_biaya: initial?.tingkat_biaya ?? '',
		maksud: initial?.maksud ?? '',
		alat_angkut: initial?.alat_angkut ?? '',
		tempat_berangkat: initial?.tempat_berangkat ?? '',
		tempat_tujuan: initial?.tempat_tujuan ?? '',
		lokasi_tujuan_lengkap: initial?.lokasi_tujuan_lengkap ?? '',
		tanggal_berangkat: initial?.tanggal_berangkat ?? today,
		tanggal_kembali: initial?.tanggal_kembali ?? today,
		pembebanan_skpd: initial?.pembebanan_skpd ?? '',
		kode_sub_kegiatan: initial?.kode_sub_kegiatan ?? '',
		nama_sub_kegiatan: initial?.nama_sub_kegiatan ?? '',
		kode_rekening: initial?.kode_rekening ?? '',
		keterangan_lain: initial?.keterangan_lain ?? '',
		penandatangan_label: initial?.penandatangan_label ?? '',
		penandatangan_nama: initial?.penandatangan_nama ?? '',
		penandatangan_pangkat: initial?.penandatangan_pangkat ?? '',
		penandatangan_nip: initial?.penandatangan_nip ?? ''
	});

	let pengikut = $state<SppdPengikut[]>(
		(initial?.pengikut ?? []).map((p) => ({
			nama: p.nama ?? '',
			tanggal_lahir: p.tanggal_lahir ?? '',
			keterangan: p.keterangan ?? ''
		}))
	);

	let selectedPegawaiNama = $state(initial?.pegawai_nama ?? '');
	let selectedPegawaiNip = $state(initial?.pegawai_nomor_identitas ?? '');

	let initialized = $state(false);
	let searchQuery = $state('');
	let searchResults = $state.raw<Pegawai[]>([]);
	let searching = $state(false);
	let searchSeq = 0;
	const tahunDerived = $derived(form.tanggal_dikeluarkan.slice(0, 4));
	const postDate = $derived(Boolean(form.tanggal_dikeluarkan && form.tanggal_dikeluarkan > today));
	const backdate = $derived(Boolean(form.tanggal_dikeluarkan && form.tanggal_dikeluarkan < today));
	const susulan = $derived(
		Boolean(
			form.tanggal_dikeluarkan &&
			form.tanggal_dikeluarkan === today &&
			form.tanggal_dikeluarkan > form.tanggal_berangkat
		)
	);

	let isSubmitting = $state(false);
	let formError = $state('');
	let submitIntent = $state<'save' | 'publish'>('save');
	let savedId = $state<number | null>(null);

	let lamaHari = $derived.by(() => {
		const mulai = parseLocalDate(form.tanggal_berangkat);
		const selesai = parseLocalDate(form.tanggal_kembali);
		if (!mulai || !selesai || selesai < mulai) return 0;
		return Math.round((selesai.getTime() - mulai.getTime()) / 86400000) + 1;
	});

	function namaLengkapPegawai(p: Pegawai): string {
		return [p.gelar_depan, p.nama, p.gelar_belakang]
			.map((v) => v?.trim())
			.filter(Boolean)
			.join(' ');
	}

	async function loadDefaults() {
		try {
			const data = await instansiService.get();
			if (!form.pa_label.trim()) form.pa_label = data.pa_label || 'Pengguna Anggaran';
			if (!form.tempat_dikeluarkan.trim()) form.tempat_dikeluarkan = data.kota || '';
			if (!form.pemberi_perintah.trim()) {
				form.pemberi_perintah = data.pejabat_atas_jabatan || data.pejabat_atas_nama || '';
			}
			if (!form.penandatangan_label.trim()) {
				form.penandatangan_label = data.pejabat_atas_jabatan || data.pa_label || '';
			}
			if (!form.penandatangan_nama.trim()) {
				form.penandatangan_nama = data.pejabat_atas_nama || '';
			}
			if (!form.penandatangan_pangkat.trim()) {
				form.penandatangan_pangkat = data.pejabat_atas_pangkat || '';
			}
			if (!form.penandatangan_nip.trim()) {
				form.penandatangan_nip = data.pejabat_atas_nip || '';
			}
		} catch {
			// Default pengaturan boleh dilengkapi manual di form.
		}
		if (!form.kode_klasifikasi.trim()) {
			try {
				const jenisList = await nomorSuratService.listJenis();
				const sppd = jenisList.find((item) => item.kode === 'sppd');
				form.kode_klasifikasi =
					(sppd?.kode_klasifikasi_default ?? '').trim() || DEFAULT_KODE_KLASIFIKASI_SPPD;
			} catch {
				form.kode_klasifikasi = DEFAULT_KODE_KLASIFIKASI_SPPD;
			}
		}
	}

	$effect(() => {
		if (!initialized) {
			initialized = true;
			void loadDefaults();
		}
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

	function pilihPegawai(p: Pegawai) {
		const nama = namaLengkapPegawai(p);
		form.pegawai_id = p.id;
		selectedPegawaiNama = nama;
		selectedPegawaiNip = p.nip ?? '';
		form.pegawai_nomor_identitas = p.nip ?? '';
		form.pegawai_label_identitas = 'NIP';
		if (!form.pengaju_nama.trim()) {
			form.pengaju_nama = nama;
			form.pengaju_pegawai_id = p.id;
		}
		searchQuery = '';
		searchResults = [];
	}

	function tambahPengikut() {
		pengikut = [...pengikut, { nama: '', tanggal_lahir: '', keterangan: '' }];
	}

	function hapusPengikut(index: number) {
		pengikut = pengikut.filter((_, i) => i !== index);
	}

	function validate(): string {
		if (!form.pegawai_id) return 'Pegawai wajib dipilih.';
		if (!form.tanggal_dikeluarkan) return 'Tanggal dikeluarkan wajib diisi.';
		if (!form.tanggal_berangkat) return 'Tanggal berangkat wajib diisi.';
		if (!form.tanggal_kembali) return 'Tanggal kembali wajib diisi.';
		const berangkat = parseLocalDate(form.tanggal_berangkat);
		const kembali = parseLocalDate(form.tanggal_kembali);
		if (!berangkat || !kembali) return 'Format tanggal tidak valid.';
		if (kembali < berangkat) return 'Tanggal kembali tidak boleh sebelum tanggal berangkat.';
		if ((backdate || susulan) && !form.alasan_audit.trim()) {
			return 'Catatan internal wajib diisi untuk backdate atau penugasan susulan.';
		}
		return '';
	}

	async function handleSubmit(event: Event) {
		event.preventDefault();
		if (isSubmitting) return;
		const intent = submitIntent;
		formError = validate();
		if (formError) return;

		const payload: SppdPayload = {
			pegawai_id: form.pegawai_id,
			surat_tugas_id: form.surat_tugas_id,
			tahun_surat: Number(tahunDerived) || Number(form.tahun_surat),
			kode_klasifikasi: form.kode_klasifikasi.trim(),
			perihal: form.perihal.trim(),
			lembar_ke: form.lembar_ke.trim(),
			tanggal_dikeluarkan: form.tanggal_dikeluarkan,
			tempat_dikeluarkan: form.tempat_dikeluarkan.trim(),
			pegawai_label_identitas: form.pegawai_label_identitas.trim(),
			pegawai_nomor_identitas: form.pegawai_nomor_identitas.trim(),
			pegawai_pangkat_golongan: form.pegawai_pangkat_golongan.trim() || null,
			pengaju_pegawai_id: form.pengaju_pegawai_id,
			pengaju_nama: form.pengaju_nama.trim(),
			pa_label: form.pa_label.trim(),
			pemberi_perintah: form.pemberi_perintah.trim(),
			tingkat_biaya: form.tingkat_biaya.trim(),
			maksud: form.maksud.trim(),
			alat_angkut: form.alat_angkut.trim(),
			tempat_berangkat: form.tempat_berangkat.trim(),
			tempat_tujuan: form.tempat_tujuan.trim(),
			lokasi_tujuan_lengkap: form.lokasi_tujuan_lengkap.trim(),
			tanggal_berangkat: form.tanggal_berangkat,
			tanggal_kembali: form.tanggal_kembali,
			pengikut: pengikut.map((p) => ({
				nama: p.nama.trim(),
				tanggal_lahir: p.tanggal_lahir.trim(),
				keterangan: p.keterangan.trim()
			})),
			pembebanan_skpd: form.pembebanan_skpd.trim(),
			kode_sub_kegiatan: form.kode_sub_kegiatan.trim(),
			nama_sub_kegiatan: form.nama_sub_kegiatan.trim(),
			kode_rekening: form.kode_rekening.trim(),
			keterangan_lain: form.keterangan_lain.trim(),
			penandatangan_label: form.penandatangan_label.trim(),
			penandatangan_nama: form.penandatangan_nama.trim(),
			penandatangan_pangkat: form.penandatangan_pangkat.trim() || null,
			penandatangan_nip: form.penandatangan_nip.trim(),
			alasan_audit: form.alasan_audit.trim()
		};
		if (mode === 'tambah' && savedId === null) payload.status = 'draft';

		isSubmitting = true;
		formError = '';
		try {
			let saved: Sppd =
				mode === 'edit' || savedId !== null
					? await sppdService.update(savedId ?? initial!.id, payload)
					: await sppdService.create(payload);
			savedId = saved.id;
			if (intent === 'publish') {
				try {
					saved = await sppdService.publish(saved.id, {
						alasan_audit: form.alasan_audit.trim()
					});
				} catch (publishErr: unknown) {
					formError = `Draft tersimpan, tetapi gagal diterbitkan: ${
						publishErr instanceof Error ? publishErr.message : 'kesalahan tidak diketahui'
					}`;
					return;
				}
			}
			await onSaved?.(saved);
		} catch (err: unknown) {
			formError = err instanceof Error ? err.message : 'Gagal menyimpan SPPD.';
		} finally {
			submitIntent = 'save';
			isSubmitting = false;
		}
	}
</script>

<form onsubmit={handleSubmit} class="space-y-5" data-testid="sppd-form">
	{#if formError}
		<div class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
			{formError}
		</div>
	{/if}
	{#if postDate}
		<div class="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
			Hanya dapat disimpan sebagai Draft sampai tanggal tiba.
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
		<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">Pegawai</h2>
		{#if selectedPegawaiNama}
			<div class="mb-3 rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm">
				<p class="font-semibold text-blue-900">{selectedPegawaiNama}</p>
				<p class="font-mono text-xs text-blue-700">
					{form.pegawai_label_identitas || 'NIP'}
					{selectedPegawaiNip || '-'}
				</p>
			</div>
		{/if}
		<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
			<div class="sm:col-span-2">
				<label for="sppd_cari_pegawai" class="mb-1 block text-sm font-medium text-gray-700"
					>Pilih Pegawai</label
				>
				<input
					id="sppd_cari_pegawai"
					type="text"
					bind:value={searchQuery}
					placeholder="Cari nama atau NIP pegawai..."
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
				{#if searching}
					<p class="mt-1 text-xs text-gray-500">Mencari pegawai...</p>
				{/if}
				{#if searchResults.length > 0}
					<ul
						class="mt-2 max-h-48 divide-y divide-gray-100 overflow-y-auto rounded-lg border border-gray-200"
					>
						{#each searchResults as p (p.id)}
							<li>
								<button
									type="button"
									onclick={() => pilihPegawai(p)}
									class="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-gray-50"
								>
									<span>{namaLengkapPegawai(p)}</span>
									<span class="font-mono text-xs text-gray-500">{p.nip}</span>
								</button>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
			<div>
				<label for="sppd_pegawai_label" class="mb-1 block text-sm font-medium text-gray-700"
					>Label Identitas Pegawai</label
				>
				<input
					id="sppd_pegawai_label"
					type="text"
					bind:value={form.pegawai_label_identitas}
					maxlength="100"
					placeholder="NIP / NI PPPK Paruh Waktu"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="sppd_pegawai_nomor" class="mb-1 block text-sm font-medium text-gray-700"
					>Nomor Identitas Pegawai</label
				>
				<input
					id="sppd_pegawai_nomor"
					type="text"
					bind:value={form.pegawai_nomor_identitas}
					maxlength="100"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div class="sm:col-span-2">
				<label for="sppd_pangkat_golongan" class="mb-1 block text-sm font-medium text-gray-700"
					>Pangkat / Golongan Pegawai</label
				>
				<input
					id="sppd_pangkat_golongan"
					type="text"
					bind:value={form.pegawai_pangkat_golongan}
					maxlength="200"
					placeholder="Kosongkan bila tidak ada"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
		</div>
	</section>

	<section class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
		<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
			Surat &amp; Perjalanan
		</h2>
		<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
			<div>
				<label for="sppd_lembar_ke" class="mb-1 block text-sm font-medium text-gray-700"
					>Lembar Ke</label
				>
				<input
					id="sppd_lembar_ke"
					type="text"
					bind:value={form.lembar_ke}
					maxlength="100"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="sppd_kode_klasifikasi" class="mb-1 block text-sm font-medium text-gray-700"
					>Kode Klasifikasi</label
				>
				<KlasifikasiPicker
					id="sppd_kode_klasifikasi"
					bind:value={form.kode_klasifikasi}
					placeholder="Pilih kode klasifikasi SPPD..."
				/>
				<p class="mt-1 text-xs text-gray-500">
					Default SPPD dalam negeri 000.1.2.3; untuk luar negeri pilih 000.1.3.3.
				</p>
			</div>
			<div class="sm:col-span-2">
				<label for="sppd_perihal" class="mb-1 block text-sm font-medium text-gray-700"
					>Perihal</label
				>
				<textarea
					id="sppd_perihal"
					bind:value={form.perihal}
					rows="2"
					maxlength="5000"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				></textarea>
			</div>
			<div>
				<label for="sppd_tahun_surat" class="mb-1 block text-sm font-medium text-gray-700"
					>Tahun Surat</label
				>
				<input
					id="sppd_tahun_surat"
					type="text"
					value={tahunDerived}
					readonly
					class="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-600 focus:outline-none"
				/>
			</div>
			<div>
				<label for="sppd_tempat_dikeluarkan" class="mb-1 block text-sm font-medium text-gray-700"
					>Tempat Dikeluarkan</label
				>
				<input
					id="sppd_tempat_dikeluarkan"
					type="text"
					bind:value={form.tempat_dikeluarkan}
					maxlength="200"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="sppd_tanggal_dikeluarkan" class="mb-1 block text-sm font-medium text-gray-700"
					>Tanggal Dikeluarkan</label
				>
				<input
					id="sppd_tanggal_dikeluarkan"
					type="date"
					bind:value={form.tanggal_dikeluarkan}
					required
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>

			<div>
				<label for="sppd_maksud" class="mb-1 block text-sm font-medium text-gray-700">Maksud</label>
				<textarea
					id="sppd_maksud"
					bind:value={form.maksud}
					rows="2"
					maxlength="5000"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				></textarea>
			</div>
			<div>
				<label for="sppd_alat_angkut" class="mb-1 block text-sm font-medium text-gray-700"
					>Alat Angkut</label
				>
				<input
					id="sppd_alat_angkut"
					type="text"
					bind:value={form.alat_angkut}
					maxlength="200"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="sppd_tingkat_biaya" class="mb-1 block text-sm font-medium text-gray-700"
					>Tingkat Biaya</label
				>
				<input
					id="sppd_tingkat_biaya"
					type="text"
					bind:value={form.tingkat_biaya}
					maxlength="200"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="sppd_tempat_berangkat" class="mb-1 block text-sm font-medium text-gray-700"
					>Tempat Berangkat</label
				>
				<input
					id="sppd_tempat_berangkat"
					type="text"
					bind:value={form.tempat_berangkat}
					maxlength="255"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="sppd_tempat_tujuan" class="mb-1 block text-sm font-medium text-gray-700"
					>Tempat Tujuan</label
				>
				<input
					id="sppd_tempat_tujuan"
					type="text"
					bind:value={form.tempat_tujuan}
					maxlength="255"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div class="sm:col-span-2">
				<label for="sppd_lokasi_tujuan" class="mb-1 block text-sm font-medium text-gray-700"
					>Lokasi Tujuan Lengkap</label
				>
				<textarea
					id="sppd_lokasi_tujuan"
					bind:value={form.lokasi_tujuan_lengkap}
					rows="2"
					maxlength="5000"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				></textarea>
			</div>
			<div>
				<label for="sppd_tanggal_berangkat" class="mb-1 block text-sm font-medium text-gray-700"
					>Tanggal Berangkat</label
				>
				<input
					id="sppd_tanggal_berangkat"
					type="date"
					bind:value={form.tanggal_berangkat}
					required
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="sppd_tanggal_kembali" class="mb-1 block text-sm font-medium text-gray-700"
					>Tanggal Kembali</label
				>
				<input
					id="sppd_tanggal_kembali"
					type="date"
					bind:value={form.tanggal_kembali}
					required
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
				<p class="mt-1 text-xs text-gray-500">Lama perjalanan: {lamaHari} hari</p>
			</div>
		</div>
	</section>

	<section class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
		<div class="mb-4 flex items-center justify-between">
			<h2 class="text-sm font-semibold tracking-wider text-gray-400 uppercase">Pengikut</h2>
			<button
				type="button"
				onclick={tambahPengikut}
				class="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
			>
				+ Tambah Pengikut
			</button>
		</div>
		{#if pengikut.length === 0}
			<p class="text-sm text-gray-400 italic">Belum ada pengikut.</p>
		{:else}
			<div class="space-y-3">
				{#each pengikut as _, index (index)}
					<div class="grid grid-cols-1 gap-2 rounded-lg border border-gray-100 p-3 sm:grid-cols-12">
						<input
							type="text"
							bind:value={pengikut[index].nama}
							aria-label={`Nama pengikut ${index + 1}`}
							placeholder="Nama"
							maxlength="200"
							class="rounded-lg border border-gray-200 px-3 py-2 text-sm sm:col-span-4"
						/>
						<input
							type="text"
							bind:value={pengikut[index].tanggal_lahir}
							aria-label={`Tanggal lahir pengikut ${index + 1}`}
							placeholder="Tanggal lahir"
							maxlength="50"
							class="rounded-lg border border-gray-200 px-3 py-2 text-sm sm:col-span-3"
						/>
						<input
							type="text"
							bind:value={pengikut[index].keterangan}
							aria-label={`Keterangan pengikut ${index + 1}`}
							placeholder="Keterangan"
							maxlength="500"
							class="rounded-lg border border-gray-200 px-3 py-2 text-sm sm:col-span-4"
						/>
						<button
							type="button"
							onclick={() => hapusPengikut(index)}
							class="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100 sm:col-span-1"
						>
							Hapus
						</button>
					</div>
				{/each}
			</div>
		{/if}
	</section>

	<section class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
		<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
			Pembebanan &amp; Keterangan
		</h2>
		<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
			<div class="sm:col-span-2">
				<label for="sppd_pembebanan_skpd" class="mb-1 block text-sm font-medium text-gray-700"
					>Pembebanan SKPD</label
				>
				<input
					id="sppd_pembebanan_skpd"
					type="text"
					bind:value={form.pembebanan_skpd}
					maxlength="2000"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="sppd_kode_sub_kegiatan" class="mb-1 block text-sm font-medium text-gray-700"
					>Kode Sub Kegiatan</label
				>
				<input
					id="sppd_kode_sub_kegiatan"
					type="text"
					bind:value={form.kode_sub_kegiatan}
					maxlength="100"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="sppd_nama_sub_kegiatan" class="mb-1 block text-sm font-medium text-gray-700"
					>Nama Sub Kegiatan</label
				>
				<input
					id="sppd_nama_sub_kegiatan"
					type="text"
					bind:value={form.nama_sub_kegiatan}
					maxlength="500"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="sppd_kode_rekening" class="mb-1 block text-sm font-medium text-gray-700"
					>Kode Rekening</label
				>
				<input
					id="sppd_kode_rekening"
					type="text"
					bind:value={form.kode_rekening}
					maxlength="100"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div class="sm:col-span-2">
				<label for="sppd_keterangan_lain" class="mb-1 block text-sm font-medium text-gray-700"
					>Keterangan Lain</label
				>
				<textarea
					id="sppd_keterangan_lain"
					bind:value={form.keterangan_lain}
					rows="2"
					maxlength="5000"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				></textarea>
			</div>
		</div>
	</section>

	<section class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
		<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
			Pengaju &amp; Penandatangan
		</h2>
		<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
			<div>
				<label for="sppd_pengaju_nama" class="mb-1 block text-sm font-medium text-gray-700"
					>Pengaju / Penanggung Jawab</label
				>
				<input
					id="sppd_pengaju_nama"
					type="text"
					bind:value={form.pengaju_nama}
					maxlength="200"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="sppd_pa_label" class="mb-1 block text-sm font-medium text-gray-700"
					>Label PA</label
				>
				<input
					id="sppd_pa_label"
					type="text"
					bind:value={form.pa_label}
					maxlength="200"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div class="sm:col-span-2">
				<label for="sppd_pemberi_perintah" class="mb-1 block text-sm font-medium text-gray-700"
					>Pemberi Perintah</label
				>
				<input
					id="sppd_pemberi_perintah"
					type="text"
					bind:value={form.pemberi_perintah}
					maxlength="255"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="sppd_penandatangan_label" class="mb-1 block text-sm font-medium text-gray-700"
					>Label Penandatangan</label
				>
				<input
					id="sppd_penandatangan_label"
					type="text"
					bind:value={form.penandatangan_label}
					maxlength="200"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="sppd_penandatangan_nama" class="mb-1 block text-sm font-medium text-gray-700"
					>Nama Penandatangan</label
				>
				<input
					id="sppd_penandatangan_nama"
					type="text"
					bind:value={form.penandatangan_nama}
					maxlength="200"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="sppd_penandatangan_pangkat" class="mb-1 block text-sm font-medium text-gray-700"
					>Pangkat Penandatangan</label
				>
				<input
					id="sppd_penandatangan_pangkat"
					type="text"
					bind:value={form.penandatangan_pangkat}
					maxlength="200"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
			<div>
				<label for="sppd_penandatangan_nip" class="mb-1 block text-sm font-medium text-gray-700"
					>NIP Penandatangan</label
				>
				<input
					id="sppd_penandatangan_nip"
					type="text"
					bind:value={form.penandatangan_nip}
					maxlength="100"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
				/>
			</div>
		</div>
	</section>

	<div class="flex justify-end gap-3">
		<button
			type="submit"
			onclick={() => (submitIntent = 'save')}
			disabled={isSubmitting}
			class="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
		>
			{isSubmitting ? 'Menyimpan...' : mode === 'edit' ? 'Simpan Perubahan' : 'Simpan Draft'}
		</button>
		{#if isOperator}
			<button
				type="submit"
				onclick={() => (submitIntent = 'publish')}
				disabled={isSubmitting}
				class="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
			>
				{isSubmitting ? 'Memproses...' : 'Simpan & Terbitkan'}
			</button>
		{/if}
	</div>
	{#if backdate || susulan}
		<section class="rounded-xl border border-amber-200 bg-amber-50 p-5">
			<label for="sppd_alasan_audit" class="mb-1 block text-sm font-medium text-amber-900">
				Catatan Internal (tidak tercetak)
			</label>
			<textarea
				id="sppd_alasan_audit"
				bind:value={form.alasan_audit}
				rows="2"
				maxlength="2000"
				required
				class="w-full rounded-lg border border-amber-200 px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
			></textarea>
		</section>
	{/if}
</form>

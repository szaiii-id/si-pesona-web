<script lang="ts">
	import { instansiService } from '$lib/services/instansiService';
	import { kwitansiService } from '$lib/services/kwitansiService';
	import type { Kwitansi, KwitansiPayload } from '$lib/types/kwitansi';
	import { tanggalHariIni } from '$lib/utils/tanggal';

	interface Props {
		mode: 'tambah' | 'edit';
		initial?: Kwitansi | null;
		initialRincianIds?: number[];
		onSaved?: (saved: Kwitansi) => void | Promise<void>;
	}

	let { mode, initial = null, initialRincianIds = [], onSaved }: Props = $props();

	const today = tanggalHariIni();
	const currentYear = String(new Date().getFullYear());

	const initialIds = initial?.rincian_biaya_ids?.length
		? initial.rincian_biaya_ids
		: initialRincianIds;

	let pakaiRincian = $state(initialIds.length > 0);
	let rincianIdsInput = $state(initialIds.join(', '));

	let form = $state({
		tahun_anggaran: String(initial?.tahun_anggaran ?? currentYear),
		kode_rekening: initial?.kode_rekening ?? '',
		kode_sub_kegiatan: initial?.kode_sub_kegiatan ?? '',
		nama_sub_kegiatan: initial?.nama_sub_kegiatan ?? '',
		no_bku: initial?.no_bku ?? '',
		tanggal_bku: initial?.tanggal_bku ?? '',
		sudah_terima_dari: initial?.sudah_terima_dari ?? '',
		keperluan: initial?.keperluan ?? '',
		jumlah_uang: String(initial?.jumlah_uang ?? 0),
		ppn: String(initial?.ppn ?? 0),
		pph: String(initial?.pph ?? 0),
		kota_kwitansi: initial?.kota_kwitansi ?? '',
		tanggal_kwitansi: initial?.tanggal_kwitansi ?? today,
		tanggal_lunas: initial?.tanggal_lunas ?? '',
		bendahara_pegawai_id: initial?.bendahara_pegawai_id ?? null,
		bendahara_nama: initial?.bendahara_nama ?? '',
		bendahara_nip: initial?.bendahara_nip ?? '',
		penerima_pegawai_id: initial?.penerima_pegawai_id ?? null,
		penerima_nama: initial?.penerima_nama ?? '',
		penerima_label_identitas: initial?.penerima_label_identitas ?? 'NIP',
		penerima_nomor_identitas: initial?.penerima_nomor_identitas ?? '',
		penerima_pangkat_golongan: initial?.penerima_pangkat_golongan ?? '',
		pa_label: initial?.pa_label ?? '',
		pa_nama: initial?.pa_nama ?? '',
		pa_pangkat_golongan: initial?.pa_pangkat_golongan ?? '',
		pa_nip: initial?.pa_nip ?? '',
		pptk_pegawai_id: initial?.pptk_pegawai_id ?? null,
		pptk_nama: initial?.pptk_nama ?? '',
		pptk_nip: initial?.pptk_nip ?? '',
		tampilkan_kotak_paraf_ppk: initial?.tampilkan_kotak_paraf_ppk ?? true
	});

	let initialized = $state(false);
	let submitting = $state(false);
	let formError = $state('');

	async function loadDefaults() {
		try {
			const data = await instansiService.get();
			if (!form.pa_label.trim()) form.pa_label = data.pa_label || 'Pengguna Anggaran';
			if (!form.pa_nama.trim()) form.pa_nama = data.pejabat_atas_nama || '';
			if (!form.pa_nip.trim()) form.pa_nip = data.pejabat_atas_nip || '';
			if (!form.bendahara_nama.trim()) form.bendahara_nama = data.bendahara_nama || '';
			if (!form.bendahara_nip.trim()) form.bendahara_nip = data.bendahara_nip || '';
			if (!form.pptk_nama.trim()) form.pptk_nama = data.pptk_nama || '';
			if (!form.pptk_nip.trim()) form.pptk_nip = data.pptk_nip || '';
			if (!form.kota_kwitansi.trim()) form.kota_kwitansi = data.kota || '';
			if (!form.kode_rekening.trim()) form.kode_rekening = data.kode_klasifikasi_surat || '';
		} catch {
			// Default boleh diisi manual.
		}
	}

	$effect(() => {
		if (!initialized) {
			initialized = true;
			void loadDefaults();
		}
	});

	let sisa = $derived((Number(form.jumlah_uang) || 0) - (Number(form.ppn) || 0));
	let jumlahDibayarkan = $derived(sisa - (Number(form.pph) || 0));

	function parseRincianIds(): number[] {
		return rincianIdsInput
			.split(/[,\s]+/)
			.map((v) => v.trim())
			.filter(Boolean)
			.map((v) => Number(v));
	}

	function validate(): string {
		const tahun = Number(form.tahun_anggaran);
		if (!Number.isInteger(tahun) || tahun < 1900 || tahun > 2200) {
			return 'Tahun anggaran harus 1900-2200.';
		}
		if (pakaiRincian) {
			const ids = parseRincianIds();
			if (ids.length === 0) return 'Isi minimal satu ID rincian biaya.';
			if (ids.some((id) => !Number.isInteger(id) || id <= 0)) {
				return 'ID rincian biaya harus berupa angka valid.';
			}
		}
		const jumlah = Number(form.jumlah_uang) || 0;
		const ppn = Number(form.ppn) || 0;
		const pph = Number(form.pph) || 0;
		if (jumlah < 0 || ppn < 0 || pph < 0) return 'Nominal tidak boleh negatif.';
		if (ppn > jumlah) return 'PPN tidak boleh melebihi jumlah uang.';
		if (pph > jumlah - ppn) return 'PPh tidak boleh melebihi jumlah uang - PPN.';
		return '';
	}

	async function handleSubmit(event: Event) {
		event.preventDefault();
		if (submitting) return;
		formError = validate();
		if (formError) return;
		const payload: KwitansiPayload = {
			tahun_anggaran: Number(form.tahun_anggaran),
			kode_rekening: form.kode_rekening.trim(),
			kode_sub_kegiatan: form.kode_sub_kegiatan.trim(),
			nama_sub_kegiatan: form.nama_sub_kegiatan.trim(),
			no_bku: form.no_bku.trim(),
			tanggal_bku: form.tanggal_bku,
			sudah_terima_dari: form.sudah_terima_dari.trim(),
			keperluan: form.keperluan.trim(),
			jumlah_uang: Number(form.jumlah_uang) || 0,
			ppn: Number(form.ppn) || 0,
			pph: Number(form.pph) || 0,
			kota_kwitansi: form.kota_kwitansi.trim(),
			tanggal_kwitansi: form.tanggal_kwitansi,
			tanggal_lunas: form.tanggal_lunas,
			bendahara_pegawai_id: form.bendahara_pegawai_id,
			bendahara_nama: form.bendahara_nama.trim(),
			bendahara_nip: form.bendahara_nip.trim(),
			penerima_pegawai_id: form.penerima_pegawai_id,
			penerima_nama: form.penerima_nama.trim(),
			penerima_label_identitas: form.penerima_label_identitas.trim(),
			penerima_nomor_identitas: form.penerima_nomor_identitas.trim(),
			penerima_pangkat_golongan: form.penerima_pangkat_golongan.trim() || null,
			pa_label: form.pa_label.trim(),
			pa_nama: form.pa_nama.trim(),
			pa_pangkat_golongan: form.pa_pangkat_golongan.trim() || null,
			pa_nip: form.pa_nip.trim(),
			pptk_pegawai_id: form.pptk_pegawai_id,
			pptk_nama: form.pptk_nama.trim(),
			pptk_nip: form.pptk_nip.trim(),
			tampilkan_kotak_paraf_ppk: form.tampilkan_kotak_paraf_ppk
		};
		if (pakaiRincian) payload.rincian_biaya_ids = parseRincianIds();
		submitting = true;
		formError = '';
		try {
			const saved =
				mode === 'edit' && initial
					? await kwitansiService.update(initial.id, payload)
					: await kwitansiService.create(payload);
			await onSaved?.(saved);
		} catch (err: unknown) {
			formError = err instanceof Error ? err.message : 'Gagal menyimpan kwitansi.';
		} finally {
			submitting = false;
		}
	}
</script>

<form onsubmit={handleSubmit} class="space-y-5" data-testid="kwitansi-form">
	{#if formError}
		<div class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
			{formError}
		</div>
	{/if}

	<section class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
		<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">Mode Kwitansi</h2>
		<label class="flex items-center gap-2 text-sm text-gray-700">
			<input type="checkbox" bind:checked={pakaiRincian} />
			Gabungkan dari Rincian Biaya SPPD
		</label>
		{#if pakaiRincian}
			<div class="mt-3">
				<label for="kwitansi_rincian_ids" class="mb-1 block text-sm font-medium text-gray-700">
					ID Rincian Biaya (pisahkan koma)
				</label>
				<input
					id="kwitansi_rincian_ids"
					type="text"
					bind:value={rincianIdsInput}
					placeholder="cth: 1, 2"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
				<p class="mt-1 text-xs text-gray-500">
					Jumlah uang dihitung otomatis dari total rincian biaya yang dipilih.
				</p>
			</div>
		{/if}
	</section>

	<section class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
		<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">Data Kwitansi</h2>
		<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
			<div>
				<label for="kwitansi_tahun" class="mb-1 block text-sm font-medium text-gray-700"
					>Tahun Anggaran</label
				>
				<input
					id="kwitansi_tahun"
					type="number"
					min="1900"
					max="2200"
					bind:value={form.tahun_anggaran}
					required
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label for="kwitansi_kode_rekening" class="mb-1 block text-sm font-medium text-gray-700"
					>Kode Rekening</label
				>
				<input
					id="kwitansi_kode_rekening"
					type="text"
					bind:value={form.kode_rekening}
					maxlength="100"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label for="kwitansi_kode_sub" class="mb-1 block text-sm font-medium text-gray-700"
					>Kode Sub Kegiatan</label
				>
				<input
					id="kwitansi_kode_sub"
					type="text"
					bind:value={form.kode_sub_kegiatan}
					maxlength="100"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label for="kwitansi_nama_sub" class="mb-1 block text-sm font-medium text-gray-700"
					>Nama Sub Kegiatan</label
				>
				<input
					id="kwitansi_nama_sub"
					type="text"
					bind:value={form.nama_sub_kegiatan}
					maxlength="500"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label for="kwitansi_no_bku" class="mb-1 block text-sm font-medium text-gray-700"
					>No. BKU</label
				>
				<input
					id="kwitansi_no_bku"
					type="text"
					bind:value={form.no_bku}
					maxlength="200"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label for="kwitansi_tanggal_bku" class="mb-1 block text-sm font-medium text-gray-700"
					>Tanggal BKU</label
				>
				<input
					id="kwitansi_tanggal_bku"
					type="date"
					bind:value={form.tanggal_bku}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div class="sm:col-span-2">
				<label for="kwitansi_sudah_terima" class="mb-1 block text-sm font-medium text-gray-700"
					>Sudah Terima Dari</label
				>
				<textarea
					id="kwitansi_sudah_terima"
					bind:value={form.sudah_terima_dari}
					rows="2"
					maxlength="500"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"></textarea>
			</div>
			<div class="sm:col-span-2">
				<label for="kwitansi_keperluan" class="mb-1 block text-sm font-medium text-gray-700"
					>Keperluan</label
				>
				<textarea
					id="kwitansi_keperluan"
					bind:value={form.keperluan}
					rows="3"
					maxlength="5000"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"></textarea>
			</div>
			<div>
				<label for="kwitansi_jumlah_uang" class="mb-1 block text-sm font-medium text-gray-700"
					>Jumlah Uang</label
				>
				<input
					id="kwitansi_jumlah_uang"
					type="number"
					min="0"
					bind:value={form.jumlah_uang}
					disabled={pakaiRincian}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm disabled:bg-gray-100"
				/>
			</div>
			<div>
				<label for="kwitansi_ppn" class="mb-1 block text-sm font-medium text-gray-700">PPN</label>
				<input
					id="kwitansi_ppn"
					type="number"
					min="0"
					bind:value={form.ppn}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label for="kwitansi_pph" class="mb-1 block text-sm font-medium text-gray-700">PPh</label>
				<input
					id="kwitansi_pph"
					type="number"
					min="0"
					bind:value={form.pph}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div class="flex flex-col justify-end text-sm text-gray-600">
				<span>Sisa: Rp {new Intl.NumberFormat('id-ID').format(sisa)}</span>
				<span>Jumlah Dibayarkan: Rp {new Intl.NumberFormat('id-ID').format(jumlahDibayarkan)}</span>
			</div>
			<div>
				<label for="kwitansi_kota" class="mb-1 block text-sm font-medium text-gray-700"
					>Kota Kwitansi</label
				>
				<input
					id="kwitansi_kota"
					type="text"
					bind:value={form.kota_kwitansi}
					maxlength="200"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label for="kwitansi_tanggal" class="mb-1 block text-sm font-medium text-gray-700"
					>Tanggal Kwitansi</label
				>
				<input
					id="kwitansi_tanggal"
					type="date"
					bind:value={form.tanggal_kwitansi}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label for="kwitansi_tanggal_lunas" class="mb-1 block text-sm font-medium text-gray-700"
					>Tanggal Lunas</label
				>
				<input
					id="kwitansi_tanggal_lunas"
					type="date"
					bind:value={form.tanggal_lunas}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div class="flex items-center sm:col-span-2">
				<label class="flex items-center gap-2 text-sm text-gray-700">
					<input type="checkbox" bind:checked={form.tampilkan_kotak_paraf_ppk} />
					Tampilkan kotak paraf PPK-SKPD
				</label>
			</div>
		</div>
	</section>

	<section class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
		<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
			Penandatangan &amp; Penerima
		</h2>
		<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
			<div>
				<label for="kwitansi_bendahara_nama" class="mb-1 block text-sm font-medium text-gray-700"
					>Bendahara Nama</label
				>
				<input
					id="kwitansi_bendahara_nama"
					type="text"
					bind:value={form.bendahara_nama}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label for="kwitansi_bendahara_nip" class="mb-1 block text-sm font-medium text-gray-700"
					>Bendahara NIP</label
				>
				<input
					id="kwitansi_bendahara_nip"
					type="text"
					bind:value={form.bendahara_nip}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label for="kwitansi_penerima_nama" class="mb-1 block text-sm font-medium text-gray-700"
					>Penerima Nama</label
				>
				<input
					id="kwitansi_penerima_nama"
					type="text"
					bind:value={form.penerima_nama}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label for="kwitansi_penerima_label" class="mb-1 block text-sm font-medium text-gray-700"
					>Label Identitas Penerima</label
				>
				<input
					id="kwitansi_penerima_label"
					type="text"
					bind:value={form.penerima_label_identitas}
					maxlength="100"
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label for="kwitansi_penerima_nomor" class="mb-1 block text-sm font-medium text-gray-700"
					>Nomor Identitas Penerima</label
				>
				<input
					id="kwitansi_penerima_nomor"
					type="text"
					bind:value={form.penerima_nomor_identitas}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label for="kwitansi_penerima_pangkat" class="mb-1 block text-sm font-medium text-gray-700"
					>Pangkat/Golongan Penerima</label
				>
				<input
					id="kwitansi_penerima_pangkat"
					type="text"
					bind:value={form.penerima_pangkat_golongan}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label for="kwitansi_pa_label" class="mb-1 block text-sm font-medium text-gray-700"
					>Label PA</label
				>
				<input
					id="kwitansi_pa_label"
					type="text"
					bind:value={form.pa_label}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label for="kwitansi_pa_nama" class="mb-1 block text-sm font-medium text-gray-700"
					>Nama PA</label
				>
				<input
					id="kwitansi_pa_nama"
					type="text"
					bind:value={form.pa_nama}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label for="kwitansi_pa_pangkat" class="mb-1 block text-sm font-medium text-gray-700"
					>Pangkat PA</label
				>
				<input
					id="kwitansi_pa_pangkat"
					type="text"
					bind:value={form.pa_pangkat_golongan}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label for="kwitansi_pa_nip" class="mb-1 block text-sm font-medium text-gray-700"
					>NIP PA</label
				>
				<input
					id="kwitansi_pa_nip"
					type="text"
					bind:value={form.pa_nip}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label for="kwitansi_pptk_nama" class="mb-1 block text-sm font-medium text-gray-700"
					>PPTK Nama</label
				>
				<input
					id="kwitansi_pptk_nama"
					type="text"
					bind:value={form.pptk_nama}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
			<div>
				<label for="kwitansi_pptk_nip" class="mb-1 block text-sm font-medium text-gray-700"
					>PPTK NIP</label
				>
				<input
					id="kwitansi_pptk_nip"
					type="text"
					bind:value={form.pptk_nip}
					class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
				/>
			</div>
		</div>
	</section>

	<div class="flex justify-end gap-3">
		<button
			type="submit"
			disabled={submitting}
			class="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
		>
			{submitting ? 'Menyimpan...' : mode === 'edit' ? 'Simpan Perubahan' : 'Simpan Kwitansi'}
		</button>
	</div>
</form>

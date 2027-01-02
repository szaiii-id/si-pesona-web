<script lang="ts">
	import { goto } from '$app/navigation';
	import type { PageData } from './$types';
	import { pengajuanCutiService } from '$lib/services/pengajuanCutiService';
	import type { DataTambahan, LampiranFileInput, SatuanDurasi } from '$lib/types/cuti_form';
	import DynamicCutiForm from '$lib/components/cuti/DynamicCutiForm.svelte';
	import DateRangeCalendar from '$lib/components/cuti/DateRangeCalendar.svelte';
	import NomorSuratFields from '$lib/components/cuti/NomorSuratFields.svelte';
	import { parseLocalDate } from '$lib/utils/tanggal';
	import { parseTahunSurat } from '$lib/utils/nomorSurat';
	import { cutiKodeKlasifikasiDefault } from '$lib/utils/kodeKlasifikasi';
	import { user } from '$lib/stores/authStore';

	let { data }: { data: PageData } = $props();

	let form = $state({
		jenis_cuti_id: data.cuti.jenis_cuti_id,
		alasan: data.cuti.alasan,
		tanggal_mulai: data.cuti.tanggal_mulai,
		tanggal_selesai: data.cuti.tanggal_selesai,
		alamat_selama_cuti: data.cuti.alamat_selama_cuti,
		telepon_selama_cuti: data.cuti.telepon_selama_cuti,
		kode_klasifikasi_surat: data.cuti.kode_klasifikasi_surat || '',
		nomor_surat_keluar: data.cuti.nomor_surat_keluar || '',
		tahun_surat: String(data.cuti.tahun_surat || new Date().getFullYear()),
		tanggal_surat: data.cuti.tanggal_surat,
		alasan_audit: data.cuti.alasan_audit ?? '',
		tanpa_paraf_hierarki: data.cuti.tanpa_paraf_hierarki ?? false
	});

	let namaInstansi = data.cuti.nama_instansi || '';

	function digitsOnly(value: string | undefined | null): string {
		return (value ?? '').replace(/\D/g, '');
	}

	const isPegawaiPimpinan = $derived.by(() => {
		const nipPegawai = digitsOnly(data.cuti.nip);
		const nipPejabatAtas = digitsOnly(data.instansi?.pejabat_atas_nip ?? '');
		return nipPegawai !== '' && nipPejabatAtas !== '' && nipPegawai === nipPejabatAtas;
	});
	const tanpaParafEfektif = $derived(form.tanpa_paraf_hierarki || isPegawaiPimpinan);
	const todayIso = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Makassar' });
	const isBackdateCuti = $derived(Boolean(form.tanggal_surat && form.tanggal_surat < todayIso));
	const isOperator = $derived($user?.role === 'admin' || $user?.role === 'operator');
	const initialJenisCutiID = data.cuti.jenis_cuti_id;
	let kodeKlasifikasiTouched = $state(false);

	$effect(() => {
		if (form.jenis_cuti_id === initialJenisCutiID || kodeKlasifikasiTouched) return;
		const jenis = data.jenisCutiList.find((jc) => jc.id === form.jenis_cuti_id);
		const mapped = cutiKodeKlasifikasiDefault(jenis ?? null);
		if (mapped) {
			form.kode_klasifikasi_surat = mapped;
		}
	});

	let dataTambahan = $state<DataTambahan>({ ...(data.cuti.data_tambahan ?? {}) });
	let lampiranFiles = $state<LampiranFileInput[]>([]);

	let isSubmitting = $state(false);
	let submitIntent = $state<'save' | 'publish'>('save');
	let errorMessage = $state<string | null>(null);
	let activeSatuanDurasi = $state<SatuanDurasi | ''>('');
	let holidayRefreshKey = $state(0);
	let fieldErrors = $state<{ tanggal_mulai?: string; tanggal_selesai?: string }>({});

	let jenisCutiNama = $derived(
		data.jenisCutiList.find((jc) => jc.id === form.jenis_cuti_id)?.nama ?? ''
	);

	function clearDateErrors() {
		if (fieldErrors.tanggal_mulai || fieldErrors.tanggal_selesai) {
			fieldErrors = {};
		}
	}

	function validateDates(): boolean {
		const errors: { tanggal_mulai?: string; tanggal_selesai?: string } = {};
		if (!form.tanggal_mulai) {
			errors.tanggal_mulai = 'Tanggal mulai wajib diisi.';
		} else if (!parseLocalDate(form.tanggal_mulai)) {
			errors.tanggal_mulai = 'Format tanggal mulai tidak valid.';
		}
		if (!form.tanggal_selesai) {
			errors.tanggal_selesai = 'Tanggal selesai wajib diisi.';
		} else if (!parseLocalDate(form.tanggal_selesai)) {
			errors.tanggal_selesai = 'Format tanggal selesai tidak valid.';
		} else if (form.tanggal_mulai && form.tanggal_selesai < form.tanggal_mulai) {
			errors.tanggal_selesai = 'Tanggal selesai tidak boleh sebelum tanggal mulai.';
		}
		fieldErrors = errors;
		return Object.keys(errors).length === 0;
	}

	function applyServerError(message: string) {
		if (/tanggal mulai/i.test(message)) {
			fieldErrors = { tanggal_mulai: message };
		} else if (/tanggal selesai/i.test(message)) {
			fieldErrors = { tanggal_selesai: message };
		} else {
			errorMessage = message;
		}
	}

	async function handleSubmit(e: Event) {
		e.preventDefault();
		if (isSubmitting) return;
		const intent = submitIntent;

		errorMessage = null;
		if (!validateDates()) return;
		if (isBackdateCuti && !form.alasan_audit.trim()) {
			errorMessage = 'Backdate wajib mengisi catatan internal.';
			return;
		}
		const tahunSurat = parseTahunSurat(form.tahun_surat);
		if (tahunSurat === null) {
			errorMessage = 'Tahun surat wajib diisi (1900-2200).';
			return;
		}

		isSubmitting = true;

		try {
			let result = await pengajuanCutiService.update(
				data.cuti.id,
				{
					jenis_cuti_id: form.jenis_cuti_id,
					alasan: form.alasan,
					tanggal_mulai: form.tanggal_mulai,
					tanggal_selesai: form.tanggal_selesai,
					alamat_selama_cuti: form.alamat_selama_cuti,
					telepon_selama_cuti: form.telepon_selama_cuti,
					kode_klasifikasi_surat: form.kode_klasifikasi_surat.trim(),
					nomor_surat_keluar: '',
					tahun_surat: tahunSurat,
					tanggal_surat: form.tanggal_surat,
					tanggal_libur: data.cuti.tanggal_libur,
					alasan_audit: form.alasan_audit.trim(),
					data_tambahan: dataTambahan,
					tanpa_paraf_hierarki: tanpaParafEfektif
				},
				lampiranFiles
			);
			if (intent === 'publish' && isOperator) {
				const nomor =
					window.prompt('Nomor urut manual (kosongkan untuk otomatis):', '')?.trim() ?? '';
				try {
					result = await pengajuanCutiService.publish(result.id, {
						nomor_urut: nomor || undefined,
						alasan_audit: form.alasan_audit.trim()
					});
				} catch (publishErr: any) {
					errorMessage = `Draft tersimpan, tetapi gagal diterbitkan: ${
						publishErr?.message || 'kesalahan tidak diketahui'
					}`;
					return;
				}
			}

			goto(`/cuti/${result.id}`);
		} catch (err: any) {
			applyServerError(err.message || 'Gagal menyimpan perubahan.');
		} finally {
			submitIntent = 'save';
			isSubmitting = false;
		}
	}
</script>

<div class="mx-auto max-w-4xl p-4 md:p-6">
	<!-- Header -->
	<div class="mb-6">
		<a
			href={`/cuti/${data.cuti.id}`}
			class="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
		>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				class="h-4 w-4"
				fill="none"
				viewBox="0 0 24 24"
				stroke="currentColor"
				stroke-width="2"
			>
				<path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
			</svg>
			Kembali ke Detail
		</a>
		<h1 class="mt-2 text-2xl font-bold text-gray-800">Edit Pengajuan Cuti</h1>
		<p class="mt-1 text-sm text-gray-500">
			{data.cuti.nama_pegawai} — {data.cuti.nip}
		</p>
	</div>

	{#if errorMessage}
		<div class="mb-6 rounded-r-md border-l-4 border-red-500 bg-red-50 p-4">
			<p class="text-sm text-red-700">{errorMessage}</p>
		</div>
	{/if}

	<form onsubmit={handleSubmit} class="space-y-4">
		<!-- Data Cuti -->
		<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">Data Cuti</h2>

			<div class="space-y-4">
				<div>
					<label for="jenis_cuti_id" class="mb-1 block text-sm font-medium text-gray-700">
						Jenis Cuti <span class="text-red-500">*</span>
					</label>
					<select
						id="jenis_cuti_id"
						bind:value={form.jenis_cuti_id}
						required
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
					>
						{#each data.jenisCutiList as jc}
							<option value={jc.id}>{jc.nama}</option>
						{/each}
					</select>
				</div>

				<div>
					<label for="alasan" class="mb-1 block text-sm font-medium text-gray-700">
						Alasan Cuti <span class="text-red-500">*</span>
					</label>
					<textarea
						id="alasan"
						bind:value={form.alasan}
						required
						rows="3"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
					></textarea>
				</div>

				<div>
					<DateRangeCalendar
						bind:start={form.tanggal_mulai}
						bind:end={form.tanggal_selesai}
						mode="edit"
						satuanDurasi={activeSatuanDurasi}
						refreshKey={holidayRefreshKey}
						startError={fieldErrors.tanggal_mulai}
						endError={fieldErrors.tanggal_selesai}
						onChange={clearDateErrors}
					/>
				</div>
			</div>
		</div>

		<DynamicCutiForm
			jenisCutiId={form.jenis_cuti_id}
			{jenisCutiNama}
			tanggalMulai={form.tanggal_mulai}
			tanggalSelesai={form.tanggal_selesai}
			bind:dataTambahan
			bind:lampiranFiles
			existingLampiran={data.cuti.lampiran ?? []}
			onSchemaLoaded={(schema) => (activeSatuanDurasi = schema?.satuan_durasi ?? '')}
			onHolidaysSynced={() => (holidayRefreshKey += 1)}
		/>

		<!-- Alamat Selama Cuti -->
		<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">Selama Cuti</h2>

			<div class="space-y-4">
				<div>
					<label for="alamat" class="mb-1 block text-sm font-medium text-gray-700">
						Alamat Selama Cuti <span class="text-red-500">*</span>
					</label>
					<textarea
						id="alamat"
						bind:value={form.alamat_selama_cuti}
						required
						rows="2"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
					></textarea>
				</div>

				<div>
					<label for="telepon" class="mb-1 block text-sm font-medium text-gray-700">
						Telepon Selama Cuti <span class="text-red-500">*</span>
					</label>
					<input
						id="telepon"
						type="text"
						bind:value={form.telepon_selama_cuti}
						required
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
					/>
				</div>
			</div>
		</div>

		<!-- Surat -->
		{#if isBackdateCuti}
			<div class="rounded-xl border border-amber-200 bg-amber-50 p-4">
				<p class="mb-2 text-sm text-amber-800">
					Backdate — wajib catatan internal; penerbitan khusus Admin.
				</p>
				<textarea
					bind:value={form.alasan_audit}
					rows="2"
					maxlength="2000"
					placeholder="Catatan internal (tidak tercetak)"
					class="w-full rounded-lg border border-amber-200 px-3 py-2 text-sm"></textarea>
			</div>
		{/if}
		<NomorSuratFields
			bind:kode_klasifikasi_surat={form.kode_klasifikasi_surat}
			bind:tahun_surat={form.tahun_surat}
			nama_instansi={namaInstansi}
			bind:tanggal_surat={form.tanggal_surat}
			onKodeChange={() => (kodeKlasifikasiTouched = true)}
		/>

		<!-- Paraf & penandatangan -->
		<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<h2 class="mb-2 text-sm font-semibold tracking-wider text-gray-400 uppercase">
				Paraf &amp; Penandatangan
			</h2>
			<label class="flex items-start gap-2 text-sm text-gray-700">
				<input
					id="cuti_tanpa_paraf"
					type="checkbox"
					checked={tanpaParafEfektif}
					disabled={isPegawaiPimpinan}
					onchange={(event) =>
						(form.tanpa_paraf_hierarki = (event.currentTarget as HTMLInputElement).checked)}
					class="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
				/>
				<span>
					Sembunyikan paraf jabatan
					<span class="mt-1 block text-xs text-gray-500">
						{#if isPegawaiPimpinan}
							Pegawai yang dibuatkan surat cuti adalah pimpinan/pejabat atas, sehingga tabel paraf
							otomatis disembunyikan. Tanda tangan tetap pimpinan.
						{:else}
							Paraf jabatan tetap ditampilkan meskipun cuti diajukan oleh pimpinan untuk pegawai
							lain.
						{/if}
					</span>
				</span>
			</label>
		</div>

		<!-- Aksi -->
		<div class="flex flex-wrap justify-end gap-3">
			<a
				href={`/cuti/${data.cuti.id}`}
				class="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200"
			>
				Batal
			</a>
			<button
				type="submit"
				onclick={() => (submitIntent = 'save')}
				disabled={isSubmitting}
				class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
			>
				{isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
			</button>
			{#if isOperator}
				<button
					type="submit"
					onclick={() => (submitIntent = 'publish')}
					disabled={isSubmitting}
					class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
				>
					{isSubmitting ? 'Memproses...' : 'Simpan & Terbitkan'}
				</button>
			{/if}
		</div>
	</form>
</div>

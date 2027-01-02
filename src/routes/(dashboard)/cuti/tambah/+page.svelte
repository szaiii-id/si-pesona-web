<script lang="ts">
	import { goto } from '$app/navigation';
	import type { PageData } from './$types';
	import { pengajuanCutiService } from '$lib/services/pengajuanCutiService';
	import { pegawaiService } from '$lib/services/pegawaiService';
	import type { Pegawai } from '$lib/types/pegawai';
	import type { DataTambahan, LampiranFileInput, SatuanDurasi } from '$lib/types/cuti_form';
	import DynamicCutiForm from '$lib/components/cuti/DynamicCutiForm.svelte';
	import DateRangeCalendar from '$lib/components/cuti/DateRangeCalendar.svelte';
	import NomorSuratFields from '$lib/components/cuti/NomorSuratFields.svelte';
	import { user } from '$lib/stores/authStore';
	import { parseLocalDate, tanggalHariIni } from '$lib/utils/tanggal';
	import { parseTahunSurat } from '$lib/utils/nomorSurat';
	import { cutiKodeKlasifikasiDefault } from '$lib/utils/kodeKlasifikasi';

	let { data }: { data: PageData } = $props();

	// ==========================================
	// ✅ CEK ROLE — admin bisa pilih siapa saja
	// ==========================================
	let isAdmin = $derived($user?.role === 'admin');
	let userPegawaiID = $derived($user?.pegawai_id ?? 0);
	let userNama = $derived($user?.nama ?? '-');
	let userNIP = $derived($user?.nip ?? '-');

	const todayIso = tanggalHariIni();
	const currentYear = String(new Date().getFullYear());
	let namaInstansi = $derived((data.instansi?.kode_instansi_surat ?? '').trim().toUpperCase());

	let form = $state({
		pegawai_id: 0,
		jenis_cuti_id: 0,
		alasan: '',
		tanggal_mulai: todayIso,
		tanggal_selesai: todayIso,
		alamat_selama_cuti: '',
		telepon_selama_cuti: '',
		kode_klasifikasi_surat: data.instansi?.kode_klasifikasi_surat ?? '',
		nomor_surat_keluar: '',
		tahun_surat: currentYear,
		tanggal_surat: todayIso,
		alasan_audit: '',
		tanpa_paraf_hierarki: false
	});

	const isBackdateCuti = $derived(Boolean(form.tanggal_surat && form.tanggal_surat < todayIso));
	const isOperator = $derived($user?.role === 'admin' || $user?.role === 'operator');
	let kodeKlasifikasiTouched = $state(false);

	$effect(() => {
		const jenis = data.jenisCutiList.find((jc) => jc.id === form.jenis_cuti_id);
		if (!jenis || kodeKlasifikasiTouched) return;
		const mapped = cutiKodeKlasifikasiDefault(jenis);
		if (mapped) {
			form.kode_klasifikasi_surat = mapped;
		}
	});

	let activeSatuanDurasi = $state<SatuanDurasi | ''>('');
	let holidayRefreshKey = $state(0);
	let fieldErrors = $state<{ tanggal_mulai?: string; tanggal_selesai?: string }>({});

	// ✅ Auto-set pegawai_id kalau bukan admin
	$effect(() => {
		if (!isAdmin && userPegawaiID > 0) {
			form.pegawai_id = userPegawaiID;
		}
	});

	let dataTambahan = $state<DataTambahan>({});
	let lampiranFiles = $state<LampiranFileInput[]>([]);

	let isSubmitting = $state(false);
	let submitIntent = $state<'save' | 'publish'>('save');
	let savedId = $state<number | null>(null);
	let errorMessage = $state<string | null>(null);

	let jenisCutiNama = $derived(
		data.jenisCutiList.find((jc) => jc.id === form.jenis_cuti_id)?.nama ?? ''
	);

	// ==========================================
	// SEARCH PEGAWAI — SERVER-SIDE (admin only)
	// ==========================================
	let pegawaiSearch = $state('');
	let pegawaiDropdownOpen = $state(false);
	let pegawaiResults = $state<Pegawai[]>(data.pegawaiList ?? []);
	let isSearchingPegawai = $state(false);

	let selectedPegawai = $state<Pegawai | null>(null);

	function digitsOnly(value: string | undefined | null): string {
		return (value ?? '').replace(/\D/g, '');
	}

	const isPegawaiPimpinan = $derived.by(() => {
		const nipPegawai = digitsOnly(isAdmin ? (selectedPegawai?.nip ?? '') : userNIP);
		const nipPejabatAtas = digitsOnly(data.instansi?.pejabat_atas_nip ?? '');
		return nipPegawai !== '' && nipPejabatAtas !== '' && nipPegawai === nipPejabatAtas;
	});
	const tanpaParafEfektif = $derived(form.tanpa_paraf_hierarki || isPegawaiPimpinan);

	// Debounce search
	let debounceTimer: ReturnType<typeof setTimeout>;

	async function searchPegawai(q: string) {
		isSearchingPegawai = true;
		try {
			const res = await pegawaiService.getAll(q, 1, 50);
			pegawaiResults = res.data ?? [];
		} catch {
			pegawaiResults = [];
		} finally {
			isSearchingPegawai = false;
		}
	}

	$effect(() => {
		// ✅ Hanya fetch kalau admin
		if (!isAdmin) return;

		const q = pegawaiSearch.trim();

		clearTimeout(debounceTimer);
		debounceTimer = setTimeout(() => {
			searchPegawai(q);
		}, 300);

		return () => clearTimeout(debounceTimer);
	});

	function selectPegawai(p: Pegawai) {
		form.pegawai_id = p.id;
		selectedPegawai = p;
		pegawaiSearch = '';
		pegawaiDropdownOpen = false;
	}

	function clearPegawai() {
		form.pegawai_id = 0;
		selectedPegawai = null;
	}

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
			const updatePayload = {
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
				tanggal_libur: [],
				alasan_audit: form.alasan_audit.trim(),
				data_tambahan: dataTambahan,
				tanpa_paraf_hierarki: tanpaParafEfektif
			};
			let result =
				savedId === null
					? await pengajuanCutiService.create(
							{
								...updatePayload,
								pegawai_id: form.pegawai_id
							},
							lampiranFiles
						)
					: await pengajuanCutiService.update(savedId, updatePayload, lampiranFiles);
			savedId = result.id;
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
			applyServerError(err.message || 'Gagal menyimpan pengajuan cuti.');
		} finally {
			submitIntent = 'save';
			isSubmitting = false;
		}
	}
</script>

<div class="mx-auto max-w-4xl p-4 md:p-6">
	<!-- Header -->
	<div class="mb-6">
		<a href="/cuti" class="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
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
			Kembali ke Daftar Cuti
		</a>
		<h1 class="mt-2 text-2xl font-bold text-gray-800">Tambah Pengajuan Cuti</h1>
		<p class="mt-1 text-sm text-gray-500">Isi data pengajuan cuti pegawai</p>
	</div>

	{#if errorMessage}
		<div class="mb-6 rounded-r-md border-l-4 border-red-500 bg-red-50 p-4">
			<p class="text-sm text-red-700">{errorMessage}</p>
		</div>
	{/if}

	<form onsubmit={handleSubmit} class="space-y-4">
		<!-- ============================================ -->
		<!-- DATA PEGAWAI — Conditional by Role -->
		<!-- ============================================ -->
		<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">
				Data Pegawai
			</h2>

			{#if isAdmin}
				<!-- ✅ ADMIN: Dropdown pilih pegawai -->
				{#if selectedPegawai}
					<div
						class="flex items-center justify-between rounded-lg border border-blue-100 bg-blue-50 p-3"
					>
						<div>
							<p class="text-sm font-medium text-gray-800">{selectedPegawai.nama}</p>
							<p class="font-mono text-xs text-gray-500">{selectedPegawai.nip}</p>
						</div>
						<button
							type="button"
							onclick={clearPegawai}
							class="text-xs font-medium text-blue-700 hover:text-blue-900"
						>
							Ganti
						</button>
					</div>
				{:else}
					<div class="relative">
						<input
							type="text"
							bind:value={pegawaiSearch}
							onfocus={() => (pegawaiDropdownOpen = true)}
							placeholder="Ketik nama atau NIP pegawai..."
							class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
						/>

						{#if pegawaiDropdownOpen}
							<div
								class="absolute z-10 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg"
							>
								{#if isSearchingPegawai}
									<div class="px-3 py-2 text-sm text-gray-400">Mencari...</div>
								{:else if pegawaiResults.length === 0}
									<div class="px-3 py-2 text-sm text-gray-400">Tidak ada pegawai yang cocok.</div>
								{:else}
									{#each pegawaiResults as p (p.id)}
										<button
											type="button"
											onclick={() => selectPegawai(p)}
											class="w-full border-b border-gray-50 px-3 py-2 text-left last:border-b-0 hover:bg-gray-50"
										>
											<p class="text-sm font-medium text-gray-800">{p.nama}</p>
											<p class="font-mono text-xs text-gray-500">{p.nip}</p>
										</button>
									{/each}
								{/if}
							</div>
						{/if}
					</div>
					<p class="mt-1 text-xs text-gray-500">Ketik untuk mencari dari seluruh pegawai.</p>
				{/if}
			{:else}
				<!-- ✅ NON-ADMIN: Tampilkan diri sendiri (read-only) -->
				<div
					class="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 p-3"
				>
					<div>
						<p class="text-sm font-medium text-gray-800">{userNama}</p>
						<p class="font-mono text-xs text-gray-500">{userNIP}</p>
					</div>
					<span class="text-xs text-gray-500 italic">Otomatis</span>
				</div>
				<p class="mt-1 text-xs text-gray-500">
					Anda hanya bisa mengajukan cuti untuk diri sendiri.
				</p>
			{/if}
		</div>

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
						<option value={0} disabled>Pilih jenis cuti</option>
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
						placeholder="cth: Kepentingan keluarga"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
					></textarea>
				</div>

				<div>
					<DateRangeCalendar
						bind:start={form.tanggal_mulai}
						bind:end={form.tanggal_selesai}
						mode="add"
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
			onSchemaLoaded={(schema) => (activeSatuanDurasi = schema?.satuan_durasi ?? '')}
			onHolidaysSynced={() => (holidayRefreshKey += 1)}
		/>

		<!-- Selama Cuti -->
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
						placeholder="cth: Jl. Ahmad Yani KM 5, Banjarmasin"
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
						placeholder="cth: 081234567890"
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
				href="/cuti"
				class="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200"
			>
				Batal
			</a>
			<button
				type="submit"
				onclick={() => (submitIntent = 'save')}
				disabled={isSubmitting || !form.pegawai_id || !form.jenis_cuti_id}
				class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
			>
				{isSubmitting ? 'Menyimpan...' : 'Simpan Pengajuan'}
			</button>
			{#if isOperator}
				<button
					type="submit"
					onclick={() => (submitIntent = 'publish')}
					disabled={isSubmitting || !form.pegawai_id || !form.jenis_cuti_id}
					class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
				>
					{isSubmitting ? 'Memproses...' : 'Simpan & Terbitkan'}
				</button>
			{/if}
		</div>
	</form>
</div>

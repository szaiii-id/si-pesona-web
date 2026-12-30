<script lang="ts">
	import { goto } from '$app/navigation';
	import type { PageData } from './$types';
	import { pengajuanCutiService } from '$lib/services/pengajuanCutiService';

	let { data }: { data: PageData } = $props();

	let form = $state({
		jenis_cuti_id: data.cuti.jenis_cuti_id,
		alasan: data.cuti.alasan,
		tanggal_mulai: data.cuti.tanggal_mulai,
		tanggal_selesai: data.cuti.tanggal_selesai,
		alamat_selama_cuti: data.cuti.alamat_selama_cuti,
		telepon_selama_cuti: data.cuti.telepon_selama_cuti,
		nomor_urut_surat: data.cuti.nomor_urut_surat || '',
		tanggal_surat: data.cuti.tanggal_surat
	});

	let isSubmitting = $state(false);
	let errorMessage = $state<string | null>(null);

	// Hitung jumlah hari kalender (simple)
	let jumlahHariKalender = $derived.by(() => {
		if (!form.tanggal_mulai || !form.tanggal_selesai) return 0;
		const mulai = new Date(form.tanggal_mulai);
		const selesai = new Date(form.tanggal_selesai);
		const diff = Math.ceil((selesai.getTime() - mulai.getTime()) / (1000 * 60 * 60 * 24)) + 1;
		return diff > 0 ? diff : 0;
	});

	async function handleSubmit(e: Event) {
		e.preventDefault();
		if (isSubmitting) return;

		isSubmitting = true;
		errorMessage = null;

		try {
			await pengajuanCutiService.update(data.cuti.id, {
				jenis_cuti_id: form.jenis_cuti_id,
				alasan: form.alasan,
				tanggal_mulai: form.tanggal_mulai,
				tanggal_selesai: form.tanggal_selesai,
				alamat_selama_cuti: form.alamat_selama_cuti,
				telepon_selama_cuti: form.telepon_selama_cuti,
				nomor_urut_surat: form.nomor_urut_surat,
				tanggal_surat: form.tanggal_surat,
				tanggal_libur: data.cuti.tanggal_libur // tetap
			});

			goto(`/cuti/${data.cuti.id}`);
		} catch (err: any) {
			errorMessage = err.message || 'Gagal menyimpan perubahan.';
		} finally {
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

				<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
					<div>
						<label for="tanggal_mulai" class="mb-1 block text-sm font-medium text-gray-700">
							Tanggal Mulai <span class="text-red-500">*</span>
						</label>
						<input
							id="tanggal_mulai"
							type="date"
							bind:value={form.tanggal_mulai}
							required
							class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
						/>
					</div>
					<div>
						<label for="tanggal_selesai" class="mb-1 block text-sm font-medium text-gray-700">
							Tanggal Selesai <span class="text-red-500">*</span>
						</label>
						<input
							id="tanggal_selesai"
							type="date"
							bind:value={form.tanggal_selesai}
							required
							class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
						/>
					</div>
				</div>

				<div class="rounded-lg border border-blue-100 bg-blue-50 p-3">
					<p class="text-sm text-blue-700">
						Total hari kalender: <strong>{jumlahHariKalender} hari</strong>
					</p>
					<p class="mt-1 text-xs text-blue-600">
						Jumlah hari kerja final akan dihitung ulang oleh sistem (mengurangi weekend & libur).
					</p>
				</div>
			</div>
		</div>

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
		<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
			<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">Surat</h2>

			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<div>
					<label for="nomor_urut" class="mb-1 block text-sm font-medium text-gray-700">
						Nomor Urut Surat
					</label>
					<input
						id="nomor_urut"
						type="text"
						bind:value={form.nomor_urut_surat}
						placeholder="cth: 1893"
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
					/>
				</div>
				<div>
					<label for="tanggal_surat" class="mb-1 block text-sm font-medium text-gray-700">
						Tanggal Surat <span class="text-red-500">*</span>
					</label>
					<input
						id="tanggal_surat"
						type="date"
						bind:value={form.tanggal_surat}
						required
						class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
					/>
				</div>
			</div>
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
				disabled={isSubmitting}
				class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
			>
				{isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
			</button>
		</div>
	</form>
</div>

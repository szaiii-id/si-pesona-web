<script lang="ts">
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	function formatTanggal(tgl: string): string {
		if (!tgl) return '-';
		const d = new Date(tgl);
		return d.toLocaleDateString('id-ID', {
			day: 'numeric',
			month: 'short',
			year: 'numeric'
		});
	}
</script>

<div class="mx-auto max-w-6xl p-4 md:p-6">
	<!-- Header -->
	<div class="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
		<div>
			<h1 class="text-2xl font-bold text-gray-800">Daftar Pengajuan Cuti</h1>
			<p class="mt-1 text-sm text-gray-500">Kelola pengajuan cuti pegawai</p>
		</div>
		<a
			href="/cuti/tambah"
			class="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
		>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				class="h-4 w-4"
				fill="none"
				viewBox="0 0 24 24"
				stroke="currentColor"
				stroke-width="2"
			>
				<path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
			</svg>
			Tambah Pengajuan
		</a>
	</div>

	<!-- Error -->
	{#if data.error}
		<div class="mb-4 rounded-r-md border-l-4 border-red-500 bg-red-50 p-4">
			<p class="text-sm text-red-700">{data.error}</p>
		</div>
	{/if}

	<!-- Filter -->
	<div class="mb-4 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
		<form method="GET" class="grid grid-cols-1 gap-3 md:grid-cols-4">
			<input
				type="text"
				name="search"
				value={data.filter.search}
				placeholder="Cari nama / NIP..."
				class="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			/>

			<select
				name="jenis_cuti_id"
				value={data.filter.jenisCutiId || ''}
				class="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			>
				<option value="">Semua Jenis Cuti</option>
				{#each data.jenisCutiList as jc}
					<option value={jc.id}>{jc.nama}</option>
				{/each}
			</select>

			<select
				name="status"
				value={data.filter.status}
				class="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			>
				<option value="">Semua Status</option>
				<option value="aktif">Aktif</option>
				<option value="selesai">Selesai</option>
				<option value="batal">Batal</option>
			</select>

			<button
				type="submit"
				class="rounded-lg bg-gray-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-900"
			>
				Terapkan Filter
			</button>
		</form>
	</div>

	<!-- List -->
	{#if data.cutiList.data.length === 0}
		<div class="rounded-xl border border-gray-100 bg-white p-12 text-center shadow-sm">
			<svg
				xmlns="http://www.w3.org/2000/svg"
				class="mx-auto mb-3 h-12 w-12 text-gray-300"
				fill="none"
				viewBox="0 0 24 24"
				stroke="currentColor"
				stroke-width="2"
			>
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
				/>
			</svg>
			<p class="text-gray-500">Belum ada data pengajuan cuti.</p>
			<a
				href="/cuti/tambah"
				class="mt-3 inline-block text-sm font-medium text-blue-600 hover:text-blue-800"
			>
				+ Tambah pengajuan baru
			</a>
		</div>
	{:else}
		<div class="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
			<div class="overflow-x-auto">
				<table class="w-full text-sm">
					<thead class="bg-gray-50">
						<tr>
							<th class="px-4 py-3 text-left font-medium text-gray-500">No</th>
							<th class="px-4 py-3 text-left font-medium text-gray-500">Pegawai</th>
							<th class="px-4 py-3 text-left font-medium text-gray-500">Jenis Cuti</th>
							<th class="px-4 py-3 text-left font-medium text-gray-500">Periode</th>
							<th class="px-4 py-3 text-center font-medium text-gray-500">Durasi</th>
							<th class="px-4 py-3 text-left font-medium text-gray-500">Status</th>
							<th class="px-4 py-3 text-right font-medium text-gray-500">Aksi</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-gray-100">
						{#each data.cutiList.data as c, i}
							<tr class="transition-colors hover:bg-gray-50">
								<td class="px-4 py-3 text-gray-500">
									{(data.cutiList.pagination.page - 1) * data.cutiList.pagination.limit + i + 1}
								</td>
								<td class="px-4 py-3">
									<div class="font-medium text-gray-800">{c.nama_pegawai}</div>
									<div class="font-mono text-xs text-gray-500">{c.nip}</div>
								</td>
								<td class="px-4 py-3 text-gray-700">{c.nama_jenis_cuti}</td>
								<td class="px-4 py-3 text-gray-700">
									{formatTanggal(c.tanggal_mulai)} – {formatTanggal(c.tanggal_selesai)}
								</td>
								<td class="px-4 py-3 text-center text-gray-700"
									>{c.durasi_label || c.jumlah_hari_kerja}</td
								>
								<td class="px-4 py-3">
									<span class="rounded-full bg-green-100 px-2 py-1 text-xs text-green-700">
										{c.status}
									</span>
								</td>
								<td class="px-4 py-3 text-right">
									<a href={`/cuti/${c.id}`} class="font-medium text-blue-600 hover:text-blue-800">
										Detail
									</a>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>

			<!-- Pagination -->
			{#if data.cutiList.pagination.total_pages > 1}
				<div class="flex items-center justify-between border-t border-gray-100 px-4 py-3">
					<p class="text-xs text-gray-500">
						Menampilkan {data.cutiList.data.length} dari {data.cutiList.pagination.total} data
					</p>
					<div class="flex items-center gap-1">
						{#if data.cutiList.pagination.page > 1}
							<a
								href={`?page=${data.cutiList.pagination.page - 1}`}
								class="rounded-md bg-gray-100 px-3 py-1 text-sm text-gray-700 hover:bg-gray-200"
							>
								← Sebelumnya
							</a>
						{/if}

						<span class="px-3 py-1 text-sm text-gray-500">
							Hal. {data.cutiList.pagination.page} / {data.cutiList.pagination.total_pages}
						</span>

						{#if data.cutiList.pagination.page < data.cutiList.pagination.total_pages}
							<a
								href={`?page=${data.cutiList.pagination.page + 1}`}
								class="rounded-md bg-gray-100 px-3 py-1 text-sm text-gray-700 hover:bg-gray-200"
							>
								Selanjutnya →
							</a>
						{/if}
					</div>
				</div>
			{/if}
		</div>
	{/if}
</div>

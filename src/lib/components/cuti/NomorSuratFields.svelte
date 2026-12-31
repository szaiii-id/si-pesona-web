<script lang="ts">
	interface Props {
		kode_klasifikasi_surat?: string;
		nomor_surat_keluar?: string;
		tahun_surat?: string;
		nama_instansi?: string;
		tanggal_surat?: string;
		preview?: string;
	}

	let {
		kode_klasifikasi_surat = $bindable(''),
		nomor_surat_keluar = $bindable(''),
		tahun_surat = $bindable(''),
		nama_instansi = '',
		tanggal_surat = $bindable(''),
		preview = ''
	}: Props = $props();
</script>

<div class="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
	<h2 class="mb-4 text-sm font-semibold tracking-wider text-gray-400 uppercase">Surat</h2>

	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
		<div>
			<label for="kode_klasifikasi_surat" class="mb-1 block text-sm font-medium text-gray-700">
				Kode Klasifikasi Surat
			</label>
			<input
				id="kode_klasifikasi_surat"
				type="text"
				bind:value={kode_klasifikasi_surat}
				maxlength="100"
				placeholder="cth: 800.1.11.4"
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			/>
			<p class="mt-1 text-xs text-gray-500">Default dari Pengaturan Instansi.</p>
		</div>

		<div>
			<label for="nomor_surat_keluar" class="mb-1 block text-sm font-medium text-gray-700">
				Nomor Surat Keluar
			</label>
			<input
				id="nomor_surat_keluar"
				type="text"
				bind:value={nomor_surat_keluar}
				maxlength="50"
				placeholder="cth: 1893"
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			/>
			<p class="mt-1 text-xs text-gray-500">
				Untuk sementara diisi manual. Kosongkan kalau belum ada nomor.
			</p>
		</div>

		<div>
			<label for="nama_instansi" class="mb-1 block text-sm font-medium text-gray-700">
				Nama Instansi
			</label>
			<input
				id="nama_instansi"
				type="text"
				value={nama_instansi}
				readonly
				class="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-600 focus:outline-none"
			/>
			<p class="mt-1 text-xs text-gray-500">Diambil otomatis dari Pengaturan Instansi.</p>
		</div>

		<div>
			<label for="tahun_surat" class="mb-1 block text-sm font-medium text-gray-700">
				Tahun Surat <span class="text-red-500">*</span>
			</label>
			<input
				id="tahun_surat"
				type="number"
				min="1900"
				max="2200"
				step="1"
				value={tahun_surat}
				oninput={(event) => (tahun_surat = event.currentTarget.value)}
				required
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			/>
			<p class="mt-1 text-xs text-gray-500">Default tahun berjalan; dapat disesuaikan.</p>
		</div>

		<div>
			<label for="tanggal_surat" class="mb-1 block text-sm font-medium text-gray-700">
				Tanggal Surat <span class="text-red-500">*</span>
			</label>
			<input
				id="tanggal_surat"
				type="date"
				bind:value={tanggal_surat}
				required
				class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
			/>
		</div>

		<div class="sm:col-span-2">
			<p class="mb-1 block text-sm font-medium text-gray-700">Pratinjau Nomor Surat</p>
			<div
				data-testid="preview-nomor-surat"
				class="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 font-mono text-sm break-all text-blue-800"
			>
				{preview}
			</div>
			<p class="mt-1 text-xs text-gray-500">
				Nomor lengkap dibentuk otomatis: kode klasifikasi / nomor surat keluar / nama instansi /
				tahun.
			</p>
		</div>
	</div>
</div>

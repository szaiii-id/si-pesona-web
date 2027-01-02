<script lang="ts">
	import { goto } from '$app/navigation';
	import { user, authStore } from '$lib/stores/authStore';
	import { authService } from '$lib/services/authService';
	import { page } from '$app/stores';
	import { confirmDialog } from '$lib/stores/confirm.svelte';

	const pageTitles: Record<string, string> = {
		'/dashboard': 'Dashboard',
		'/satuan-kerja': 'Satuan Kerja',
		'/master-jenis': 'Jenis Jabatan',
		'/master-eselon': 'Eselon',
		'/master-jabatan': 'Jabatan',
		'/master-golongan': 'Golongan',
		'/master-status-pegawai': 'Status Pegawai',
		'/pegawai': 'Pegawai',
		'/pengaturan/kop-surat': 'Kop Surat',
		'/penomoran-surat': 'Penomoran Surat',
		'/penomoran-surat/spt': 'Penomoran Surat — SPT',
		'/penomoran-surat/sppd': 'Penomoran Surat — SPPD',
		'/penomoran-surat/nota_dinas': 'Penomoran Surat — Nota Dinas',
		'/penomoran-surat/surat_keluar': 'Penomoran Surat — Surat Keluar',
		'/penomoran-surat/sk': 'Penomoran Surat — SK',
		'/penomoran-surat/order': 'Penomoran Surat — Order',
		'/sppd': 'SPPD',
		'/sppd/tambah': 'Tambah SPPD',
		'/kwitansi': 'Kwitansi & Pengeluaran SPD',
		'/kwitansi/tambah': 'Tambah Kwitansi'
	};

	const currentPath = $derived($page.url.pathname);
	const pageTitle = $derived.by(() => {
		if (pageTitles[currentPath]) return pageTitles[currentPath];
		if (currentPath.startsWith('/sppd/')) {
			return currentPath.endsWith('/edit') ? 'Edit SPPD' : 'Detail SPPD';
		}
		if (currentPath.startsWith('/kwitansi/')) {
			return currentPath.endsWith('/edit') ? 'Edit Kwitansi' : 'Detail Kwitansi';
		}
		if (currentPath.startsWith('/surat-tugas/')) {
			return currentPath.endsWith('/edit')
				? 'Edit Surat Perintah Tugas'
				: 'Detail Surat Perintah Tugas';
		}
		return 'SI-PESONA';
	});

	async function handleLogout() {
		const confirmed = await confirmDialog.show(
			'Keluar dari Aplikasi',
			'Apakah Anda yakin ingin keluar? Anda perlu login kembali untuk mengakses sistem.'
		);
		if (!confirmed) return;

		try {
			await authService.logout();
		} finally {
			authStore.clear();
			goto('/login');
		}
	}

	function getInitial(nama: string | undefined): string {
		if (!nama) return '?';
		return nama.charAt(0).toUpperCase();
	}
</script>

<div class="pointer-events-none fixed top-0 right-0 left-80 z-50 pt-4 pr-6 pl-6">
	<div
		class="pointer-events-auto
                flex
                h-16 items-center
                gap-4
                rounded-full
                border border-gray-100
                bg-white/95 px-7
                text-gray-800 shadow-2xl shadow-gray-300/40
                backdrop-blur-2xl
                transition-all duration-300
                hover:shadow-2xl hover:shadow-gray-300/60"
	>
		<div class="flex min-w-0 flex-1 items-center gap-3">
			<span class="relative flex h-2.5 w-2.5 shrink-0">
				<span
					class="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-75"
				></span>
				<span class="relative inline-flex h-2.5 w-2.5 rounded-full bg-blue-500"></span>
			</span>
			<h2 class="truncate text-sm font-semibold tracking-tight text-gray-900">
				{pageTitle}
			</h2>
		</div>

		<div class="flex shrink-0 items-center gap-3">
			<div class="hidden h-7 w-px bg-gray-200 sm:block"></div>

			<div class="flex items-center gap-3">
				<div
					class="flex h-10 w-10 shrink-0 items-center justify-center
                            rounded-full bg-gradient-to-br from-blue-500 to-blue-700 text-sm font-semibold text-white
                            shadow-md ring-2
                            shadow-blue-500/20 ring-white"
				>
					{getInitial($user?.nama)}
				</div>
				<div class="hidden text-left sm:block">
					<!-- ⬇️ UBAH: nip → nama -->
					<p class="max-w-[140px] truncate text-xs leading-none font-semibold text-gray-900">
						{$user?.nama || 'User'}
					</p>
					<p class="mt-1 text-[10px] text-gray-500 capitalize">
						{$user?.role || '-'}
					</p>
				</div>
			</div>

			<div class="h-7 w-px bg-gray-200"></div>

			<button
				onclick={handleLogout}
				class="flex items-center gap-2 rounded-full bg-red-50 px-4
                       py-2 text-xs font-semibold
                       text-red-600
                       transition-all duration-200
                       hover:bg-red-100 hover:text-red-700
                       active:scale-95"
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					class="h-4 w-4"
					fill="none"
					viewBox="0 0 24 24"
					stroke="currentColor"
					stroke-width="2.5"
				>
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
					/>
				</svg>
				<span class="hidden sm:inline">Keluar</span>
			</button>
		</div>
	</div>
</div>

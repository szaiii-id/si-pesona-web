// ==========================================
// SSR DISABLED untuk area (dashboard)
// ==========================================
// Alasan: Token disimpan di localStorage (browser-only).
// Saat SSR, tidak ada akses ke localStorage → request ke API akan 401
// kalau middleware JWT aktif.
//
// Dengan ssr = false:
// - Semua halaman di (dashboard) di-render client-side.
// - guard di +layout.svelte jalan di browser (akses token OK).
// - load() di +page.ts jalan di browser (token auto-attach oleh apiClient).
//
// Catatan:
// - SEO tidak relevan untuk area internal.
// - First contentful paint sedikit lebih lambat (harus tunggu JS load).
export const ssr = false;
export const prerender = false;
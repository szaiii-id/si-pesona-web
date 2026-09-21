import type { Handle, HandleServerError } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';
import { dev } from '$app/environment';

// ==========================================
// 1. CONTENT-TYPE SERIALIZATION (WAJIB)
// ==========================================
// Secara default, SvelteKit TIDAK men-serialisasi header response ke client.
// Ini membuat `response.headers.get('content-type')` error saat SSR fetch.
// Handle ini mengizinkan `content-type` diserialisasi agar apiClient bisa
// mendeteksi response HTML (SSR fallback) vs JSON dengan benar.
const handleContentType: Handle = async ({ event, resolve }) => {
    return resolve(event, {
        filterSerializedResponseHeaders: (name) => name === 'content-type',
    });
};

// ==========================================
// 2. SECURITY HEADERS (BEST PRACTICE)
// ==========================================
// Menambahkan security headers standar OWASP.
// Kalau Anda deploy di belakang nginx/Caddy, header ini biasanya sudah
// di-set di level proxy — kalau begitu, hapus handle ini agar tidak duplikat.
const handleSecurityHeaders: Handle = async ({ event, resolve }) => {
    const response = await resolve(event);

    // Cegah MIME sniffing
    response.headers.set('X-Content-Type-Options', 'nosniff');

    // Cegah clickjacking
    response.headers.set('X-Frame-Options', 'SAMEORIGIN');

    // Kontrol referrer
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

    // Batasi akses ke fitur browser yang sensitif
    response.headers.set(
        'Permissions-Policy',
        'camera=(), microphone=(), geolocation=()'
    );

    return response;
};

// ==========================================
// 3. REQUEST LOGGING (HANYA DEVELOPMENT)
// ==========================================
// Log request untuk debugging saat development.
// Di production, log ditangani oleh reverse proxy (nginx, Caddy).
const handleLogging: Handle = async ({ event, resolve }) => {
    if (!dev) return resolve(event);

    const start = Date.now();
    const { method } = event.request;
    const { pathname } = event.url;

    const response = await resolve(event);

    const duration = Date.now() - start;
    const status = response.status;

    console.log(`[${method}] ${pathname} → ${status} (${duration}ms)`);

    return response;
};

// ==========================================
// 4. GABUNGKAN SEMUA HANDLE
// ==========================================
// Urutan penting:
// 1. Logging    → paling luar, catat semua request termasuk yang error
// 2. Security   → set header sebelum response dikirim
// 3. Content-Type → paling dalam, ubah behavior fetch internal saja
export const handle: Handle = sequence(
    handleLogging,
    handleSecurityHeaders,
    handleContentType
);

// ==========================================
// 5. ERROR HANDLER (BEST PRACTICE)
// ==========================================
// Menangani error yang tidak tertangkap, dengan format log konsisten.
// Di production, JANGAN expose stack trace ke client.
export const handleError: HandleServerError = ({ error, event, status, message }) => {
    const errorId = crypto.randomUUID();

    // Log lengkap di server (selalu)
    console.error(`[ERROR ${errorId}] ${event.request.method} ${event.url.pathname}`, {
        status,
        message,
        error: error instanceof Error ? error.stack : error,
    });

    // Kirim ke client: pesan generik + errorId untuk korelasi log
    return {
        message: dev ? message : 'Terjadi kesalahan pada server. Silakan coba lagi.',
        errorId,
    };
};
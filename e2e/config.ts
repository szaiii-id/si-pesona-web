// ==========================================
// SINGLE SOURCE OF TRUTH — port & URL
// ==========================================
// Dipakai oleh:
//  - playwright.config.ts
//  - e2e/global-setup.ts
//
// Kenapa: supaya logika port TIDAK PERNAH mismatch antara
// config dan global-setup.

export const isCI = !!process.env.CI;
export const SHARD_INDEX = Number(process.env.SHARD_INDEX ?? '0');

// Host:
//  - CI:    127.0.0.1 (hindari isu IPv6 ::1 di runner GitHub)
//  - Lokal: localhost  (nyaman dibuka di browser)
export const HOST = isCI ? '127.0.0.1' : 'localhost';

export const BACKEND_PORT  = 8080 + SHARD_INDEX;
export const FRONTEND_PORT = 5173;

export const BACKEND_URL =
    process.env.BACKEND_URL || `http://${HOST}:${BACKEND_PORT}`;

export const FRONTEND_URL =
    process.env.FRONTEND_URL || `http://${HOST}:${FRONTEND_PORT}`;
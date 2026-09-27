// ==========================================
// SINGLE SOURCE OF TRUTH — port & URL
// ==========================================
// Dipakai oleh:
//  - playwright.config.ts
//  - e2e/global-setup.ts
//
// Kenapa: supaya logika port TIDAK PERNAH mismatch antara
// config dan global-setup.
//
// ⚠️ PENTING: loadEnv() di sini dijalankan SEBELUM membaca
// process.env apapun. Ini menghindari race condition dengan
// ESM import hoisting di playwright.config.ts.
// (Kalau loadEnv dipanggil di playwright.config.ts, dia jalan
//  SETELAH e2e/config.ts di-resolve — sehingga .env belum ke-load
//  saat SHARD_INDEX dibaca.)

import { config as loadEnv } from 'dotenv';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Load .env dari root project — SEBELUM baca process.env apapun
const __dirname = dirname(fileURLToPath(import.meta.url));
loadEnv({ path: resolve(__dirname, '..', '..', '.env') });

// ==========================================
// ENV-DRIVEN CONFIG
// ==========================================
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
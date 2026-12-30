# SI-PESONA Web

Frontend SvelteKit (Svelte 5, static SPA) untuk SI-PESONA.

## Arsitektur

- `src/lib/api/client.ts`: HTTP client terpusat, Bearer token, refresh single-flight, upload multipart, download blob.
- `src/lib/api/tokenStore.ts`: access token di memori, refresh token di `sessionStorage`.
- `src/lib/services`: service per domain yang memanggil `apiClient`.
- `src/routes`: halaman dan guard.
- Tidak menggunakan cookie autentikasi; API dan web dapat berada di origin berbeda.

## Konfigurasi

Salin `.env.example` menjadi `.env`:

```env
VITE_API_URL=http://localhost:8080/api/v1
```

`VITE_API_URL` harus URL absolut API pada build production.

## Development

```bash
bun install --frozen-lockfile
bun run dev
```

Pastikan backend berjalan dan `CORS_ALLOWED_ORIGINS` backend memuat origin web ini.

## Test & Build

```bash
bun run check
bun run lint
bun run test:unit
bun run build
```

## Docker

```bash
docker build \
  --build-arg VITE_API_URL=https://api.contoh.go.id/api/v1 \
  -t si-pesona-web .

docker run -p 3000:80 \
  -e API_ORIGIN=https://api.contoh.go.id \
  si-pesona-web
```

Nginx menyajikan SPA dengan fallback `index.html` dan header keamanan termasuk CSP.
`API_ORIGIN` harus berupa origin API (tanpa path `/api/v1`) agar `connect-src` CSP benar.

## E2E

E2E membutuhkan backend yang sudah berjalan, termigrasi, dan memiliki admin E2E
(`NIP=196812251998031004`, password `sipesona01`).

```bash
BACKEND_URL=http://localhost:8080 bun run test:e2e
```

Playwright hanya menjalankan dev server frontend dan memakai `VITE_API_URL` absolut.

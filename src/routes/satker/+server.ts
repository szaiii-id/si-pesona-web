import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

// Simulasi Database In-Memory sementara untuk keperluan Testing / Mock Server
let mockSatkers = [
    { id: 1, nama_satuan_kerja: 'Bidang Contoh E2E' }
];

export const GET: RequestHandler = async () => {
    return json({
        status: 200,
        message: 'Sukses mengambil data (Mock Server)',
        data: mockSatkers
    });
};

export const POST: RequestHandler = async ({ request }) => {
    try {
        const body = await request.json();
        
        // Validasi sederhana meniru backend Go
        if (!body.nama_satuan_kerja || body.nama_satuan_kerja.trim() === '') {
            return json({
                status: 400,
                message: 'Nama Satuan Kerja tidak boleh kosong',
                data: null
            }, { status: 400 });
        }

        const newSatker = { 
            id: Date.now(), 
            nama_satuan_kerja: body.nama_satuan_kerja.trim() 
        };
        
        mockSatkers.push(newSatker);

        return json({
            status: 201,
            message: 'Berhasil dibuat (Mock Server)',
            data: newSatker
        }, { status: 201 });
    } catch {
        return json({
            status: 500,
            message: 'Terjadi kesalahan pada server mock',
            data: null
        }, { status: 500 });
    }
};

export const PUT: RequestHandler = async ({ params, request }) => {
    // Jika endpoint Anda menggunakan /satker/[id], pastikan file ini di folder /satker/[id]/+server.ts
    // Contoh implementasi umum:
    return json({
        status: 200,
        message: 'Berhasil diupdate (Mock Server)',
        data: { id: 1, nama_satuan_kerja: 'Updated Name' }
    });
};

export const DELETE: RequestHandler = async () => {
    return json({
        status: 200,
        message: 'Berhasil dihapus (Mock Server)',
        data: null
    });
};
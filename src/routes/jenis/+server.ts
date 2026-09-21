import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

let mockListJenis = [
    { id: 1, nama_jenis: 'Struktural (Mock)' },
    { id: 2, nama_jenis: 'JFT (Mock)' }
];

export const GET: RequestHandler = async () => {
    return json({
        status: 200,
        message: 'Sukses mengambil data (Mock Server)',
        data: mockListJenis
    });
};

export const POST: RequestHandler = async ({ request }) => {
    try {
        const body = await request.json();
        
        if (!body.nama_jenis || body.nama_jenis.trim() === '') {
            return json({
                status: 400,
                message: 'Nama Jenis tidak boleh kosong',
                data: null
            }, { status: 400 });
        }

        const newJenis = { 
            id: Date.now(), 
            nama_jenis: body.nama_jenis.trim() 
        };
        
        mockListJenis.push(newJenis);

        return json({
            status: 201,
            message: 'Berhasil dibuat (Mock Server)',
            data: newJenis
        }, { status: 201 });
    } catch {
        return json({
            status: 500,
            message: 'Terjadi kesalahan pada server mock',
            data: null
        }, { status: 500 });
    }
};
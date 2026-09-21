import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

let mockListEselon = [
    { id: 1, nama_eselon: 'Eselon I.a (Mock)' },
    { id: 2, nama_eselon: 'Eselon II.a (Mock)' }
];

export const GET: RequestHandler = async () => {
    return json({
        status: 200,
        message: 'Sukses mengambil data eselon (Mock Server)',
        data: mockListEselon
    });
};

export const POST: RequestHandler = async ({ request }) => {
    try {
        const body = await request.json();
        
        if (!body.nama_eselon || body.nama_eselon.trim() === '') {
            return json({
                status: 400,
                message: 'Nama Eselon tidak boleh kosong',
                data: null
            }, { status: 400 });
        }

        const newEselon = { 
            id: Date.now(), 
            nama_eselon: body.nama_eselon.trim() 
        };
        
        mockListEselon.push(newEselon);

        return json({
            status: 201,
            message: 'Berhasil dibuat (Mock Server)',
            data: newEselon
        }, { status: 201 });
    } catch {
        return json({
            status: 500,
            message: 'Terjadi kesalahan pada server mock',
            data: null
        }, { status: 500 });
    }
};
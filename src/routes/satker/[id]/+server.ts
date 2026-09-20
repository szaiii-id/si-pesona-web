import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const PUT: RequestHandler = async ({ params, request }) => {
    const id = params.id;
    const body = await request.json();
    return json({
        status: 200,
        message: 'Berhasil diupdate (Mock Server)',
        data: { id: Number(id), nama_satuan_kerja: body.nama_satuan_kerja }
    });
};

export const DELETE: RequestHandler = async ({ params }) => {
    const id = params.id;
    return json({
        status: 200,
        message: `Berhasil menghapus id ${id} (Mock Server)`,
        data: null
    });
};
import { userService } from '$lib/services/userService';
import type { PageLoad } from './$types';
import type { UserRole } from '$lib/types/user';

export const load: PageLoad = async ({ fetch, url }) => {
    const search = url.searchParams.get('search') ?? '';
    const role = (url.searchParams.get('role') ?? '') as UserRole | '';
    const isActiveParam = url.searchParams.get('is_active');
    const isActive = isActiveParam === null ? null : isActiveParam === 'true';
    const page = Number(url.searchParams.get('page') ?? '1');
    const limit = Number(url.searchParams.get('limit') ?? '10');

    try {
        const userList = await userService.getAll(
            search,
            role,
            isActive,
            page,
            limit,
            fetch
        );

        return {
            userList,
            search,
            role,
            isActive,
            error: null
        };
    } catch (error: unknown) {
        const message =
            error instanceof Error ? error.message : 'Gagal memuat data user';

        return {
            userList: {
                data: [],
                pagination: { page: 1, limit: 10, total: 0, total_pages: 0 }
            },
            search,
            role,
            isActive,
            error: message
        };
    }
};
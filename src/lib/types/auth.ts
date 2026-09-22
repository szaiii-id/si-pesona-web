/**
 * Representasi user yang sedang login (dari backend).
 */
export interface User {
    id: number;
    nip: string;
    role: string;
    is_active: boolean;
}

/**
 * Payload untuk POST /auth/login
 */
export interface LoginRequest {
    nip: string;
    password: string;
}

/**
 * Response dari POST /auth/login
 */
export interface LoginResponse {
    token: string;
    user: User;
}

/**
 * Payload untuk POST /auth/register
 */
export interface RegisterRequest {
    nip: string;
    password: string;
    role?: string;
}

/**
 * Pagination metadata
 */
export interface Pagination {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
}

/**
 * Response dari GET /auth/users
 */
export interface UserListResponse {
    data: User[];
    pagination: Pagination;
}
// ==========================================
// USER MANAGEMENT TYPES
// ==========================================

// Role yang valid di sistem
export type UserRole = 'admin' | 'operator' | 'pegawai' | 'pimpinan';

// ==========================================
// RESPONSE
// ==========================================

// Data user (dari API)
export interface User {
    id: number;
    pegawai_id: number;
    nip: string;
    nama: string;
    role: UserRole;
    is_active: boolean;
    must_change_password: boolean;
    last_login_at: string | null;
    created_at: string;
}

// List user + pagination
export interface UserListResponse {
    data: User[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        total_pages: number;
    };
}

// Pegawai yang belum punya user (untuk dropdown create)
export interface AvailablePegawai {
    id: number;
    nip: string;
    nama: string;
}

// ==========================================
// REQUEST
// ==========================================

// Bikin user untuk pegawai existing
export interface CreateUserRequest {
    pegawai_id: number;
    role: UserRole;
    password: string;
}

// Edit role & status user
export interface UpdateUserRequest {
    role: UserRole;
    is_active?: boolean;
}

// Reset password user
export interface ResetPasswordRequest {
    new_password: string;
    must_change_password: boolean;
}
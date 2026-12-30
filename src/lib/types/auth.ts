export interface User {
	id: number;
	pegawai_id: number;
	nip: string;
	nama: string;
	role: string;
	is_active: boolean;
	must_change_password: boolean;
}

export interface LoginRequest {
	nip: string;
	password: string;
}

export interface TokenResponse {
	access_token: string;
	refresh_token: string;
	token_type: string;
	expires_in: number;
}

export interface LoginResponse extends TokenResponse {
	user: User;
}

export interface ChangePasswordRequest {
	old_password: string;
	new_password: string;
}

export interface Pagination {
	page: number;
	limit: number;
	total: number;
	total_pages: number;
}

export interface UserListResponse {
	data: User[];
	pagination: Pagination;
}

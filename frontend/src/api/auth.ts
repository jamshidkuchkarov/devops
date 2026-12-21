import { apiRequest } from './client';

export interface User {
    id: number;
    name: string;
    email: string;
    is_admin: boolean;
    created_at: string | null;
}

interface AuthResponse {
    data: User;
    token: string;
}

export interface LoginInput {
    email: string;
    password: string;
}

export interface RegisterInput extends LoginInput {
    name: string;
    password_confirmation: string;
}

export function login(input: LoginInput): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/auth/login', { method: 'POST', body: input });
}

export function register(input: RegisterInput): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/auth/register', { method: 'POST', body: input });
}

export function logout(): Promise<void> {
    return apiRequest<void>('/auth/logout', { method: 'POST' });
}

export async function getCurrentUser(signal?: AbortSignal): Promise<User> {
    const response = await apiRequest<{ data: User }>('/auth/me', { signal });

    return response.data;
}

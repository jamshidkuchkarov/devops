import type { User } from './auth';
import { apiRequest } from './client';

export interface UserPage {
    data: User[];
    meta: {
        per_page: number;
        next_cursor: string | null;
        prev_cursor: string | null;
    };
}

export interface UserListQuery {
    search?: string;
    cursor?: string | null;
    perPage?: number;
}

export interface UserInput {
    name: string;
    email: string;
    is_admin: boolean;
    /** Left out when editing means "keep the current password". */
    password?: string;
    password_confirmation?: string;
}

export function listUsers(query: UserListQuery, signal?: AbortSignal): Promise<UserPage> {
    const params = new URLSearchParams();

    if (query.search) {
        params.set('search', query.search);
    }
    if (query.cursor) {
        params.set('cursor', query.cursor);
    }
    if (query.perPage) {
        params.set('per_page', String(query.perPage));
    }

    const queryString = params.toString();

    return apiRequest<UserPage>(`/users${queryString ? `?${queryString}` : ''}`, { signal });
}

export async function createUser(input: UserInput): Promise<User> {
    const response = await apiRequest<{ data: User }>('/users', { method: 'POST', body: input });

    return response.data;
}

export async function updateUser(id: number, input: UserInput): Promise<User> {
    const response = await apiRequest<{ data: User }>(`/users/${id}`, { method: 'PATCH', body: input });

    return response.data;
}

export function deleteUser(id: number): Promise<void> {
    return apiRequest<void>(`/users/${id}`, { method: 'DELETE' });
}

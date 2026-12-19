/**
 * The only place the app talks to the backend. Everything goes through
 * /api/v1 as JSON, so the backend can be replaced without touching the UI.
 */
const API_BASE = '/api/v1';
const TOKEN_KEY = 'auth_token';

export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
    constructor(
        public readonly status: number,
        message: string,
        public readonly errors: FieldErrors = {},
    ) {
        super(message);
        this.name = 'ApiError';
    }
}

export const tokenStore = {
    get: (): string | null => localStorage.getItem(TOKEN_KEY),
    set: (token: string): void => localStorage.setItem(TOKEN_KEY, token),
    clear: (): void => localStorage.removeItem(TOKEN_KEY),
};

/** Called when the backend rejects the stored token, so the app can sign the user out. */
let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
    onUnauthorized = handler;
}

interface RequestOptions {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    signal?: AbortSignal;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const token = tokenStore.get();
    const headers: Record<string, string> = { Accept: 'application/json' };

    if (options.body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${path}`, {
        method: options.method ?? 'GET',
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: options.signal,
    });

    if (response.status === 204) {
        return undefined as T;
    }

    const payload: unknown = await response.json().catch(() => null);

    if (!response.ok) {
        const data = (payload ?? {}) as { message?: string; errors?: FieldErrors };

        if (response.status === 401 && token) {
            tokenStore.clear();
            onUnauthorized?.();
        }

        throw new ApiError(response.status, data.message ?? `HTTP ${response.status}`, data.errors ?? {});
    }

    return payload as T;
}

export interface ApiStatus {
    status: string;
    app: string;
    time: string;
}

export function getStatus(signal?: AbortSignal): Promise<ApiStatus> {
    return apiRequest<ApiStatus>('/status', { signal });
}

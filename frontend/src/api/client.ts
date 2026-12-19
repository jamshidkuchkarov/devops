/**
 * The only place the app talks to the backend. Everything goes through
 * /api/v1 as JSON, so the backend can be replaced without touching the UI.
 */
const API_BASE = '/api/v1';

export class ApiError extends Error {
    constructor(
        public readonly status: number,
        message: string,
    ) {
        super(message);
        this.name = 'ApiError';
    }
}

export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
    const response = await fetch(`${API_BASE}${path}`, {
        headers: { Accept: 'application/json' },
        signal,
    });

    if (!response.ok) {
        const body: { message?: string } | null = await response.json().catch(() => null);
        throw new ApiError(response.status, body?.message ?? `HTTP ${response.status}`);
    }

    return (await response.json()) as T;
}

export interface ApiStatus {
    status: string;
    app: string;
    time: string;
}

export function getStatus(signal?: AbortSignal): Promise<ApiStatus> {
    return apiGet<ApiStatus>('/status', signal);
}

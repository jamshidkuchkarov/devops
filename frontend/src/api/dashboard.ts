import { apiRequest } from './client';

export interface DashboardStats {
    users_total: number;
    users_last_7_days: number;
    active_sessions: number;
}

export async function getDashboardStats(signal?: AbortSignal): Promise<DashboardStats> {
    const response = await apiRequest<{ data: DashboardStats }>('/dashboard', { signal });

    return response.data;
}

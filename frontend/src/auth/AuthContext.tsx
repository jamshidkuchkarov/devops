import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as authApi from '@/api/auth';
import type { LoginInput, RegisterInput, User } from '@/api/auth';
import { setUnauthorizedHandler, tokenStore } from '@/api/client';

interface AuthContextValue {
    /** null while signed out; undefined is never exposed. */
    user: User | null;
    /** true until the stored token has been checked against the backend. */
    isLoading: boolean;
    login: (input: LoginInput) => Promise<void>;
    register: (input: RegisterInput) => Promise<void>;
    logout: () => Promise<void>;
    /** Replaces the signed-in user after their own account was edited. */
    updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(() => tokenStore.get() !== null);

    useEffect(() => {
        setUnauthorizedHandler(() => setUser(null));

        return () => setUnauthorizedHandler(null);
    }, []);

    useEffect(() => {
        if (tokenStore.get() === null) {
            return;
        }

        const controller = new AbortController();

        authApi
            .getCurrentUser(controller.signal)
            .then(setUser)
            .catch(() => {
                // An invalid token is cleared by the API client; a network error leaves the user signed out for now.
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            });

        return () => controller.abort();
    }, []);

    const login = useCallback(async (input: LoginInput) => {
        const response = await authApi.login(input);
        tokenStore.set(response.token);
        setUser(response.data);
    }, []);

    const register = useCallback(async (input: RegisterInput) => {
        const response = await authApi.register(input);
        tokenStore.set(response.token);
        setUser(response.data);
    }, []);

    const logout = useCallback(async () => {
        try {
            await authApi.logout();
        } finally {
            // Sign out locally even if the request failed, so the user is never stuck.
            tokenStore.clear();
            setUser(null);
        }
    }, []);

    const value = useMemo(
        () => ({ user, isLoading, login, register, logout, updateUser: setUser }),
        [user, isLoading, login, register, logout],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);

    if (context === null) {
        throw new Error('useAuth must be used inside <AuthProvider>');
    }

    return context;
}

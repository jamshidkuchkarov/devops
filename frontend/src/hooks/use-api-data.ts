import { useCallback, useEffect, useState } from 'react';

export type ApiData<T> = { kind: 'loading' } | { kind: 'ready'; data: T } | { kind: 'error'; error: unknown };

/**
 * Loads data whenever the inputs it depends on change, cancelling the
 * previous request so a slow answer never overwrites a newer one.
 */
export function useApiData<T>(load: (signal: AbortSignal) => Promise<T>, dependencies: readonly unknown[]) {
    const [state, setState] = useState<ApiData<T>>({ kind: 'loading' });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        setState({ kind: 'loading' });
        load(controller.signal)
            .then((data) => setState({ kind: 'ready', data }))
            .catch((error: unknown) => {
                if (!controller.signal.aborted) {
                    setState({ kind: 'error', error });
                }
            });

        return () => controller.abort();
        // `load` is rebuilt on every render; the caller lists what it really depends on.
    }, [...dependencies, attempt]);

    const retry = useCallback(() => setAttempt((current) => current + 1), []);

    return { state, retry };
}

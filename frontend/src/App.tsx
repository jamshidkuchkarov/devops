import { useEffect, useState } from 'react';
import { getStatus, type ApiStatus } from './api/client';

type State =
    | { kind: 'loading' }
    | { kind: 'ready'; data: ApiStatus }
    | { kind: 'error'; message: string };

export default function App() {
    const [state, setState] = useState<State>({ kind: 'loading' });

    useEffect(() => {
        const controller = new AbortController();

        getStatus(controller.signal)
            .then((data) => setState({ kind: 'ready', data }))
            .catch((error: unknown) => {
                if (!controller.signal.aborted) {
                    setState({ kind: 'error', message: error instanceof Error ? error.message : String(error) });
                }
            });

        return () => controller.abort();
    }, []);

    return (
        <main>
            <h1>Devops</h1>
            <p className="lead">React frontend · backend bilan faqat /api/v1 orqali gaplashadi</p>

            <section aria-live="polite">
                <h2>Backend holati</h2>
                {state.kind === 'loading' && <p>Tekshirilmoqda…</p>}
                {state.kind === 'error' && <p className="error">API javob bermadi: {state.message}</p>}
                {state.kind === 'ready' && (
                    <dl>
                        <dt>Holat</dt>
                        <dd className="ok">{state.data.status}</dd>
                        <dt>Ilova</dt>
                        <dd>{state.data.app}</dd>
                        <dt>Server vaqti</dt>
                        <dd>{new Date(state.data.time).toLocaleString()}</dd>
                    </dl>
                )}
            </section>
        </main>
    );
}

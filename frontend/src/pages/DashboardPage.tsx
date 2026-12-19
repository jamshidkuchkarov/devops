import { useCallback, useEffect, useState } from 'react';
import { CircleAlertIcon, MonitorSmartphoneIcon, UserPlusIcon, UsersIcon, type LucideIcon } from 'lucide-react';
import { getStatus } from '@/api/client';
import { getDashboardStats, type DashboardStats } from '@/api/dashboard';
import { useAuth } from '@/auth/AuthContext';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

type StatsState = { kind: 'loading' } | { kind: 'ready'; stats: DashboardStats } | { kind: 'error' };
type BackendState = 'checking' | 'online' | 'offline';

interface StatCardProps {
    label: string;
    hint: string;
    icon: LucideIcon;
    value: number | null;
}

function StatCard({ label, hint, icon: Icon, value }: StatCardProps) {
    return (
        <Card>
            <CardHeader>
                <CardDescription>{label}</CardDescription>
                <CardTitle className="text-3xl tabular-nums">
                    {value === null ? <Skeleton className="h-9 w-16" /> : value.toLocaleString()}
                </CardTitle>
                <CardAction>
                    <Icon className="size-4 text-muted-foreground" />
                </CardAction>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">{hint}</CardContent>
        </Card>
    );
}

export default function DashboardPage() {
    const { user } = useAuth();
    const [state, setState] = useState<StatsState>({ kind: 'loading' });
    const [backend, setBackend] = useState<BackendState>('checking');
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        getDashboardStats(controller.signal)
            .then((stats) => setState({ kind: 'ready', stats }))
            .catch(() => {
                if (!controller.signal.aborted) {
                    setState({ kind: 'error' });
                }
            });

        getStatus(controller.signal)
            .then(() => setBackend('online'))
            .catch(() => {
                if (!controller.signal.aborted) {
                    setBackend('offline');
                }
            });

        return () => controller.abort();
    }, [attempt]);

    const retry = useCallback(() => {
        setState({ kind: 'loading' });
        setBackend('checking');
        setAttempt((current) => current + 1);
    }, []);

    const stats = state.kind === 'ready' ? state.stats : null;

    return (
        <>
            <div className="flex flex-col gap-1">
                <h1 className="font-heading text-2xl font-semibold tracking-tight">Xush kelibsiz, {user?.name}</h1>
                <p className="text-sm text-muted-foreground">Tizimning hozirgi holati.</p>
            </div>

            {state.kind === 'error' && (
                <Alert variant="destructive">
                    <CircleAlertIcon />
                    <AlertTitle>Ma'lumotlarni yuklab bo'lmadi</AlertTitle>
                    <AlertDescription>Server javob bermadi. Birozdan keyin qayta urinib ko'ring.</AlertDescription>
                    <AlertAction>
                        <Button variant="outline" size="sm" onClick={retry}>
                            Qayta urinish
                        </Button>
                    </AlertAction>
                </Alert>
            )}

            {state.kind !== 'error' && (
                <section aria-label="Ko'rsatkichlar" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    <StatCard
                        label="Jami foydalanuvchilar"
                        hint="Ro'yxatdan o'tgan barcha hisoblar"
                        icon={UsersIcon}
                        value={stats?.users_total ?? null}
                    />
                    <StatCard
                        label="Yangi foydalanuvchilar"
                        hint="Oxirgi 7 kun ichida"
                        icon={UserPlusIcon}
                        value={stats?.users_last_7_days ?? null}
                    />
                    <StatCard
                        label="Faol sessiyalaringiz"
                        hint="Hisobingizga kirilgan qurilmalar"
                        icon={MonitorSmartphoneIcon}
                        value={stats?.active_sessions ?? null}
                    />
                </section>
            )}

            <Card>
                <CardHeader>
                    <CardTitle>Backend holati</CardTitle>
                    <CardDescription>API ulanishi: /api/v1/status</CardDescription>
                    <CardAction aria-live="polite">
                        {backend === 'checking' && <Skeleton className="h-5 w-20" />}
                        {backend === 'online' && <Badge variant="secondary">Ishlayapti</Badge>}
                        {backend === 'offline' && <Badge variant="destructive">Javob bermayapti</Badge>}
                    </CardAction>
                </CardHeader>
            </Card>
        </>
    );
}

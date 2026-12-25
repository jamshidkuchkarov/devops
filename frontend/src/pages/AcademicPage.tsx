import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';
import { DatabaseZapIcon, SchoolIcon, UserRoundIcon, UsersIcon } from 'lucide-react';
import { listBranches, listClasses, type SchoolClass } from '@/api/academic';
import { ApiError } from '@/api/client';
import { LoadError } from '@/components/academic/load-error';
import { Badge } from '@/components/ui/badge';
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useApiData } from '@/hooks/use-api-data';

/** The backend answers 503 where no Turon database is configured. */
function isNotConfigured(error: unknown): boolean {
    return error instanceof ApiError && error.status === 503;
}

/** Classes grouped by level: "5-sinflar", "6-sinflar"... */
function groupByLevel(classes: SchoolClass[]): [string, SchoolClass[]][] {
    const groups = new Map<string, SchoolClass[]>();

    for (const schoolClass of classes) {
        const key = schoolClass.level === null ? 'Boshqa' : `${schoolClass.level}-sinflar`;
        groups.set(key, [...(groups.get(key) ?? []), schoolClass]);
    }

    return [...groups.entries()];
}

export default function AcademicPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const branches = useApiData(listBranches, []);
    const branchList = branches.state.kind === 'ready' ? branches.state.data : [];
    const branchId = Number(searchParams.get('branch')) || null;

    /** Open the first branch until the user picks one; the choice lives in the URL so "back" keeps it. */
    useEffect(() => {
        if (branchId === null && branchList.length > 0) {
            setSearchParams({ branch: String(branchList[0].id) }, { replace: true });
        }
    }, [branchId, branchList, setSearchParams]);

    const classes = useApiData(
        (signal) => (branchId === null ? new Promise<SchoolClass[]>(() => undefined) : listClasses(branchId, signal)),
        [branchId],
    );

    return (
        <>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex flex-col gap-1">
                    <h1 className="font-heading text-2xl font-semibold tracking-tight">Ta'lim</h1>
                    <p className="text-sm text-muted-foreground">Turon v2 sinflari, o'quvchilari, dars jadvali va davomati.</p>
                </div>
                {branches.state.kind === 'ready' ? (
                    <Select value={branchId === null ? undefined : String(branchId)} onValueChange={(value) => setSearchParams({ branch: value })}>
                        <SelectTrigger className="w-full sm:w-72" aria-label="Filial">
                            <SelectValue placeholder="Filialni tanlang" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectGroup>
                                {branchList.map((branch) => (
                                    <SelectItem key={branch.id} value={String(branch.id)}>
                                        {branch.name} · {branch.students_count.toLocaleString()} o'quvchi
                                    </SelectItem>
                                ))}
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                ) : (
                    <Skeleton className="h-8 w-full sm:w-72" />
                )}
            </div>

            {branches.state.kind === 'error' && isNotConfigured(branches.state.error) && (
                <Empty className="border">
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <DatabaseZapIcon />
                        </EmptyMedia>
                        <EmptyTitle>Turon bazasi ulanmagan</EmptyTitle>
                        <EmptyDescription>Bu serverda TURON_DB_* sozlamalari berilmagan. README'dagi "Ta'lim" bo'limiga qarang.</EmptyDescription>
                    </EmptyHeader>
                </Empty>
            )}
            {branches.state.kind === 'error' && !isNotConfigured(branches.state.error) && <LoadError onRetry={branches.retry} />}
            {classes.state.kind === 'error' && <LoadError onRetry={classes.retry} />}

            {classes.state.kind === 'loading' && branches.state.kind !== 'error' && (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {Array.from({ length: 8 }, (_, index) => (
                        <Skeleton key={index} className="h-24" />
                    ))}
                </div>
            )}

            {classes.state.kind === 'ready' && classes.state.data.length === 0 && (
                <Empty className="border">
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <SchoolIcon />
                        </EmptyMedia>
                        <EmptyTitle>Sinflar yo'q</EmptyTitle>
                        <EmptyDescription>Bu filialda faol sinf topilmadi.</EmptyDescription>
                    </EmptyHeader>
                </Empty>
            )}

            {classes.state.kind === 'ready' &&
                groupByLevel(classes.state.data).map(([level, levelClasses]) => (
                    <section key={level} aria-label={level} className="flex flex-col gap-3">
                        <h2 className="text-sm font-medium text-muted-foreground">{level}</h2>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {levelClasses.map((schoolClass) => (
                                <Link
                                    key={schoolClass.id}
                                    to={`/academic/classes/${schoolClass.id}`}
                                    className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                                >
                                    <Card className="h-full transition-colors hover:bg-muted/50">
                                        <CardHeader>
                                            <CardTitle>{schoolClass.name}</CardTitle>
                                            <CardDescription className="flex items-center gap-1.5 truncate">
                                                <UserRoundIcon className="size-3.5 shrink-0" />
                                                <span className="truncate">{schoolClass.homeroom_teacher ?? 'Sinf rahbari biriktirilmagan'}</span>
                                            </CardDescription>
                                            <CardAction>
                                                <Badge variant="secondary">
                                                    <UsersIcon data-icon="inline-start" />
                                                    {schoolClass.students_count}
                                                </Badge>
                                            </CardAction>
                                        </CardHeader>
                                    </Card>
                                </Link>
                            ))}
                        </div>
                    </section>
                ))}
        </>
    );
}

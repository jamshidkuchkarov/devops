import { Link, useParams, useSearchParams } from 'react-router';
import { ArrowLeftIcon } from 'lucide-react';
import { getClass } from '@/api/academic';
import { ClassAttendance } from '@/components/academic/class-attendance';
import { ClassSchedule } from '@/components/academic/class-schedule';
import { ClassStudents } from '@/components/academic/class-students';
import { LoadError } from '@/components/academic/load-error';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useApiData } from '@/hooks/use-api-data';
import { today } from '@/lib/dates';

const TABS = ['students', 'schedule', 'attendance'] as const;
type Tab = (typeof TABS)[number];

/** One class: its students, its weekly schedule and its attendance. Tab, week and day live in the URL. */
export default function ClassPage() {
    const classId = Number(useParams().classId);
    const [searchParams, setSearchParams] = useSearchParams();
    const { state, retry } = useApiData((signal) => getClass(classId, signal), [classId]);

    const requestedTab = searchParams.get('tab');
    const tab: Tab = TABS.includes(requestedTab as Tab) ? (requestedTab as Tab) : 'students';
    const week = searchParams.get('week') ?? today();
    const date = searchParams.get('date') ?? today();

    function update(changes: Record<string, string>) {
        setSearchParams((current) => {
            const next = new URLSearchParams(current);
            Object.entries(changes).forEach(([key, value]) => next.set(key, value));

            return next;
        });
    }

    const schoolClass = state.kind === 'ready' ? state.data : null;

    return (
        <>
            <div className="flex flex-col gap-3">
                <Button variant="ghost" size="sm" className="-ml-2 w-fit" asChild>
                    <Link to={schoolClass?.branch ? `/academic?branch=${schoolClass.branch.id}` : '/academic'}>
                        <ArrowLeftIcon data-icon="inline-start" />
                        Sinflar
                    </Link>
                </Button>
                {state.kind === 'error' && <LoadError onRetry={retry} />}
                {state.kind !== 'error' && (
                    <div className="flex flex-col gap-1">
                        <h1 className="font-heading text-2xl font-semibold tracking-tight">
                            {schoolClass === null ? <Skeleton className="h-8 w-24" /> : `${schoolClass.name} sinf`}
                        </h1>
                        <div className="text-sm text-muted-foreground">
                            {schoolClass === null ? (
                                <Skeleton className="h-5 w-72" />
                            ) : (
                                [
                                    schoolClass.branch?.name,
                                    `${schoolClass.students_count} o'quvchi`,
                                    schoolClass.homeroom_teacher ? `Sinf rahbari: ${schoolClass.homeroom_teacher}` : null,
                                ]
                                    .filter(Boolean)
                                    .join(' · ')
                            )}
                        </div>
                    </div>
                )}
            </div>

            <Tabs value={tab} onValueChange={(value) => update({ tab: value })} className="gap-4">
                <TabsList>
                    <TabsTrigger value="students">O'quvchilar</TabsTrigger>
                    <TabsTrigger value="schedule">Dars jadvali</TabsTrigger>
                    <TabsTrigger value="attendance">Davomat</TabsTrigger>
                </TabsList>
                <TabsContent value="students" className="flex flex-col gap-4">
                    <ClassStudents classId={classId} />
                </TabsContent>
                <TabsContent value="schedule" className="flex flex-col gap-4">
                    <ClassSchedule classId={classId} week={week} onWeekChange={(value) => update({ week: value })} />
                </TabsContent>
                <TabsContent value="attendance" className="flex flex-col gap-4">
                    <ClassAttendance classId={classId} date={date} onDateChange={(value) => update({ date: value })} />
                </TabsContent>
            </Tabs>
        </>
    );
}

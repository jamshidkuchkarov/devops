import { CalendarXIcon } from 'lucide-react';
import { getClassSchedule, type Lesson, type WeekSchedule } from '@/api/academic';
import { DateStepper } from '@/components/academic/date-stepper';
import { LoadError } from '@/components/academic/load-error';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useApiData } from '@/hooks/use-api-data';
import { addDays, dayAndMonth, today, weekdayName } from '@/lib/dates';
import { cn } from '@/lib/utils';

interface Row {
    startTime: string;
    endTime: string;
    label: string;
}

/**
 * One row per bell period; a lesson at a time no period starts at gets a row
 * of its own, so nothing the school scheduled is hidden.
 */
function buildRows(schedule: WeekSchedule): Row[] {
    const rows = new Map<string, Row>();

    for (const period of schedule.periods) {
        rows.set(period.start_time, { startTime: period.start_time, endTime: period.end_time, label: `${period.number}` });
    }
    for (const lesson of schedule.lessons) {
        if (!rows.has(lesson.start_time)) {
            rows.set(lesson.start_time, { startTime: lesson.start_time, endTime: lesson.end_time, label: '' });
        }
    }

    return [...rows.values()].sort((a, b) => a.startTime.localeCompare(b.startTime));
}

function LessonCell({ lessons }: { lessons: Lesson[] }) {
    return (
        <div className="flex flex-col gap-2">
            {lessons.map((lesson) => (
                <div key={lesson.id} className="flex flex-col gap-0.5">
                    <span className="font-medium">{lesson.subject ?? 'Fan ko\'rsatilmagan'}</span>
                    <span className="truncate text-xs text-muted-foreground">
                        {lesson.teacher ?? '—'}
                        {lesson.room && ` · ${lesson.room}-xona`}
                    </span>
                    {(lesson.group || lesson.is_substitute) && (
                        <div className="flex flex-wrap gap-1">
                            {lesson.group && <Badge variant="outline">{lesson.group}</Badge>}
                            {lesson.is_substitute && <Badge variant="secondary">O'rinbosar</Badge>}
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}

export function ClassSchedule({ classId, week, onWeekChange }: { classId: number; week: string; onWeekChange: (week: string) => void }) {
    const { state, retry } = useApiData((signal) => getClassSchedule(classId, week, signal), [classId, week]);
    const schedule = state.kind === 'ready' ? state.data : null;
    const weekStart = schedule?.week_start ?? week;
    const currentDay = today();

    const stepper = (
        <DateStepper
            label={`${dayAndMonth(weekStart)} – ${dayAndMonth(addDays(weekStart, 5))}`}
            onPrevious={() => onWeekChange(addDays(weekStart, -7))}
            onNext={() => onWeekChange(addDays(weekStart, 7))}
            onToday={() => onWeekChange(currentDay)}
            previousLabel="Oldingi hafta"
            nextLabel="Keyingi hafta"
        />
    );

    if (state.kind === 'error') {
        return (
            <>
                {stepper}
                <LoadError onRetry={retry} />
            </>
        );
    }

    if (schedule !== null && schedule.lessons.length === 0) {
        return (
            <>
                {stepper}
                <Empty className="border">
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <CalendarXIcon />
                        </EmptyMedia>
                        <EmptyTitle>Bu haftada dars yo'q</EmptyTitle>
                        <EmptyDescription>Ta'til yoki jadval hali tuzilmagan bo'lishi mumkin.</EmptyDescription>
                    </EmptyHeader>
                </Empty>
            </>
        );
    }

    const rows = schedule === null ? [] : buildRows(schedule);

    return (
        <>
            {stepper}
            <Card className="py-0">
                <CardContent className="px-0">
                    <Table aria-busy={state.kind === 'loading'} className="min-w-[56rem] table-fixed">
                        <TableHeader>
                            <TableRow>
                                <TableHead className="h-auto w-24 py-2 pl-4">Vaqt</TableHead>
                                {(schedule?.days ?? Array.from({ length: 6 }, (_, index) => ({ day_of_week: index + 1, date: addDays(weekStart, index) }))).map((day) => (
                                    <TableHead key={day.date} className={cn('h-auto py-2', day.date === currentDay && 'text-primary')}>
                                        <div>{weekdayName(day.date)}</div>
                                        <div className="text-xs font-normal text-muted-foreground">{dayAndMonth(day.date)}</div>
                                    </TableHead>
                                ))}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {schedule === null &&
                                Array.from({ length: 6 }, (_, index) => (
                                    <TableRow key={index}>
                                        <TableCell className="pl-4" colSpan={7}>
                                            <Skeleton className="h-10 w-full" />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            {schedule !== null &&
                                rows.map((row) => (
                                    <TableRow key={row.startTime} className="align-top">
                                        <TableCell className="pl-4 tabular-nums">
                                            <div className="font-medium">{row.label ? `${row.label}-dars` : 'Qo\'shimcha'}</div>
                                            <div className="text-xs text-muted-foreground">
                                                {row.startTime}–{row.endTime}
                                            </div>
                                        </TableCell>
                                        {schedule.days.map((day) => {
                                            const lessons = schedule.lessons.filter(
                                                (lesson) => lesson.date === day.date && lesson.start_time === row.startTime,
                                            );

                                            return (
                                                <TableCell key={day.date} className="whitespace-normal">
                                                    {lessons.length > 0 ? <LessonCell lessons={lessons} /> : <span className="text-muted-foreground">—</span>}
                                                </TableCell>
                                            );
                                        })}
                                    </TableRow>
                                ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </>
    );
}

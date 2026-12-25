import { getClassAttendance, type AttendanceStatus } from '@/api/academic';
import { DateStepper } from '@/components/academic/date-stepper';
import { LoadError } from '@/components/academic/load-error';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useApiData } from '@/hooks/use-api-data';
import { addDays, dayAndMonth, today, weekdayName } from '@/lib/dates';

const STATUSES: Record<AttendanceStatus | 'not_marked', { label: string; variant: 'secondary' | 'destructive' | 'outline' | 'ghost' }> = {
    present: { label: 'Keldi', variant: 'secondary' },
    absent: { label: 'Kelmadi', variant: 'destructive' },
    late: { label: 'Kechikdi', variant: 'outline' },
    excused: { label: 'Sababli', variant: 'outline' },
    not_marked: { label: 'Belgilanmagan', variant: 'ghost' },
};

const SUMMARY_ORDER = ['present', 'absent', 'late', 'excused', 'not_marked'] as const;

export function ClassAttendance({ classId, date, onDateChange }: { classId: number; date: string; onDateChange: (date: string) => void }) {
    const { state, retry } = useApiData((signal) => getClassAttendance(classId, date, signal), [classId, date]);
    const attendance = state.kind === 'ready' ? state.data : null;

    return (
        <>
            <DateStepper
                label={`${weekdayName(date)}, ${dayAndMonth(date)}`}
                onPrevious={() => onDateChange(addDays(date, -1))}
                onNext={() => onDateChange(addDays(date, 1))}
                onToday={() => onDateChange(today())}
                previousLabel="Oldingi kun"
                nextLabel="Keyingi kun"
            />

            {state.kind === 'error' && <LoadError onRetry={retry} />}

            {state.kind !== 'error' && (
                <>
                    <section aria-label="Kun yakuni" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                        {SUMMARY_ORDER.map((status) => (
                            <Card key={status}>
                                <CardHeader>
                                    <CardDescription>{STATUSES[status].label}</CardDescription>
                                    <CardTitle className="text-3xl tabular-nums">
                                        {attendance === null ? <Skeleton className="h-8 w-10" /> : attendance.summary[status]}
                                    </CardTitle>
                                </CardHeader>
                            </Card>
                        ))}
                    </section>

                    <Card className="py-0">
                        <CardContent className="px-0">
                            <Table aria-busy={state.kind === 'loading'}>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-12 pl-4">№</TableHead>
                                        <TableHead>F.I.Sh.</TableHead>
                                        <TableHead>Holat</TableHead>
                                        <TableHead className="pr-4">Izoh</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {attendance === null &&
                                        Array.from({ length: 10 }, (_, index) => (
                                            <TableRow key={index}>
                                                <TableCell className="pl-4" colSpan={4}>
                                                    <Skeleton className="h-5 w-full" />
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    {attendance?.students.map((student, index) => {
                                        const status = STATUSES[student.attendance?.status ?? 'not_marked'];

                                        return (
                                            <TableRow key={student.id}>
                                                <TableCell className="pl-4 text-muted-foreground tabular-nums">{index + 1}</TableCell>
                                                <TableCell className="font-medium">{student.full_name}</TableCell>
                                                <TableCell>
                                                    <Badge variant={status.variant}>{status.label}</Badge>
                                                </TableCell>
                                                <TableCell className="pr-4 whitespace-normal text-muted-foreground">
                                                    {student.attendance?.comment || '—'}
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </>
            )}
        </>
    );
}

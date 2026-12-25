import { listClassStudents } from '@/api/academic';
import { LoadError } from '@/components/academic/load-error';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useApiData } from '@/hooks/use-api-data';
import { shortDate } from '@/lib/dates';

const GENDERS: Record<string, string> = { male: "O'g'il", female: 'Qiz' };

export function ClassStudents({ classId }: { classId: number }) {
    const { state, retry } = useApiData((signal) => listClassStudents(classId, signal), [classId]);

    if (state.kind === 'error') {
        return <LoadError onRetry={retry} />;
    }

    return (
        <Card className="py-0">
            <CardContent className="px-0">
                <Table aria-busy={state.kind === 'loading'}>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-12 pl-4">№</TableHead>
                            <TableHead>F.I.Sh.</TableHead>
                            <TableHead>ID</TableHead>
                            <TableHead>Jinsi</TableHead>
                            <TableHead className="pr-4">Tug'ilgan sana</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {state.kind === 'loading' &&
                            Array.from({ length: 10 }, (_, index) => (
                                <TableRow key={index}>
                                    <TableCell className="pl-4" colSpan={5}>
                                        <Skeleton className="h-5 w-full" />
                                    </TableCell>
                                </TableRow>
                            ))}
                        {state.kind === 'ready' && state.data.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                                    Bu sinfda hozir o'quvchi yo'q.
                                </TableCell>
                            </TableRow>
                        )}
                        {state.kind === 'ready' &&
                            state.data.map((student, index) => (
                                <TableRow key={student.id}>
                                    <TableCell className="pl-4 text-muted-foreground tabular-nums">{index + 1}</TableCell>
                                    <TableCell className="font-medium">{student.full_name}</TableCell>
                                    <TableCell className="tabular-nums">{student.student_code ?? '—'}</TableCell>
                                    <TableCell>{(student.gender && GENDERS[student.gender]) ?? '—'}</TableCell>
                                    <TableCell className="pr-4 tabular-nums">
                                        {student.date_of_birth ? shortDate(student.date_of_birth) : '—'}
                                    </TableCell>
                                </TableRow>
                            ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}

import { useCallback, useEffect, useState } from 'react';
import {
    ChevronLeftIcon,
    ChevronRightIcon,
    CircleAlertIcon,
    PencilIcon,
    PlusIcon,
    SearchXIcon,
    Trash2Icon,
} from 'lucide-react';
import type { User } from '@/api/auth';
import { deleteUser, listUsers, type UserPage } from '@/api/users';
import { useAuth } from '@/auth/AuthContext';
import { UserFormDialog } from '@/components/user-form-dialog';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const PER_PAGE = 20;
const SEARCH_DELAY_MS = 300;
/** The backend refuses shorter terms: they cannot use its search indexes. */
const MIN_SEARCH_LENGTH = 3;

type ListState = { kind: 'loading' } | { kind: 'ready'; page: UserPage } | { kind: 'error' };
type FormTarget = { mode: 'create' } | { mode: 'edit'; user: User } | null;

export default function UsersPage() {
    const { user: currentUser, updateUser: updateCurrentUser } = useAuth();
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [cursor, setCursor] = useState<string | null>(null);
    const [state, setState] = useState<ListState>({ kind: 'loading' });
    const [reloadKey, setReloadKey] = useState(0);
    const [formTarget, setFormTarget] = useState<FormTarget>(null);
    const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);

    /** Wait for a pause in typing before asking the server. */
    useEffect(() => {
        const timer = window.setTimeout(() => {
            const term = searchInput.trim();

            setSearch(term.length >= MIN_SEARCH_LENGTH ? term : '');
            setCursor(null);
        }, SEARCH_DELAY_MS);

        return () => window.clearTimeout(timer);
    }, [searchInput]);

    useEffect(() => {
        const controller = new AbortController();

        setState({ kind: 'loading' });
        listUsers({ search, cursor, perPage: PER_PAGE }, controller.signal)
            .then((page) => setState({ kind: 'ready', page }))
            .catch(() => {
                if (!controller.signal.aborted) {
                    setState({ kind: 'error' });
                }
            });

        return () => controller.abort();
    }, [search, cursor, reloadKey]);

    const reload = useCallback(() => setReloadKey((current) => current + 1), []);

    function handleSaved(saved: User) {
        if (saved.id === currentUser?.id) {
            updateCurrentUser(saved);
        }
        if (formTarget?.mode === 'create') {
            // A new account is the newest one, so it is on the first page.
            setCursor(null);
        }
        setFormTarget(null);
        reload();
    }

    async function handleDelete() {
        if (deleteTarget === null) {
            return;
        }

        setIsDeleting(true);
        setDeleteError(null);

        try {
            await deleteUser(deleteTarget.id);
            setDeleteTarget(null);
            if (state.kind === 'ready' && state.page.data.length === 1) {
                // The page would be left empty, so go back to the start.
                setCursor(null);
            }
            reload();
        } catch {
            setDeleteError("O'chirib bo'lmadi. Keyinroq qayta urinib ko'ring.");
        } finally {
            setIsDeleting(false);
        }
    }

    const page = state.kind === 'ready' ? state.page : null;
    const typedLength = searchInput.trim().length;
    const isSearchTooShort = typedLength > 0 && typedLength < MIN_SEARCH_LENGTH;

    return (
        <>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-col gap-1">
                    <h1 className="font-heading text-2xl font-semibold tracking-tight">Foydalanuvchilar</h1>
                    <p className="text-sm text-muted-foreground">Hisoblarni qo'shish, tahrirlash va o'chirish.</p>
                </div>
                <Button onClick={() => setFormTarget({ mode: 'create' })}>
                    <PlusIcon data-icon="inline-start" />
                    Foydalanuvchi qo'shish
                </Button>
            </div>

            <div className="flex max-w-sm flex-col gap-2">
                <Input
                    type="search"
                    placeholder="Ism yoki email bo'yicha qidirish"
                    aria-label="Foydalanuvchilarni qidirish"
                    aria-describedby="users-search-hint"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                />
                <p id="users-search-hint" className="text-sm text-muted-foreground" aria-live="polite">
                    {isSearchTooShort ? `Qidirish uchun kamida ${MIN_SEARCH_LENGTH} ta belgi kiriting.` : ''}
                </p>
            </div>

            {state.kind === 'error' && (
                <Alert variant="destructive">
                    <CircleAlertIcon />
                    <AlertTitle>Ro'yxatni yuklab bo'lmadi</AlertTitle>
                    <AlertDescription>Server javob bermadi. Birozdan keyin qayta urinib ko'ring.</AlertDescription>
                    <AlertAction>
                        <Button variant="outline" size="sm" onClick={reload}>
                            Qayta urinish
                        </Button>
                    </AlertAction>
                </Alert>
            )}

            {page !== null && page.data.length === 0 && (
                <Empty className="border">
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <SearchXIcon />
                        </EmptyMedia>
                        <EmptyTitle>Hech kim topilmadi</EmptyTitle>
                        <EmptyDescription>
                            {search ? `"${search}" bo'yicha foydalanuvchi yo'q.` : "Hali foydalanuvchilar yo'q."}
                        </EmptyDescription>
                    </EmptyHeader>
                </Empty>
            )}

            {(state.kind === 'loading' || (page !== null && page.data.length > 0)) && (
                <Card className="py-0">
                    <CardContent className="px-0">
                        <Table aria-busy={state.kind === 'loading'}>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="pl-4">Ism</TableHead>
                                    <TableHead>Email</TableHead>
                                    <TableHead>Rol</TableHead>
                                    <TableHead>Qo'shilgan</TableHead>
                                    <TableHead className="pr-4 text-right">Amallar</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {page === null &&
                                    Array.from({ length: 8 }, (_, index) => (
                                        <TableRow key={index}>
                                            <TableCell className="pl-4" colSpan={5}>
                                                <Skeleton className="h-5 w-full" />
                                            </TableCell>
                                        </TableRow>
                                    ))}

                                {page?.data.map((user) => {
                                    const isSelf = user.id === currentUser?.id;

                                    return (
                                        <TableRow key={user.id}>
                                            <TableCell className="pl-4 font-medium">
                                                {user.name}
                                                {isSelf && <span className="text-muted-foreground"> (siz)</span>}
                                            </TableCell>
                                            <TableCell>{user.email}</TableCell>
                                            <TableCell>
                                                {user.is_admin ? (
                                                    <Badge>Administrator</Badge>
                                                ) : (
                                                    <Badge variant="outline">Foydalanuvchi</Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="tabular-nums">
                                                {user.created_at ? new Date(user.created_at).toLocaleDateString() : '—'}
                                            </TableCell>
                                            <TableCell className="pr-4">
                                                <div className="flex justify-end gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon-sm"
                                                        aria-label={`${user.name}ni tahrirlash`}
                                                        onClick={() => setFormTarget({ mode: 'edit', user })}
                                                    >
                                                        <PencilIcon />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon-sm"
                                                        aria-label={`${user.name}ni o'chirish`}
                                                        disabled={isSelf}
                                                        onClick={() => {
                                                            setDeleteError(null);
                                                            setDeleteTarget(user);
                                                        }}
                                                    >
                                                        <Trash2Icon />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </CardContent>
                    <CardFooter className="justify-end gap-2 border-t py-3">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={!page?.meta.prev_cursor}
                            onClick={() => setCursor(page?.meta.prev_cursor ?? null)}
                        >
                            <ChevronLeftIcon data-icon="inline-start" />
                            Oldingi
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={!page?.meta.next_cursor}
                            onClick={() => setCursor(page?.meta.next_cursor ?? null)}
                        >
                            Keyingi
                            <ChevronRightIcon data-icon="inline-end" />
                        </Button>
                    </CardFooter>
                </Card>
            )}

            {formTarget !== null && (
                <UserFormDialog
                    user={formTarget.mode === 'edit' ? formTarget.user : null}
                    isSelf={formTarget.mode === 'edit' && formTarget.user.id === currentUser?.id}
                    onClose={() => setFormTarget(null)}
                    onSaved={handleSaved}
                />
            )}

            <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => !open && !isDeleting && setDeleteTarget(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Foydalanuvchi o'chirilsinmi?</AlertDialogTitle>
                        <AlertDialogDescription>
                            {deleteTarget?.name} ({deleteTarget?.email}) hisobi va uning barcha sessiyalari o'chiriladi. Bu
                            amalni ortga qaytarib bo'lmaydi.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    {deleteError && (
                        <Alert variant="destructive">
                            <CircleAlertIcon />
                            <AlertDescription>{deleteError}</AlertDescription>
                        </Alert>
                    )}
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>Bekor qilish</AlertDialogCancel>
                        <AlertDialogAction
                            variant="destructive"
                            disabled={isDeleting}
                            onClick={(event) => {
                                // Keep the dialog open until the server has answered.
                                event.preventDefault();
                                void handleDelete();
                            }}
                        >
                            {isDeleting && <Spinner data-icon="inline-start" />}
                            O'chirish
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

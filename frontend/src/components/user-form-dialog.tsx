import { useState, type FormEvent } from 'react';
import { CircleAlertIcon } from 'lucide-react';
import type { User } from '@/api/auth';
import { createUser, updateUser, type UserInput } from '@/api/users';
import { isValidEmail, toFormErrors, type FormErrors } from '@/auth/errors';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';

type UserField = 'name' | 'email' | 'password' | 'password_confirmation' | 'is_admin';

const FIELDS = ['name', 'email', 'password', 'password_confirmation', 'is_admin'] as const;
const MIN_PASSWORD_LENGTH = 8;

interface UserFormDialogProps {
    /** The account being edited, or null to create a new one. */
    user: User | null;
    /** True when the administrator is editing their own account. */
    isSelf: boolean;
    onClose: () => void;
    onSaved: (user: User) => void;
}

/** Mounted only while open, so every opening starts from a clean form. */
export function UserFormDialog({ user, isSelf, onClose, onSaved }: UserFormDialogProps) {
    const isEditing = user !== null;
    const [name, setName] = useState(user?.name ?? '');
    const [email, setEmail] = useState(user?.email ?? '');
    const [password, setPassword] = useState('');
    const [passwordConfirmation, setPasswordConfirmation] = useState('');
    const [isAdmin, setIsAdmin] = useState(user?.is_admin ?? false);
    const [errors, setErrors] = useState<FormErrors<UserField>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const changesPassword = !isEditing || password !== '';
        const validation: FormErrors<UserField> = {};
        if (name.trim() === '') {
            validation.name = 'Ismni kiriting.';
        }
        if (!isValidEmail(email.trim())) {
            validation.email = "Email manzilni to'g'ri kiriting.";
        }
        if (changesPassword) {
            if (password.length < MIN_PASSWORD_LENGTH) {
                validation.password = `Parol kamida ${MIN_PASSWORD_LENGTH} ta belgidan iborat bo'lsin.`;
            } else if (password !== passwordConfirmation) {
                validation.password_confirmation = 'Parollar bir xil emas.';
            }
        }
        if (Object.keys(validation).length > 0) {
            setErrors(validation);
            return;
        }

        const input: UserInput = { name: name.trim(), email: email.trim(), is_admin: isAdmin };
        if (changesPassword) {
            input.password = password;
            input.password_confirmation = passwordConfirmation;
        }

        setErrors({});
        setIsSubmitting(true);

        try {
            onSaved(isEditing ? await updateUser(user.id, input) : await createUser(input));
        } catch (error) {
            setErrors(toFormErrors(error, FIELDS));
            setIsSubmitting(false);
        }
    }

    return (
        <Dialog open onOpenChange={(open) => !open && !isSubmitting && onClose()}>
            <DialogContent className="sm:max-w-md">
                <form onSubmit={handleSubmit} noValidate className="grid gap-4">
                    <DialogHeader>
                        <DialogTitle>{isEditing ? 'Foydalanuvchini tahrirlash' : 'Yangi foydalanuvchi'}</DialogTitle>
                        <DialogDescription>
                            {isEditing
                                ? "Parolni o'zgartirmoqchi bo'lmasangiz, parol maydonlarini bo'sh qoldiring."
                                : "Hisob yaratilgach, foydalanuvchi shu email va parol bilan tizimga kiradi."}
                        </DialogDescription>
                    </DialogHeader>

                    <FieldGroup>
                        {errors.form && (
                            <Alert variant="destructive">
                                <CircleAlertIcon />
                                <AlertDescription>{errors.form}</AlertDescription>
                            </Alert>
                        )}

                        <Field data-invalid={errors.name ? true : undefined}>
                            <FieldLabel htmlFor="user-name">Ism</FieldLabel>
                            <Input
                                id="user-name"
                                autoComplete="off"
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                aria-invalid={errors.name ? true : undefined}
                                disabled={isSubmitting}
                            />
                            {errors.name && <FieldError>{errors.name}</FieldError>}
                        </Field>

                        <Field data-invalid={errors.email ? true : undefined}>
                            <FieldLabel htmlFor="user-email">Email</FieldLabel>
                            <Input
                                id="user-email"
                                type="email"
                                autoComplete="off"
                                placeholder="ism@example.com"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                aria-invalid={errors.email ? true : undefined}
                                disabled={isSubmitting}
                            />
                            {errors.email && <FieldError>{errors.email}</FieldError>}
                        </Field>

                        <Field data-invalid={errors.password ? true : undefined}>
                            <FieldLabel htmlFor="user-password">{isEditing ? 'Yangi parol' : 'Parol'}</FieldLabel>
                            <Input
                                id="user-password"
                                type="password"
                                autoComplete="new-password"
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                aria-invalid={errors.password ? true : undefined}
                                disabled={isSubmitting}
                            />
                            {errors.password ? (
                                <FieldError>{errors.password}</FieldError>
                            ) : (
                                <FieldDescription>
                                    {isEditing
                                        ? "O'zgartirilsa, foydalanuvchi boshqa qurilmalardan chiqarib yuboriladi."
                                        : `Kamida ${MIN_PASSWORD_LENGTH} ta belgi.`}
                                </FieldDescription>
                            )}
                        </Field>

                        <Field data-invalid={errors.password_confirmation ? true : undefined}>
                            <FieldLabel htmlFor="user-password-confirmation">Parolni takrorlang</FieldLabel>
                            <Input
                                id="user-password-confirmation"
                                type="password"
                                autoComplete="new-password"
                                value={passwordConfirmation}
                                onChange={(event) => setPasswordConfirmation(event.target.value)}
                                aria-invalid={errors.password_confirmation ? true : undefined}
                                disabled={isSubmitting}
                            />
                            {errors.password_confirmation && <FieldError>{errors.password_confirmation}</FieldError>}
                        </Field>

                        <Field
                            orientation="horizontal"
                            data-invalid={errors.is_admin ? true : undefined}
                            data-disabled={isSelf ? true : undefined}
                        >
                            <FieldContent>
                                <FieldLabel htmlFor="user-is-admin">Administrator</FieldLabel>
                                {errors.is_admin ? (
                                    <FieldError>{errors.is_admin}</FieldError>
                                ) : (
                                    <FieldDescription>
                                        {isSelf
                                            ? "O'z huquqingizni o'zingiz olib tashlay olmaysiz."
                                            : 'Foydalanuvchilarni boshqara oladi.'}
                                    </FieldDescription>
                                )}
                            </FieldContent>
                            <Switch
                                id="user-is-admin"
                                checked={isAdmin}
                                onCheckedChange={setIsAdmin}
                                aria-invalid={errors.is_admin ? true : undefined}
                                disabled={isSubmitting || isSelf}
                            />
                        </Field>
                    </FieldGroup>

                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button" variant="outline" disabled={isSubmitting}>
                                Bekor qilish
                            </Button>
                        </DialogClose>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting && <Spinner data-icon="inline-start" />}
                            {isEditing ? 'Saqlash' : 'Yaratish'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { CircleAlertIcon } from 'lucide-react';
import { useAuth } from '@/auth/AuthContext';
import { isValidEmail, toFormErrors, type FormErrors } from '@/auth/errors';
import { AuthShell } from '@/components/auth-shell';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';

type RegisterField = 'name' | 'email' | 'password' | 'password_confirmation';

const FIELDS = ['name', 'email', 'password', 'password_confirmation'] as const;
const MIN_PASSWORD_LENGTH = 8;

export default function RegisterPage() {
    const { register } = useAuth();
    const navigate = useNavigate();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirmation, setPasswordConfirmation] = useState('');
    const [errors, setErrors] = useState<FormErrors<RegisterField>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const validation: FormErrors<RegisterField> = {};
        if (name.trim() === '') {
            validation.name = 'Ismingizni kiriting.';
        }
        if (!isValidEmail(email.trim())) {
            validation.email = "Email manzilni to'g'ri kiriting.";
        }
        if (password.length < MIN_PASSWORD_LENGTH) {
            validation.password = `Parol kamida ${MIN_PASSWORD_LENGTH} ta belgidan iborat bo'lsin.`;
        } else if (password !== passwordConfirmation) {
            validation.password_confirmation = 'Parollar bir xil emas.';
        }
        if (Object.keys(validation).length > 0) {
            setErrors(validation);
            return;
        }

        setErrors({});
        setIsSubmitting(true);

        try {
            await register({
                name: name.trim(),
                email: email.trim(),
                password,
                password_confirmation: passwordConfirmation,
            });
            navigate('/', { replace: true });
        } catch (error) {
            setErrors(toFormErrors(error, FIELDS));
            setIsSubmitting(false);
        }
    }

    return (
        <AuthShell
            title="Ro'yxatdan o'tish"
            description="Yangi hisob yaratish uchun ma'lumotlaringizni kiriting."
            footer={
                <span>
                    Hisobingiz bormi?{' '}
                    <Link to="/login" className="text-foreground underline underline-offset-4">
                        Tizimga kiring
                    </Link>
                </span>
            }
        >
            <form onSubmit={handleSubmit} noValidate>
                <FieldGroup>
                    {errors.form && (
                        <Alert variant="destructive">
                            <CircleAlertIcon />
                            <AlertDescription>{errors.form}</AlertDescription>
                        </Alert>
                    )}

                    <Field data-invalid={errors.name ? true : undefined}>
                        <FieldLabel htmlFor="name">Ism</FieldLabel>
                        <Input
                            id="name"
                            autoComplete="name"
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            aria-invalid={errors.name ? true : undefined}
                            disabled={isSubmitting}
                            autoFocus
                        />
                        {errors.name && <FieldError>{errors.name}</FieldError>}
                    </Field>

                    <Field data-invalid={errors.email ? true : undefined}>
                        <FieldLabel htmlFor="email">Email</FieldLabel>
                        <Input
                            id="email"
                            type="email"
                            autoComplete="email"
                            placeholder="ism@example.com"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            aria-invalid={errors.email ? true : undefined}
                            disabled={isSubmitting}
                        />
                        {errors.email && <FieldError>{errors.email}</FieldError>}
                    </Field>

                    <Field data-invalid={errors.password ? true : undefined}>
                        <FieldLabel htmlFor="password">Parol</FieldLabel>
                        <Input
                            id="password"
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
                            <FieldDescription>Kamida {MIN_PASSWORD_LENGTH} ta belgi.</FieldDescription>
                        )}
                    </Field>

                    <Field data-invalid={errors.password_confirmation ? true : undefined}>
                        <FieldLabel htmlFor="password_confirmation">Parolni takrorlang</FieldLabel>
                        <Input
                            id="password_confirmation"
                            type="password"
                            autoComplete="new-password"
                            value={passwordConfirmation}
                            onChange={(event) => setPasswordConfirmation(event.target.value)}
                            aria-invalid={errors.password_confirmation ? true : undefined}
                            disabled={isSubmitting}
                        />
                        {errors.password_confirmation && <FieldError>{errors.password_confirmation}</FieldError>}
                    </Field>

                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting && <Spinner data-icon="inline-start" />}
                        Hisob yaratish
                    </Button>
                </FieldGroup>
            </form>
        </AuthShell>
    );
}

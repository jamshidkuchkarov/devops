import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { CircleAlertIcon } from 'lucide-react';
import { useAuth } from '@/auth/AuthContext';
import { isValidEmail, toFormErrors, type FormErrors } from '@/auth/errors';
import { AuthShell } from '@/components/auth-shell';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';

type LoginField = 'email' | 'password';

const FIELDS = ['email', 'password'] as const;

export default function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState<FormErrors<LoginField>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const redirectTo = (location.state as { from?: string } | null)?.from ?? '/';

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const validation: FormErrors<LoginField> = {};
        if (!isValidEmail(email.trim())) {
            validation.email = "Email manzilni to'g'ri kiriting.";
        }
        if (password === '') {
            validation.password = 'Parolni kiriting.';
        }
        if (Object.keys(validation).length > 0) {
            setErrors(validation);
            return;
        }

        setErrors({});
        setIsSubmitting(true);

        try {
            await login({ email: email.trim(), password });
            navigate(redirectTo, { replace: true });
        } catch (error) {
            setErrors(toFormErrors(error, FIELDS));
            setIsSubmitting(false);
        }
    }

    return (
        <AuthShell
            title="Tizimga kirish"
            description="Hisobingizga kirish uchun email va parolni kiriting."
            footer={
                <span>
                    Hisobingiz yo'qmi?{' '}
                    <Link to="/register" className="text-foreground underline underline-offset-4">
                        Ro'yxatdan o'ting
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
                            autoFocus
                        />
                        {errors.email && <FieldError>{errors.email}</FieldError>}
                    </Field>

                    <Field data-invalid={errors.password ? true : undefined}>
                        <FieldLabel htmlFor="password">Parol</FieldLabel>
                        <Input
                            id="password"
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            aria-invalid={errors.password ? true : undefined}
                            disabled={isSubmitting}
                        />
                        {errors.password && <FieldError>{errors.password}</FieldError>}
                    </Field>

                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting && <Spinner data-icon="inline-start" />}
                        Kirish
                    </Button>
                </FieldGroup>
            </form>
        </AuthShell>
    );
}

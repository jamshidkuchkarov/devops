import type { ReactNode } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

interface AuthShellProps {
    title: string;
    description: string;
    footer: ReactNode;
    children: ReactNode;
}

/** The centered card shared by the sign-in and sign-up pages. */
export function AuthShell({ title, description, footer, children }: AuthShellProps) {
    return (
        <main className="flex min-h-svh items-center justify-center bg-muted p-6">
            <Card className="w-full max-w-sm">
                <CardHeader>
                    <CardTitle>{title}</CardTitle>
                    <CardDescription>{description}</CardDescription>
                </CardHeader>
                <CardContent>{children}</CardContent>
                <CardFooter className="justify-center text-sm text-muted-foreground">{footer}</CardFooter>
            </Card>
        </main>
    );
}

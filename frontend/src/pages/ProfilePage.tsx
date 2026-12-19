import { useState } from 'react';
import { LogOutIcon } from 'lucide-react';
import { useAuth } from '@/auth/AuthContext';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { getInitials } from '@/lib/navigation';

export default function ProfilePage() {
    const { user, logout } = useAuth();
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    if (user === null) {
        return null;
    }

    async function handleLogout() {
        setIsLoggingOut(true);
        await logout().catch(() => undefined);
    }

    return (
        <Card className="max-w-xl">
            <CardHeader>
                <div className="flex items-center gap-3">
                    <Avatar size="lg">
                        <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                    </Avatar>
                    <div className="grid gap-1">
                        <CardTitle>{user.name}</CardTitle>
                        <CardDescription className="truncate">{user.email}</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm">
                    <dt className="text-muted-foreground">Ism</dt>
                    <dd>{user.name}</dd>
                    <dt className="text-muted-foreground">Email</dt>
                    <dd className="truncate">{user.email}</dd>
                    <dt className="text-muted-foreground">Ro'yxatdan o'tgan</dt>
                    <dd>{user.created_at ? new Date(user.created_at).toLocaleDateString() : '—'}</dd>
                </dl>
            </CardContent>
            <CardFooter>
                <Button variant="outline" onClick={handleLogout} disabled={isLoggingOut}>
                    {isLoggingOut ? <Spinner data-icon="inline-start" /> : <LogOutIcon data-icon="inline-start" />}
                    Chiqish
                </Button>
            </CardFooter>
        </Card>
    );
}

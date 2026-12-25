import { CircleAlertIcon } from 'lucide-react';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

export function LoadError({ onRetry }: { onRetry: () => void }) {
    return (
        <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertTitle>Ma'lumotlarni yuklab bo'lmadi</AlertTitle>
            <AlertDescription>Server javob bermadi. Birozdan keyin qayta urinib ko'ring.</AlertDescription>
            <AlertAction>
                <Button variant="outline" size="sm" onClick={onRetry}>
                    Qayta urinish
                </Button>
            </AlertAction>
        </Alert>
    );
}

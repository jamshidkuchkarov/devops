import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface DateStepperProps {
    label: string;
    onPrevious: () => void;
    onNext: () => void;
    onToday: () => void;
    previousLabel: string;
    nextLabel: string;
}

/** "‹  21–26-dekabr  ›  Bugun": steps a week or a day at a time. */
export function DateStepper({ label, onPrevious, onNext, onToday, previousLabel, nextLabel }: DateStepperProps) {
    return (
        <div className="flex items-center gap-2">
            <Button variant="outline" size="icon-sm" onClick={onPrevious} aria-label={previousLabel}>
                <ChevronLeftIcon />
            </Button>
            <span className="min-w-40 text-center text-sm font-medium tabular-nums" aria-live="polite">
                {label}
            </span>
            <Button variant="outline" size="icon-sm" onClick={onNext} aria-label={nextLabel}>
                <ChevronRightIcon />
            </Button>
            <Button variant="ghost" size="sm" onClick={onToday}>
                Bugun
            </Button>
        </div>
    );
}

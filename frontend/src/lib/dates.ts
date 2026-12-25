/** Dates travel as YYYY-MM-DD in local time, the format the API expects. */
export function toIsoDate(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${date.getFullYear()}-${month}-${day}`;
}

export function parseIsoDate(value: string): Date {
    const [year, month, day] = value.split('-').map(Number);

    return new Date(year, month - 1, day);
}

export function addDays(value: string, days: number): string {
    const date = parseIsoDate(value);
    date.setDate(date.getDate() + days);

    return toIsoDate(date);
}

export function today(): string {
    return toIsoDate(new Date());
}

const WEEKDAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];

/** "Dushanba" */
export function weekdayName(value: string): string {
    return WEEKDAYS[parseIsoDate(value).getDay()];
}

/** "21-dekabr" */
export function dayAndMonth(value: string): string {
    const date = parseIsoDate(value);

    return `${date.getDate()}-${MONTHS[date.getMonth()]}`;
}

/** "21.12.2026" */
export function shortDate(value: string): string {
    const date = parseIsoDate(value);

    return `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}.${date.getFullYear()}`;
}

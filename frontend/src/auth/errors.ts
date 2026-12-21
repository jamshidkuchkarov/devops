import { ApiError } from '@/api/client';

export type FormErrors<Field extends string> = Partial<Record<Field | 'form', string>>;

/** Server messages arrive in English; the ones users actually hit are shown in Uzbek. */
const KNOWN_MESSAGES: Record<string, string> = {
    'These credentials do not match our records.': "Email yoki parol noto'g'ri.",
    'The email has already been taken.': "Bu email allaqachon ro'yxatdan o'tgan.",
    'The password field confirmation does not match.': 'Parollar bir xil emas.',
    'The password field must be at least 8 characters.': "Parol kamida 8 ta belgidan iborat bo'lsin.",
    'The email field must be a valid email address.': "Email manzil noto'g'ri.",
    'You cannot remove your own administrator rights.': "O'zingizning administrator huquqingizni olib tashlay olmaysiz.",
};

export function toFormErrors<Field extends string>(error: unknown, fields: readonly Field[]): FormErrors<Field> {
    const result: Partial<Record<string, string>> = {};

    if (!(error instanceof ApiError)) {
        result.form = "Serverga ulanib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring.";
    } else if (error.status === 429) {
        result.form = "Juda ko'p urinish bo'ldi. Bir daqiqadan keyin qayta urinib ko'ring.";
    } else if (error.status !== 422) {
        result.form = "Kutilmagan xato yuz berdi. Keyinroq qayta urinib ko'ring.";
    } else {
        for (const field of fields) {
            const message = error.errors[field]?.[0];

            if (message) {
                result[field] = KNOWN_MESSAGES[message] ?? message;
            }
        }

        if (Object.keys(result).length === 0) {
            result.form = KNOWN_MESSAGES[error.message] ?? error.message;
        }
    }

    return result as FormErrors<Field>;
}

export function isValidEmail(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

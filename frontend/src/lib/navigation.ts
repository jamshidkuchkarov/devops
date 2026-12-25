import { GraduationCapIcon, LayoutDashboardIcon, UserRoundIcon, UsersIcon, type LucideIcon } from 'lucide-react';
import type { User } from '@/api/auth';

export interface NavigationItem {
    title: string;
    path: string;
    icon: LucideIcon;
    /** Shown only to administrators; the backend enforces the same rule. */
    adminOnly?: boolean;
}

/** Pages of the panel. The sidebar and the header title are both built from this list. */
export const NAVIGATION: readonly NavigationItem[] = [
    { title: 'Dashboard', path: '/', icon: LayoutDashboardIcon },
    { title: "Ta'lim", path: '/academic', icon: GraduationCapIcon, adminOnly: true },
    { title: 'Foydalanuvchilar', path: '/users', icon: UsersIcon, adminOnly: true },
    { title: 'Profil', path: '/profile', icon: UserRoundIcon },
];

export function getNavigationFor(user: User | null): NavigationItem[] {
    return NAVIGATION.filter((item) => !item.adminOnly || user?.is_admin === true);
}

/** True when the page at `pathname` belongs to `item`, including its sub-pages (/academic/classes/5). */
export function isNavigationItemActive(item: NavigationItem, pathname: string): boolean {
    return item.path === '/' ? pathname === '/' : pathname === item.path || pathname.startsWith(`${item.path}/`);
}

export function findNavigationItem(pathname: string): NavigationItem | undefined {
    return NAVIGATION.find((item) => isNavigationItemActive(item, pathname));
}

/** "Ali Valiyev" -> "AV", for the avatar fallback. */
export function getInitials(name: string): string {
    const words = name.trim().split(/\s+/).filter(Boolean);
    const letters = words.length > 1 ? [words[0][0], words[words.length - 1][0]] : [(words[0] ?? '?').slice(0, 2)];

    return letters.join('').toUpperCase();
}

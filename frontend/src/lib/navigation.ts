import { LayoutDashboardIcon, UserRoundIcon, type LucideIcon } from 'lucide-react';

export interface NavigationItem {
    title: string;
    path: string;
    icon: LucideIcon;
}

/** Pages of the panel. The sidebar and the header title are both built from this list. */
export const NAVIGATION: readonly NavigationItem[] = [
    { title: 'Dashboard', path: '/', icon: LayoutDashboardIcon },
    { title: 'Profil', path: '/profile', icon: UserRoundIcon },
];

export function findNavigationItem(pathname: string): NavigationItem | undefined {
    return NAVIGATION.find((item) => item.path === pathname);
}

/** "Ali Valiyev" -> "AV", for the avatar fallback. */
export function getInitials(name: string): string {
    const words = name.trim().split(/\s+/).filter(Boolean);
    const letters = words.length > 1 ? [words[0][0], words[words.length - 1][0]] : [(words[0] ?? '?').slice(0, 2)];

    return letters.join('').toUpperCase();
}

import { BoxIcon } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '@/auth/AuthContext';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarRail,
    useSidebar,
} from '@/components/ui/sidebar';
import { getNavigationFor, isNavigationItemActive } from '@/lib/navigation';

export function AppSidebar() {
    const { pathname } = useLocation();
    const { setOpenMobile } = useSidebar();
    const { user } = useAuth();

    return (
        <Sidebar collapsible="icon">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link to="/" onClick={() => setOpenMobile(false)}>
                                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                                    <BoxIcon />
                                </div>
                                <div className="grid flex-1 text-left text-sm leading-tight">
                                    <span className="truncate font-heading font-semibold">Devops</span>
                                    <span className="truncate text-xs text-muted-foreground">Boshqaruv paneli</span>
                                </div>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupLabel>Menyu</SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu>
                            {getNavigationFor(user).map((item) => (
                                <SidebarMenuItem key={item.path}>
                                    <SidebarMenuButton asChild isActive={isNavigationItemActive(item, pathname)} tooltip={item.title}>
                                        <Link to={item.path} onClick={() => setOpenMobile(false)}>
                                            <item.icon />
                                            <span>{item.title}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>

            <SidebarRail />
        </Sidebar>
    );
}

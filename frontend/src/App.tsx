import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { Spinner } from '@/components/ui/spinner';
import { TooltipProvider } from '@/components/ui/tooltip';
import PanelLayout from '@/layouts/PanelLayout';
import AcademicPage from '@/pages/AcademicPage';
import ClassPage from '@/pages/ClassPage';
import DashboardPage from '@/pages/DashboardPage';
import LoginPage from '@/pages/LoginPage';
import ProfilePage from '@/pages/ProfilePage';
import RegisterPage from '@/pages/RegisterPage';
import UsersPage from '@/pages/UsersPage';

function FullPageSpinner() {
    return (
        <div className="flex min-h-svh items-center justify-center bg-muted" role="status" aria-label="Yuklanmoqda">
            <Spinner className="size-6" />
        </div>
    );
}

/** Pages that need a signed-in user; everyone else is sent to the sign-in page. */
function RequireAuth() {
    const { user, isLoading } = useAuth();
    const location = useLocation();

    if (isLoading) {
        return <FullPageSpinner />;
    }

    if (user === null) {
        return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    }

    return <Outlet />;
}

/** Pages for administrators; the backend refuses everyone else anyway. */
function RequireAdmin() {
    const { user } = useAuth();

    if (user?.is_admin !== true) {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
}

/** Sign-in and sign-up pages; a signed-in user has no business there. */
function GuestOnly() {
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return <FullPageSpinner />;
    }

    if (user !== null) {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
}

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <TooltipProvider>
                    <Routes>
                    <Route element={<GuestOnly />}>
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/register" element={<RegisterPage />} />
                    </Route>
                    <Route element={<RequireAuth />}>
                        <Route element={<PanelLayout />}>
                            <Route path="/" element={<DashboardPage />} />
                            <Route path="/profile" element={<ProfilePage />} />
                            <Route element={<RequireAdmin />}>
                                <Route path="/academic" element={<AcademicPage />} />
                                <Route path="/academic/classes/:classId" element={<ClassPage />} />
                                <Route path="/users" element={<UsersPage />} />
                            </Route>
                        </Route>
                    </Route>
                    <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </TooltipProvider>
            </AuthProvider>
        </BrowserRouter>
    );
}

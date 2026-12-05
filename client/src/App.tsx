
import React, { lazy, Suspense } from 'react';
import { Toaster } from 'sonner';

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom';

import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

import { TEAMS_ENABLED } from './config/features';
import { SmoothScroll } from './components/SmoothScroll';

import AnimatedLoadingSkeleton from './components/ui/AnimatedLoadingSkeleton';

import './styles/admin-notifications.css';

// ============================================
// SHARED COMPONENTS
// ============================================

import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';

// ============================================
// LAZY LOADED MARKETPLACE PAGES
// ============================================

const GuestHome = lazy(() =>
  import('./pages/GuestHome').then((module) => ({
    default: module.GuestHome,
  }))
);

const BuyPage = lazy(() =>
  import('./pages/BuyPage').then((module) => ({
    default: module.BuyPage,
  }))
);

const SellPage = lazy(() =>
  import('./pages/SellPage').then((module) => ({
    default: module.SellPage,
  }))
);

const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage').then((module) => ({
    default: module.ProductDetailPage,
  }))
);

// Experimental homepage — development only

const ExperimentalHome = import.meta.env.DEV
  ? lazy(() => import('./pages/ExperimentalHomePage'))
  : null;

// ============================================
// USER ACCOUNT PAGES
// ============================================

const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((module) => ({
    default: module.ProfilePage,
  }))
);

const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((module) => ({
    default: module.SettingsPage,
  }))
);

// ============================================
// AUTHENTICATION PAGES
// ============================================

const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((module) => ({
    default: module.LoginPage,
  }))
);

const SignupPage = lazy(() =>
  import('./pages/SignupPage').then((module) => ({
    default: module.SignupPage,
  }))
);

// ============================================
// CAMPUS HERO PAGES
// ============================================

const CampusHeroesPage = lazy(() =>
  import('./pages/CampusHeroesPage').then((module) => ({
    default: module.CampusHeroesPage,
  }))
);

const CampusHeroDashboardPage = lazy(() =>
  import('./pages/CampusHeroDashboardPage').then((module) => ({
    default: module.CampusHeroDashboardPage,
  }))
);

// ============================================
// CAMPUS HERO MANAGER PAGES
// ============================================

const HeroManagerLoginPage = lazy(() =>
  import('./pages/HeroManagerLoginPage').then((module) => ({
    default: module.HeroManagerLoginPage,
  }))
);

const HeroManagerDashboardPage = lazy(() =>
  import('./pages/HeroManagerDashboardPage').then((module) => ({
    default: module.HeroManagerDashboardPage,
  }))
);

// ============================================
// ADMIN DASHBOARD
// ============================================

const AdminDashboard = lazy(() =>
  import('./pages/admin/AdminDashboard').then((module) => ({
    default: module.AdminDashboard,
  }))
);

// ============================================
// HACKATHON PAGES
// Preserved for future release
// ============================================

const FindTeammatesPage = lazy(() =>
  import('./pages/FindTeammatesPage').then((module) => ({
    default: module.FindTeammatesPage,
  }))
);

const CreateTeamPage = lazy(() =>
  import('./pages/CreateTeamPage').then((module) => ({
    default: module.CreateTeamPage,
  }))
);

const TeamDetailPage = lazy(() =>
  import('./pages/TeamDetailPage').then((module) => ({
    default: module.TeamDetailPage,
  }))
);

const MyTeamsPage = lazy(() =>
  import('./pages/MyTeamsPage').then((module) => ({
    default: module.MyTeamsPage,
  }))
);

const SoloPostsPage = lazy(() =>
  import('./pages/SoloPostsPage').then((module) => ({
    default: module.SoloPostsPage,
  }))
);

const CreateSoloPostPage = lazy(() =>
  import('./pages/CreateSoloPostPage').then((module) => ({
    default: module.CreateSoloPostPage,
  }))
);

// ============================================
// SHARED ANIMATED LOADING SCREEN
// ============================================

const LoadingScreen: React.FC<{
  message?: string;
  fullScreen?: boolean;
}> = ({
  message = 'Finding your next college essential...',
  fullScreen = true,
}) => {
    return (
      <AnimatedLoadingSkeleton
        message={message}
        fullScreen={fullScreen}
      />
    );
  };

// ============================================
// CAMPUS HERO MANAGER ROUTE PROTECTION
// ============================================

const HeroManagerRoute: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <LoadingScreen message="Loading Manager Workspace..." />
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/hero-manager/login"
        replace
      />
    );
  }

  // The Manager Dashboard verifies active college
  // assignments through the backend before
  // displaying private operational data.

  return <>{children}</>;
};

// ============================================
// ADMIN ROUTE PROTECTION
// ============================================

const AdminRoute: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <LoadingScreen message="Loading Admin Workspace..." />
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Dedicated managers cannot access Admin Panel.

  if (user.role === 'HERO_MANAGER') {
    return (
      <Navigate
        to="/hero-manager"
        replace
      />
    );
  }

  // Only global admins can access Admin Panel.

  if (user.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

// ============================================
// LOGGED-IN USER ROUTE PROTECTION
// ============================================

const ProtectedRoute: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Dedicated managers cannot access normal
  // marketplace user pages.

  if (user.role === 'HERO_MANAGER') {
    return (
      <Navigate
        to="/hero-manager"
        replace
      />
    );
  }

  return <>{children}</>;
};

// ============================================
// CAMPUS HERO ROUTE PROTECTION
// ============================================

const HeroRoute: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <LoadingScreen message="Loading Campus Hero Workspace..." />
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === 'HERO_MANAGER') {
    return (
      <Navigate
        to="/hero-manager"
        replace
      />
    );
  }

  // Only Campus Heroes and global admins
  // can access the individual Hero Dashboard.

  if (
    user.role !== 'CAMPUS_HERO' &&
    user.role !== 'ADMIN'
  ) {
    return (
      <Navigate
        to="/campus-heroes"
        replace
      />
    );
  }

  return <>{children}</>;
};

// ============================================
// MAIN APPLICATION ROUTES
// ============================================

const AppRoutes: React.FC = () => {
  const location = useLocation();

  const { user, isLoading } = useAuth();

  const pathname =
    location.pathname
      .replace(/\/+$/, '')
      .toLowerCase() || '/';

  // Dedicated Manager pages.

  const isHeroManagerPage =
    pathname === '/hero-manager' ||
    pathname === '/hero-manager/login';

  // Temporarily disable all hackathon pages.

  const isHackathonRoute =
    /^\/(?:find-teammates|teams|my-teams|find-students|students)(?:\/|$)/i.test(
      pathname
    );

  // ==========================================
  // INITIAL AUTHENTICATION LOADING
  // ==========================================

  if (isLoading) {
    return (
      <LoadingScreen
        message="Getting KampusMart ready for you..."
        fullScreen={true}
      />
    );
  }

  // ==========================================
  // RESTRICT DEDICATED MANAGER ACCOUNTS
  // ==========================================

  if (
    user?.role === 'HERO_MANAGER' &&
    !isHeroManagerPage
  ) {
    return (
      <Navigate
        to="/hero-manager"
        replace
      />
    );
  }

  // Block direct access to paused hackathon routes.

  if (!TEAMS_ENABLED && isHackathonRoute) {
    return <Navigate to="/buy" replace />;
  }

  return (
    <div
      className="
        min-h-screen
        flex
        flex-col

        bg-[#090B09]
        dark:bg-[#090B09]
        light:bg-[#F7F8F2]

        text-[#F5F7F0]
        dark:text-[#F5F7F0]
        light:text-[#171B13]

        selection:bg-[#C6DE41]
        selection:text-[#090B09]

        transition-colors
        duration-200
      "
    >
      {/* ======================================
          GLOBAL NAVBAR
      ====================================== */}

      {!isHeroManagerPage && <Navbar />}

      {/* ======================================
          MAIN CONTENT
      ====================================== */}

      <main
        className={`flex-grow min-w-0 ${isHeroManagerPage
            ? 'pb-0'
            : 'pb-20 md:pb-0'
          }`}
      >
        {/* Animated loader while page code downloads */}

        <Suspense
          fallback={
            <div className="flex min-h-[75vh] items-center justify-center">
              <LoadingScreen
                message="Opening your KampusMart experience..."
                fullScreen={false}
              />
            </div>
          }
        >
          <Routes>
            {/* ==================================
                EXPERIMENTAL HOMEPAGE
                Development only
            ================================== */}

            {ExperimentalHome && (
              <Route
                path="/experimental-home"
                element={<ExperimentalHome />}
              />
            )}

            {/* ==================================
                HOMEPAGE
            ================================== */}

            <Route
              path="/"
              element={<GuestHome />}
            />

            {/* ==================================
                MARKETPLACE
            ================================== */}

            <Route
              path="/buy"
              element={<BuyPage />}
            />

            <Route
              path="/buy/:productId"
              element={<ProductDetailPage />}
            />

            <Route
              path="/sell"
              element={
                <ProtectedRoute>
                  <SellPage />
                </ProtectedRoute>
              }
            />

            {/* ==================================
                USER ACCOUNT
            ================================== */}

            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />

            {/* ==================================
                NORMAL AUTHENTICATION
            ================================== */}

            <Route
              path="/login"
              element={<LoginPage />}
            />

            <Route
              path="/signup"
              element={<SignupPage />}
            />

            {/* ==================================
                CAMPUS HERO PUBLIC PAGE
            ================================== */}

            <Route
              path="/campus-heroes"
              element={<CampusHeroesPage />}
            />

            {/* ==================================
                CAMPUS HERO DASHBOARD
            ================================== */}

            <Route
              path="/hero-dashboard"
              element={
                <HeroRoute>
                  <CampusHeroDashboardPage />
                </HeroRoute>
              }
            />

            {/* Preserve previous Hero Dashboard URLs */}

            <Route
              path="/hero/dashboard"
              element={
                <Navigate
                  to="/hero-dashboard"
                  replace
                />
              }
            />

            <Route
              path="/campus-hero-dashboard"
              element={
                <Navigate
                  to="/hero-dashboard"
                  replace
                />
              }
            />

            {/* ==================================
                CAMPUS HERO MANAGER LOGIN
            ================================== */}

            <Route
              path="/hero-manager/login"
              element={<HeroManagerLoginPage />}
            />

            {/* ==================================
                CAMPUS HERO MANAGER DASHBOARD
            ================================== */}

            <Route
              path="/hero-manager"
              element={
                <HeroManagerRoute>
                  <HeroManagerDashboardPage />
                </HeroManagerRoute>
              }
            />

            {/* ==================================
                GLOBAL ADMIN PANEL
            ================================== */}

            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              }
            />

            <Route
              path="/admin/*"
              element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              }
            />

            {/* ==================================
                HACKATHON FEATURES
                Preserved for future release
            ================================== */}

            {TEAMS_ENABLED && (
              <>
                <Route
                  path="/find-teammates"
                  element={<FindTeammatesPage />}
                />

                <Route
                  path="/teams/create"
                  element={
                    <ProtectedRoute>
                      <CreateTeamPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/teams/:id"
                  element={<TeamDetailPage />}
                />

                <Route
                  path="/my-teams"
                  element={
                    <ProtectedRoute>
                      <MyTeamsPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/find-students"
                  element={<SoloPostsPage />}
                />

                <Route
                  path="/students/create"
                  element={
                    <ProtectedRoute>
                      <CreateSoloPostPage />
                    </ProtectedRoute>
                  }
                />
              </>
            )}

            {/* ==================================
                INVALID ROUTE FALLBACK
            ================================== */}

            <Route
              path="*"
              element={
                <Navigate
                  to={
                    user?.role === 'HERO_MANAGER'
                      ? '/hero-manager'
                      : '/'
                  }
                  replace
                />
              }
            />
          </Routes>
        </Suspense>
      </main>

      {/* ======================================
          GLOBAL FOOTER
      ====================================== */}

      {!isHeroManagerPage && <Footer />}
    </div>
  );
};

// ============================================
// ROOT APPLICATION
// ============================================

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <SmoothScroll>
          <AuthProvider>

            <AppRoutes />

            {/* Global toast notifications */}

            <Toaster
              position="top-right"
              richColors
              closeButton
              duration={5000}
              visibleToasts={3}
              offset={{
                top: 90,
                right: 20,
              }}
            />

          </AuthProvider>
        </SmoothScroll>
      </BrowserRouter>
    </ThemeProvider>
  );
};

export default App;

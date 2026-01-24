import { useEffect, useState } from 'react';
import { RouterProvider, createRouter, createRoute, createRootRoute, Outlet, useNavigate, useRouter } from '@tanstack/react-router';
import { useInternetIdentity } from './hooks/useInternetIdentity';
import { useGetCallerUserProfile, useIsAdmin } from './hooks/useQueries';
import WelcomeScreen from './pages/WelcomeScreen';
import UserLogin from './pages/UserLogin';
import UserSignup from './pages/UserSignup';
import AdminLogin from './pages/AdminLogin';
import ProfileSetup from './pages/ProfileSetup';
import ProfileView from './pages/ProfileView';
import MapView from './pages/MapView';
import SquadsView from './pages/SquadsView';
import PitStopsView from './pages/PitStopsView';
import SafetyHubView from './pages/SafetyHubView';
import AdminDashboardView from './pages/AdminDashboardView';
import RideHistoryView from './pages/RideHistoryView';
import ChatView from './pages/ChatView';
import LeaderboardView from './pages/LeaderboardView';
import { Toaster } from './components/ui/sonner';
import { toast } from 'sonner';
import { Button } from './components/ui/button';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { getAdminSession, getUserSession, initializeSessionManagement, maintainSessionFreshness, validateSessionBeforeNavigation, validateSessionForRoute } from './lib/sessionManager';

function AppContent() {
  const router = useRouter();
  const navigate = useNavigate();
  const { identity, isInitializing } = useInternetIdentity();
  const { data: userProfile, isLoading: profileLoading, isFetched, error, refetch } = useGetCallerUserProfile();
  const { data: isAdmin, isLoading: adminCheckLoading } = useIsAdmin();
  const [showProfileSetup, setShowProfileSetup] = useState(false);
  const [hasShownWelcomeToast, setHasShownWelcomeToast] = useState(false);
  const [loadingTimeout, setLoadingTimeout] = useState(false);
  const [sessionInitialized, setSessionInitialized] = useState(false);

  const isAuthenticated = !!identity;
  const adminSession = getAdminSession();
  const userSession = getUserSession();
  const isAdminSession = !!adminSession;
  const isUserSession = !!userSession;

  // Production: Initialize session management on app startup
  useEffect(() => {
    console.log('[Production] Session initialization started');
    const sessionInfo = initializeSessionManagement();
    setSessionInitialized(true);

    if (sessionInfo.hasUserSession) {
      console.log('[Production] User session restored');
    }
    if (sessionInfo.hasAdminSession) {
      console.log('[Production] Admin session restored');
    }
  }, []);

  // Production: Maintain session freshness
  useEffect(() => {
    const intervalId = setInterval(() => {
      maintainSessionFreshness();
    }, 5 * 60 * 1000); // Check every 5 minutes

    return () => clearInterval(intervalId);
  }, []);

  // Production: Session validation safeguard
  useEffect(() => {
    if (isAuthenticated && isUserSession && !profileLoading && isFetched) {
      if (userProfile === null && !showProfileSetup) {
        setShowProfileSetup(true);
      }
    }
  }, [isAuthenticated, isUserSession, profileLoading, isFetched, userProfile, showProfileSetup]);

  // Production: Navigation guard system
  useEffect(() => {
    const unsubscribe = router.subscribe('onBeforeLoad', ({ toLocation }) => {
      const sessionValid = validateSessionBeforeNavigation();
      
      if (sessionValid) {
        const routeValidation = validateSessionForRoute(toLocation.pathname);
        
        if (!routeValidation.isValid && routeValidation.shouldRedirect) {
          navigate({ to: routeValidation.redirectTo as any });
          return;
        }
      } else {
        const publicRoutes = ['/', '/user-login', '/user-signup', '/admin-login'];
        if (!publicRoutes.includes(toLocation.pathname)) {
          navigate({ to: '/' });
        }
      }
    });

    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [router, navigate, isAuthenticated]);

  // Production: Browser history navigation handler
  useEffect(() => {
    const handlePopState = () => {
      const sessionValid = validateSessionBeforeNavigation();
      
      if (sessionValid && isUserSession && !profileLoading) {
        refetch();
      }
    };

    window.addEventListener('popstate', handlePopState);
    
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [isUserSession, profileLoading, refetch]);

  // Production: Timeout mechanism for loading state
  useEffect(() => {
    if (isAuthenticated && profileLoading && !isFetched && !isAdminSession) {
      const timer = setTimeout(() => {
        setLoadingTimeout(true);
        toast.error('No profile found — redirecting to setup.', {
          duration: 4000,
        });
        setShowProfileSetup(true);
      }, 5000);

      return () => clearTimeout(timer);
    } else {
      setLoadingTimeout(false);
    }
  }, [isAuthenticated, profileLoading, isFetched, isAdminSession]);

  // Production: Handle profile setup redirect
  useEffect(() => {
    if (isAuthenticated && !profileLoading && isFetched && !adminCheckLoading && !isAdminSession) {
      const needsProfileSetup = userProfile === null;
      setShowProfileSetup(needsProfileSetup);
      
      if (needsProfileSetup && !hasShownWelcomeToast) {
        toast.info('No profile found — redirecting to setup.', {
          duration: 4000,
        });
        setHasShownWelcomeToast(true);
      }
    }
  }, [isAuthenticated, profileLoading, isFetched, userProfile, hasShownWelcomeToast, adminCheckLoading, isAdminSession]);

  // Production: Handle query errors
  useEffect(() => {
    if (error && isAuthenticated && !isAdminSession) {
      if (error.message.includes('timeout')) {
        setLoadingTimeout(true);
        setShowProfileSetup(true);
        if (!hasShownWelcomeToast) {
          toast.error('No profile found — redirecting to setup.', {
            duration: 4000,
          });
          setHasShownWelcomeToast(true);
        }
      }
    }
  }, [error, isAuthenticated, hasShownWelcomeToast, isAdminSession]);

  // Production: Reset state on logout
  useEffect(() => {
    if (!isAuthenticated && !isUserSession && !isAdminSession) {
      setHasShownWelcomeToast(false);
      setShowProfileSetup(false);
      setLoadingTimeout(false);
    }
  }, [isAuthenticated, isUserSession, isAdminSession]);

  if (isInitializing || !sessionInitialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Loading SquadRide...</p>
          <p className="text-xs text-muted-foreground mt-2">Initializing production environment</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated && !isUserSession && !isAdminSession) {
    return <Outlet />;
  }

  if (isAdminSession) {
    if (adminCheckLoading) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="text-center">
            <div className="mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
            <p className="text-muted-foreground">Verifying admin access...</p>
          </div>
        </div>
      );
    }
    return <Outlet />;
  }

  if ((profileLoading || adminCheckLoading) && !isFetched && !loadingTimeout && !showProfileSetup) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Loading your profile...</p>
          <p className="text-xs text-muted-foreground mt-2">This should only take a moment</p>
        </div>
      </div>
    );
  }

  if (loadingTimeout && !showProfileSetup && error && error.message.includes('timeout')) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="text-center max-w-md">
          <div className="mb-6 text-destructive">
            <AlertCircle className="h-20 w-20 mx-auto" />
          </div>
          <h2 className="text-2xl font-bold mb-3">Connection Timed Out</h2>
          <p className="text-muted-foreground mb-6">
            We're having trouble connecting to the server. This could be due to a slow network connection or temporary server issues.
          </p>
          <div className="space-y-3">
            <Button
              onClick={() => {
                setLoadingTimeout(false);
                refetch();
              }}
              size="lg"
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <RefreshCw className="mr-2 h-5 w-5" />
              Retry Connection
            </Button>
            <Button
              onClick={() => setShowProfileSetup(true)}
              variant="outline"
              size="lg"
              className="w-full"
            >
              Continue to Profile Setup
            </Button>
            <p className="text-sm text-muted-foreground">
              If the problem persists, you can proceed to profile setup or check your internet connection.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (isAdmin && isAdminSession) {
    return <Outlet />;
  }

  if (showProfileSetup) {
    return <ProfileSetup onComplete={() => setShowProfileSetup(false)} />;
  }

  return <Outlet />;
}

const rootRoute = createRootRoute({
  component: () => (
    <>
      <AppContent />
      <Toaster />
    </>
  ),
});

const welcomeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: WelcomeScreen,
});

const userLoginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/user-login',
  component: UserLogin,
});

const userSignupRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/user-signup',
  component: UserSignup,
});

const adminLoginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin-login',
  component: AdminLogin,
});

const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/profile',
  component: ProfileView,
});

const mapRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/map',
  component: MapView,
});

const squadsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/squads',
  component: SquadsView,
});

const pitStopsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/pit-stops',
  component: PitStopsView,
});

const safetyHubRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/safety-hub',
  component: SafetyHubView,
});

const adminDashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin',
  component: AdminDashboardView,
});

const rideHistoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/ride-history',
  component: RideHistoryView,
});

const chatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/chat',
  component: ChatView,
});

const leaderboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/leaderboard',
  component: LeaderboardView,
});

const routeTree = rootRoute.addChildren([
  welcomeRoute,
  userLoginRoute,
  userSignupRoute,
  adminLoginRoute,
  profileRoute,
  mapRoute, 
  squadsRoute, 
  pitStopsRoute, 
  safetyHubRoute,
  adminDashboardRoute,
  rideHistoryRoute,
  chatRoute,
  leaderboardRoute,
]);

const router = createRouter({ 
  routeTree,
  defaultPreload: 'intent',
});

export default function App() {
  return <RouterProvider router={router} />;
}

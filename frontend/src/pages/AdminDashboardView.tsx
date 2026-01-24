import { useState, useEffect } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ArrowLeft, Users, Shield, AlertTriangle, ShieldAlert, RefreshCw, AlertCircle, LogOut, History, MessageCircle } from 'lucide-react';
import { useIsAdmin, useGetAdminDashboardMetrics } from '../hooks/useQueries';
import { toast } from 'sonner';
import { getAdminSession, clearAllSessions } from '../lib/sessionManager';
import { useQueryClient } from '@tanstack/react-query';

export default function AdminDashboardView() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: isAdmin, isLoading: adminCheckLoading } = useIsAdmin();
  const { data: metrics, isLoading: metricsLoading, error: metricsError } = useGetAdminDashboardMetrics();

  const adminSession = getAdminSession();

  // Redirect if no admin session
  useEffect(() => {
    if (!adminCheckLoading && !adminSession) {
      toast.error('Admin session expired. Please login again.');
      navigate({ to: '/admin-login' });
    }
  }, [adminCheckLoading, adminSession, navigate]);

  const handleLogout = () => {
    clearAllSessions();
    queryClient.clear();
    toast.success('Logged out successfully');
    navigate({ to: '/' });
  };

  if (adminCheckLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Checking permissions...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin || !adminSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="max-w-md border-2 border-destructive">
          <CardHeader>
            <CardTitle className="text-2xl text-destructive flex items-center gap-2">
              <Shield className="h-6 w-6" />
              Access Denied
            </CardTitle>
            <CardDescription>
              You do not have permission to access the Admin Dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={() => navigate({ to: '/' })}
              variant="outline"
              className="w-full"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const hasError = metricsError;
  const isTimeout = hasError && metricsError?.message.includes('timeout');

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-card to-background flex flex-col">
      {/* Header */}
      <header className="w-full py-6 px-4 border-b border-border">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/assets/generated/squadride-logo-transparent.dim_200x200.png" alt="SquadRide" className="h-10 w-10" />
            <h1 className="text-xl font-bold text-foreground">Admin Dashboard</h1>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="default" className="text-base px-4 py-2">
              <Shield className="mr-2 h-4 w-4" />
              {adminSession.username}
            </Badge>
            <Button variant="ghost" onClick={handleLogout} className="text-destructive hover:text-destructive hover:bg-destructive/10">
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 py-8">
        <div className="container mx-auto max-w-7xl space-y-6">
          {/* Error Alert */}
          {isTimeout && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Connection Timed Out</AlertTitle>
              <AlertDescription className="flex items-center justify-between">
                <span>Unable to load dashboard data. Please check your connection.</span>
                <Button
                  onClick={() => window.location.reload()}
                  variant="outline"
                  size="sm"
                  className="ml-4"
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {/* System Metrics */}
          {metricsLoading ? (
            <div className="text-center py-8">
              <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
              <p className="text-muted-foreground">Loading metrics...</p>
            </div>
          ) : metrics && !isTimeout ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Total Users */}
              <Card className="border-2 border-primary shadow-xl">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Users</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <Users className="h-10 w-10 text-primary" />
                    <div className="text-3xl font-bold">{Number(metrics.totalUsers)}</div>
                  </div>
                </CardContent>
              </Card>

              {/* Active Squads */}
              <Card className="border-2 border-secondary shadow-xl">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Active Squads</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <Users className="h-10 w-10 text-secondary" />
                    <div className="text-3xl font-bold">{Number(metrics.activeSquads)}</div>
                  </div>
                </CardContent>
              </Card>

              {/* Active SOS Alerts */}
              <Card className="border-2 border-red-500 shadow-xl">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Active SOS Alerts</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <ShieldAlert className="h-10 w-10 text-red-500" />
                    <div className="text-3xl font-bold">{Number(metrics.activeSOSAlerts)}</div>
                  </div>
                </CardContent>
              </Card>

              {/* Unresolved Incidents */}
              <Card className="border-2 border-orange-500 shadow-xl">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Unresolved Incidents</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-10 w-10 text-orange-500" />
                    <div className="text-3xl font-bold">{Number(metrics.unresolvedIncidents)}</div>
                  </div>
                </CardContent>
              </Card>

              {/* Total Completed Rides */}
              <Card className="border-2 border-green-500 shadow-xl">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Completed Rides</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <History className="h-10 w-10 text-green-500" />
                    <div className="text-3xl font-bold">{Number(metrics.totalCompletedRides)}</div>
                  </div>
                </CardContent>
              </Card>

              {/* Total Messages Sent */}
              <Card className="border-2 border-blue-500 shadow-xl">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Messages Sent</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <MessageCircle className="h-10 w-10 text-blue-500" />
                    <div className="text-3xl font-bold">{Number(metrics.totalMessagesSent)}</div>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : null}
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full py-6 px-4 border-t border-border">
        <div className="container mx-auto text-center text-sm text-muted-foreground">
          © 2025. Built with <span className="text-primary">♥</span> using{' '}
          <a href="https://caffeine.ai" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
            caffeine.ai
          </a>
        </div>
      </footer>
    </div>
  );
}

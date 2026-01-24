import { useState, useEffect } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ArrowLeft, AlertTriangle, Wrench, MapPin, Clock, CheckCircle, RefreshCw, AlertCircle, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { useGetCallerUserProfile, useGetUserSquads, useReportIncident, useGetAllSquadEvents, useResolveIncident, useTriggerSOS, useResolveSOS } from '../hooks/useQueries';
import { IncidentType } from '../backend';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { validateSessionBeforeNavigation, getUserSession } from '../lib/sessionManager';

export default function SafetyHubView() {
  const navigate = useNavigate();
  const { identity } = useInternetIdentity();
  const { data: userProfile, isLoading: profileLoading } = useGetCallerUserProfile();
  const { data: userSquads = [], isLoading: squadsLoading } = useGetUserSquads();
  
  const currentSquad = userSquads[0];
  const currentSquadId = currentSquad?.id;
  const isLeader = currentSquad && identity && currentSquad.leader.toString() === identity.getPrincipal().toString();
  const isAdmin = false; // TODO: Add admin check if needed
  
  const { data: squadEvents, isLoading: eventsLoading, error: eventsError } = useGetAllSquadEvents(currentSquadId);
  const incidents = squadEvents?.incidents || [];
  const sosAlerts = squadEvents?.sosAlerts || [];
  
  const reportIncidentMutation = useReportIncident();
  const resolveIncidentMutation = useResolveIncident();
  const triggerSOSMutation = useTriggerSOS();
  const resolveSOSMutation = useResolveSOS();
  
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [hasTimeout, setHasTimeout] = useState(false);
  const [sosActive, setSOSActive] = useState(false);

  // Enhanced session validation for Safety Hub page
  useEffect(() => {
    console.log('→ Safety Hub: Validating session on page load');
    const sessionValid = validateSessionBeforeNavigation();
    const userSession = getUserSession();
    
    if (!sessionValid || !userSession) {
      console.log('✗ Safety Hub: No valid user session - redirecting to login');
      navigate({ to: '/user-login' });
      return;
    }
    
    console.log('✓ Safety Hub: Session validated - user can access page');
  }, [navigate]);

  // Check if user has active SOS
  useEffect(() => {
    if (identity && sosAlerts.length > 0) {
      const userPrincipal = identity.getPrincipal().toString();
      const hasActiveSOS = sosAlerts.some(alert => alert.user.toString() === userPrincipal);
      setSOSActive(hasActiveSOS);
    } else {
      setSOSActive(false);
    }
  }, [sosAlerts, identity]);

  // Get user's current location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
          setLocationError(null);
        },
        (error) => {
          console.error('Geolocation error:', error);
          setLocationError('Unable to access your location. Please enable location services.');
        }
      );
    } else {
      setLocationError('Geolocation is not supported by your browser.');
    }
  }, []);

  // Timeout detection for events loading
  useEffect(() => {
    if (eventsLoading && currentSquadId) {
      const timer = setTimeout(() => {
        setHasTimeout(true);
      }, 5000);
      return () => clearTimeout(timer);
    } else {
      setHasTimeout(false);
    }
  }, [eventsLoading, currentSquadId]);

  const handleBackNavigation = () => {
    console.log('→ Safety Hub: Back button clicked - using client-side navigation');
    console.log('✓ Safety Hub: Session will be preserved during navigation');
    navigate({ to: '/profile' });
  };

  const handleTriggerSOS = async () => {
    if (!userLocation) {
      toast.error('Location not available', {
        description: 'Please enable location services to trigger SOS.',
      });
      return;
    }

    if (!currentSquadId) {
      toast.error('No squad selected', {
        description: 'Please join a squad to use SOS.',
      });
      return;
    }

    if (!userProfile?.emergencyEmail) {
      toast.error('Emergency contact not set', {
        description: 'Please add an emergency contact email in your profile.',
      });
      return;
    }

    try {
      await triggerSOSMutation.mutateAsync({
        location: userLocation,
        squadId: currentSquadId,
      });
      
      setSOSActive(true);
      toast.success('SOS Alert Sent!', {
        description: 'Emergency notification sent to your contact and squad members.',
      });
    } catch (error: any) {
      console.error('Failed to trigger SOS:', error);
      toast.error('Failed to send SOS alert', {
        description: error.message || 'Please try again.',
      });
    }
  };

  const handleReportIncident = async (type: IncidentType) => {
    if (!userLocation) {
      toast.error('Location not available', {
        description: 'Please enable location services to report incidents.',
      });
      return;
    }

    if (!currentSquadId) {
      toast.error('No squad selected', {
        description: 'Please join a squad to report incidents.',
      });
      return;
    }

    try {
      await reportIncidentMutation.mutateAsync({
        location: userLocation,
        incidentType: type,
        squadId: currentSquadId,
      });
      
      toast.success('Alert sent to your Squad!', {
        description: `${type === IncidentType.breakdown ? 'Breakdown' : 'Accident'} incident reported successfully.`,
      });
    } catch (error: any) {
      console.error('Failed to report incident:', error);
      toast.error('Failed to report incident', {
        description: error.message || 'Please try again.',
      });
    }
  };

  const handleResolveIncident = async (incidentId: string) => {
    if (!currentSquadId) return;

    try {
      await resolveIncidentMutation.mutateAsync({
        incidentId,
        squadId: currentSquadId,
      });
      
      toast.success('Incident resolved', {
        description: 'The incident has been marked as resolved.',
      });
    } catch (error: any) {
      console.error('Failed to resolve incident:', error);
      toast.error('Failed to resolve incident', {
        description: error.message || 'Please try again.',
      });
    }
  };

  const handleResolveSOS = async (sosId: string) => {
    if (!currentSquadId) return;

    try {
      await resolveSOSMutation.mutateAsync({
        sosId,
        squadId: currentSquadId,
      });
      
      setSOSActive(false);
      toast.success('SOS Alert Resolved', {
        description: 'Emergency contact has been notified of resolution.',
      });
    } catch (error: any) {
      console.error('Failed to resolve SOS:', error);
      toast.error('Failed to resolve SOS alert', {
        description: error.message || 'Please try again.',
      });
    }
  };

  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): string => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    
    if (distance < 1) {
      return `${Math.round(distance * 1000)}m away`;
    }
    return `${distance.toFixed(1)}km away`;
  };

  const formatTimeSince = (timestamp: bigint): string => {
    const now = Date.now();
    const incidentTime = Number(timestamp) / 1_000_000; // Convert nanoseconds to milliseconds
    const diffSeconds = Math.floor((now - incidentTime) / 1000);
    
    if (diffSeconds < 60) return `${diffSeconds}s ago`;
    if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
    if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`;
    return `${Math.floor(diffSeconds / 86400)}d ago`;
  };

  const getUserName = (userPrincipal: string): string => {
    if (identity && userPrincipal === identity.getPrincipal().toString()) {
      return 'You';
    }
    // Try to find user in squad members
    return 'Squad Member';
  };

  if (profileLoading || squadsLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Loading Safety Hub...</p>
        </div>
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Redirecting to profile setup...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-card to-background flex flex-col">
      {/* Header */}
      <header className="w-full py-6 px-4 border-b border-border">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              onClick={handleBackNavigation}
              variant="ghost"
              size="lg"
              className="h-12 w-12 p-0 hover:bg-primary/20"
            >
              <ArrowLeft className="h-6 w-6" />
            </Button>
            <div className="flex items-center gap-2">
              <img src="/assets/generated/squadride-logo-transparent.dim_200x200.png" alt="SquadRide" className="h-10 w-10" />
              <h1 className="text-xl font-bold text-foreground">Safety Hub</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={() => {
                console.log('→ Safety Hub: Navigating to map - using client-side navigation');
                navigate({ to: '/map' });
              }}
              variant="outline"
              size="lg"
              className="h-12"
            >
              <MapPin className="mr-2 h-5 w-5" />
              <span className="hidden sm:inline">Map</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 py-8">
        <div className="container mx-auto max-w-4xl space-y-6">
          {/* Squad Info */}
          {currentSquad && (
            <Card className="border-2 border-border shadow-xl">
              <CardHeader>
                <CardTitle className="text-xl">Current Squad</CardTitle>
                <CardDescription>{currentSquad.name}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{currentSquad.members.length} members</Badge>
                  {isLeader && <Badge variant="default">You are the leader</Badge>}
                </div>
              </CardContent>
            </Card>
          )}

          {!currentSquad && (
            <Alert>
              <AlertCircle className="h-5 w-5" />
              <AlertTitle>No Squad</AlertTitle>
              <AlertDescription>
                You need to join a squad to use the Safety Hub. Please go to the Squads page to create or join a squad.
              </AlertDescription>
            </Alert>
          )}

          {/* Location Status */}
          {locationError && (
            <Alert variant="destructive">
              <AlertCircle className="h-5 w-5" />
              <AlertTitle>Location Access Required</AlertTitle>
              <AlertDescription>{locationError}</AlertDescription>
            </Alert>
          )}

          {/* SOS Button */}
          {currentSquad && (
            <Card className="border-4 border-red-600 shadow-2xl bg-red-50 dark:bg-red-950/20">
              <CardHeader>
                <CardTitle className="text-3xl text-red-600 dark:text-red-400 flex items-center gap-3">
                  <ShieldAlert className="h-10 w-10" />
                  Emergency SOS
                </CardTitle>
                <CardDescription className="text-base">
                  {sosActive ? 'SOS Alert is currently active' : 'Trigger emergency alert to your squad and emergency contact'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  onClick={handleTriggerSOS}
                  disabled={!userLocation || triggerSOSMutation.isPending || sosActive}
                  size="lg"
                  className={`w-full h-40 flex flex-col items-center justify-center gap-4 text-2xl font-bold border-4 shadow-2xl ${
                    sosActive 
                      ? 'bg-gray-500 hover:bg-gray-600 border-gray-700 cursor-not-allowed' 
                      : 'bg-red-600 hover:bg-red-700 border-red-800'
                  } text-white`}
                >
                  {triggerSOSMutation.isPending ? (
                    <div className="h-16 w-16 animate-spin rounded-full border-4 border-white border-t-transparent"></div>
                  ) : sosActive ? (
                    <>
                      <img 
                        src="/assets/generated/sos-button-icon.dim_128x128.png" 
                        alt="SOS Active" 
                        className="h-20 w-20 opacity-70"
                      />
                      <span>SOS ACTIVE</span>
                    </>
                  ) : (
                    <>
                      <img 
                        src="/assets/generated/sos-button-icon.dim_128x128.png" 
                        alt="SOS" 
                        className="h-20 w-20"
                      />
                      <span>TRIGGER SOS</span>
                    </>
                  )}
                </Button>
                <p className="text-sm text-center text-muted-foreground">
                  {sosActive 
                    ? 'Your emergency contact and squad have been notified' 
                    : 'Press to send emergency alert with your location to your emergency contact and all squad members'}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Active SOS Alerts */}
          {currentSquad && sosAlerts.length > 0 && (
            <Card className="border-2 border-red-500 shadow-xl">
              <CardHeader>
                <CardTitle className="text-2xl text-red-600 dark:text-red-400">Active SOS Alerts</CardTitle>
                <CardDescription>Emergency alerts from your squad</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {sosAlerts.map((alert) => {
                    const distance = userLocation 
                      ? calculateDistance(userLocation.lat, userLocation.lng, alert.coordinates.lat, alert.coordinates.lng)
                      : 'Unknown distance';
                    const userName = getUserName(alert.user.toString());
                    const canResolve = isLeader || isAdmin || (identity && alert.user.toString() === identity.getPrincipal().toString());
                    
                    return (
                      <div
                        key={alert.id}
                        className="p-4 rounded-lg border-4 border-red-600 bg-red-500/10 animate-pulse"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3 flex-1">
                            <ShieldAlert className="h-10 w-10 text-red-600 flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <h3 className="text-xl font-bold text-red-600 dark:text-red-400">
                                SOS EMERGENCY - {userName}
                              </h3>
                              <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-muted-foreground">
                                <div className="flex items-center gap-1">
                                  <MapPin className="h-4 w-4" />
                                  <span>{distance}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Clock className="h-4 w-4" />
                                  <span>{formatTimeSince(alert.timestamp)}</span>
                                </div>
                              </div>
                              <p className="text-sm text-muted-foreground mt-2">
                                Emergency contact: {alert.emergencyEmail}
                              </p>
                            </div>
                          </div>
                          {canResolve && (
                            <Button
                              onClick={() => handleResolveSOS(alert.id)}
                              disabled={resolveSOSMutation.isPending}
                              size="lg"
                              className="h-12 bg-green-600 hover:bg-green-700 flex-shrink-0"
                            >
                              {resolveSOSMutation.isPending ? (
                                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                              ) : (
                                <>
                                  <CheckCircle className="mr-2 h-5 w-5" />
                                  Resolve SOS
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Report Incident Buttons */}
          {currentSquad && (
            <Card className="border-2 border-destructive shadow-xl">
              <CardHeader>
                <CardTitle className="text-2xl">Report Incident</CardTitle>
                <CardDescription>Alert your squad about breakdowns or accidents</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  {/* Breakdown Button */}
                  <Button
                    onClick={() => handleReportIncident(IncidentType.breakdown)}
                    disabled={!userLocation || reportIncidentMutation.isPending}
                    size="lg"
                    className="h-32 flex flex-col items-center justify-center gap-3 bg-orange-600 hover:bg-orange-700 text-white text-xl font-bold border-4 border-orange-800 shadow-2xl"
                  >
                    {reportIncidentMutation.isPending ? (
                      <div className="h-12 w-12 animate-spin rounded-full border-4 border-white border-t-transparent"></div>
                    ) : (
                      <>
                        <img 
                          src="/assets/generated/breakdown-icon-transparent.dim_64x64.png" 
                          alt="Breakdown" 
                          className="h-16 w-16"
                        />
                        <span>Breakdown</span>
                      </>
                    )}
                  </Button>

                  {/* Accident Button */}
                  <Button
                    onClick={() => handleReportIncident(IncidentType.accident)}
                    disabled={!userLocation || reportIncidentMutation.isPending}
                    size="lg"
                    className="h-32 flex flex-col items-center justify-center gap-3 bg-red-600 hover:bg-red-700 text-white text-xl font-bold border-4 border-red-800 shadow-2xl"
                  >
                    {reportIncidentMutation.isPending ? (
                      <div className="h-12 w-12 animate-spin rounded-full border-4 border-white border-t-transparent"></div>
                    ) : (
                      <>
                        <img 
                          src="/assets/generated/accident-icon-transparent.dim_64x64.png" 
                          alt="Accident" 
                          className="h-16 w-16"
                        />
                        <span>Accident</span>
                      </>
                    )}
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground text-center">
                  Tap a button to immediately alert all squad members of your incident
                </p>
              </CardContent>
            </Card>
          )}

          {/* Active Incidents */}
          {currentSquad && (
            <Card className="border-2 border-border shadow-xl">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl">Active Incidents</CardTitle>
                    <CardDescription>Recent unresolved incidents from your squad</CardDescription>
                  </div>
                  {hasTimeout && (
                    <Button
                      onClick={() => window.location.reload()}
                      variant="outline"
                      size="sm"
                    >
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Retry
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {eventsLoading && !hasTimeout ? (
                  <div className="text-center py-8">
                    <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
                    <p className="text-muted-foreground">Loading incidents...</p>
                  </div>
                ) : hasTimeout || eventsError ? (
                  <Alert variant="destructive">
                    <AlertCircle className="h-5 w-5" />
                    <AlertTitle>Connection Timed Out</AlertTitle>
                    <AlertDescription>
                      Unable to load incidents. Please check your connection and try again.
                    </AlertDescription>
                  </Alert>
                ) : incidents.length === 0 && sosAlerts.length === 0 ? (
                  <div className="text-center py-8">
                    <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
                    <p className="text-lg font-semibold text-foreground">All Clear!</p>
                    <p className="text-muted-foreground">No active incidents in your squad</p>
                  </div>
                ) : incidents.length === 0 ? (
                  <div className="text-center py-8">
                    <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
                    <p className="text-lg font-semibold text-foreground">No Active Incidents</p>
                    <p className="text-muted-foreground">All incidents have been resolved</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {incidents.map((incident) => {
                      const isBreakdown = incident.incidentType === IncidentType.breakdown;
                      const distance = userLocation 
                        ? calculateDistance(userLocation.lat, userLocation.lng, incident.coordinates.lat, incident.coordinates.lng)
                        : 'Unknown distance';
                      
                      return (
                        <div
                          key={incident.id}
                          className={`p-4 rounded-lg border-2 ${
                            isBreakdown 
                              ? 'border-orange-500 bg-orange-500/10' 
                              : 'border-red-500 bg-red-500/10'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-3 flex-1">
                              {isBreakdown ? (
                                <Wrench className="h-8 w-8 text-orange-500 flex-shrink-0" />
                              ) : (
                                <AlertTriangle className="h-8 w-8 text-red-500 flex-shrink-0" />
                              )}
                              <div className="flex-1 min-w-0">
                                <h3 className="text-lg font-bold text-foreground">
                                  {isBreakdown ? 'Breakdown' : 'Accident'}
                                </h3>
                                <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-muted-foreground">
                                  <div className="flex items-center gap-1">
                                    <MapPin className="h-4 w-4" />
                                    <span>{distance}</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Clock className="h-4 w-4" />
                                    <span>{formatTimeSince(incident.timestamp)}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                            {isLeader && (
                              <Button
                                onClick={() => handleResolveIncident(incident.id)}
                                disabled={resolveIncidentMutation.isPending}
                                size="lg"
                                className="h-12 bg-green-600 hover:bg-green-700 flex-shrink-0"
                              >
                                {resolveIncidentMutation.isPending ? (
                                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                                ) : (
                                  <>
                                    <CheckCircle className="mr-2 h-5 w-5" />
                                    Resolve
                                  </>
                                )}
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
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

import { useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useGetCallerUserProfile } from '../hooks/useQueries';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Clock, MapPin, Play, Pause, FastForward, Calendar, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { validateSessionBeforeNavigation } from '../lib/sessionManager';

export default function RideHistoryView() {
  const navigate = useNavigate();
  const { data: userProfile, isLoading: profileLoading } = useGetCallerUserProfile();
  const [isReplaying, setIsReplaying] = useState(false);
  const [replaySpeed, setReplaySpeed] = useState(1);
  const [selectedRide, setSelectedRide] = useState<string | null>(null);

  // Enhanced session persistence with bulletproof navigation guard implementation
  useEffect(() => {
    console.log('→ Ride History page mounted: Validating session state');
    const sessionValid = validateSessionBeforeNavigation();
    
    if (sessionValid) {
      console.log('✓ Ride History session validation: Session preserved on mount');
      console.log('✓ Navigation guard: User authentication maintained');
    } else {
      console.log('✗ Ride History session validation: No valid session found');
      toast.error('Session expired. Please log in again.');
      navigate({ to: '/user-login' });
    }
  }, [navigate]);

  // Client-side navigation handler for back button (React Router only)
  const handleBackNavigation = () => {
    console.log('→ Ride History: Client-side back navigation triggered');
    console.log('✓ Using React Router history API (no page reload)');
    
    // Validate session before navigation
    const sessionValid = validateSessionBeforeNavigation();
    if (sessionValid) {
      console.log('✓ Session state maintained during back navigation from Ride History');
      navigate({ to: '/profile' });
    } else {
      console.log('✗ Session invalid during back navigation');
      navigate({ to: '/user-login' });
    }
  };

  // Mock ride history data (will be replaced with backend data)
  const mockRides = [
    {
      rideId: 'ride-1',
      date: '2025-01-10',
      distance: 45.2,
      duration: 120,
      pitStopsCount: 3,
      routePreview: 'Mumbai → Pune',
    },
    {
      rideId: 'ride-2',
      date: '2025-01-08',
      distance: 32.8,
      duration: 90,
      pitStopsCount: 2,
      routePreview: 'Thane → Lonavala',
    },
    {
      rideId: 'ride-3',
      date: '2025-01-05',
      distance: 67.5,
      duration: 180,
      pitStopsCount: 4,
      routePreview: 'Mumbai → Nashik',
    },
  ];

  const handleReplayRide = (rideId: string) => {
    setSelectedRide(rideId);
    setIsReplaying(true);
    toast.success('Starting ride replay...');
    
    // Simulate replay completion after 5 seconds
    setTimeout(() => {
      setIsReplaying(false);
      setSelectedRide(null);
      toast.info('Ride replay completed');
    }, 5000);
  };

  const toggleReplaySpeed = () => {
    const speeds = [1, 2, 4];
    const currentIndex = speeds.indexOf(replaySpeed);
    const nextSpeed = speeds[(currentIndex + 1) % speeds.length];
    setReplaySpeed(nextSpeed);
    toast.info(`Replay speed: ${nextSpeed}x`);
  };

  if (profileLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Loading ride history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-card to-background">
      {/* Header */}
      <header className="w-full py-6 px-4 border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto flex items-center justify-between">
          <Button variant="ghost" onClick={handleBackNavigation} className="gap-2">
            <ArrowLeft className="h-5 w-5" />
            Back
          </Button>
          <h1 className="text-2xl font-bold text-foreground">Ride History</h1>
          <div className="w-20"></div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Statistics Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card className="border-2 border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Distance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-primary">145.5</span>
                <span className="text-muted-foreground">km</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Rides</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-primary">{mockRides.length}</span>
                <span className="text-muted-foreground">rides</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Avg Duration</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-primary">130</span>
                <span className="text-muted-foreground">min</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Ride List */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            Recent Rides
          </h2>

          {mockRides.map((ride) => (
            <Card key={ride.rideId} className="border-2 border-border hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-lg">{ride.routePreview}</CardTitle>
                    <CardDescription className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      {new Date(ride.date).toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </CardDescription>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {ride.pitStopsCount} stops
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Distance</p>
                      <p className="font-semibold">{ride.distance} km</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Duration</p>
                      <p className="font-semibold">{ride.duration} min</p>
                    </div>
                  </div>
                </div>

                {/* Replay Controls */}
                {selectedRide === ride.rideId && isReplaying ? (
                  <div className="space-y-3 p-4 bg-muted/50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Replaying ride...</span>
                      <span className="text-sm text-muted-foreground">{replaySpeed}x</span>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => setIsReplaying(false)}
                        variant="outline"
                        size="sm"
                        className="flex-1"
                      >
                        <Pause className="h-4 w-4 mr-2" />
                        Pause
                      </Button>
                      <Button
                        onClick={toggleReplaySpeed}
                        variant="outline"
                        size="sm"
                        className="flex-1"
                      >
                        <FastForward className="h-4 w-4 mr-2" />
                        Speed
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    onClick={() => handleReplayRide(ride.rideId)}
                    className="w-full"
                    variant="default"
                  >
                    <Play className="h-4 w-4 mr-2" />
                    Replay Ride
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {mockRides.length === 0 && (
          <Card className="border-2 border-dashed border-border">
            <CardContent className="py-12 text-center">
              <TrendingUp className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-xl font-semibold mb-2">No rides yet</h3>
              <p className="text-muted-foreground mb-4">
                Start riding with your squad to build your ride history!
              </p>
              <Button onClick={() => navigate({ to: '/map' })}>
                Go to Map
              </Button>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Footer */}
      <footer className="w-full py-6 px-4 border-t border-border bg-card/50 backdrop-blur-sm mt-8">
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

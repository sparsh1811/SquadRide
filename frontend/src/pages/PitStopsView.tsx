import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ArrowLeft, MapPin, Plus, Users, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { useGetCallerUserProfile, useGetUserSquads, useGetActivePitStops, useGetSquadRoute } from '../hooks/useQueries';
import PitStopVotingCard from '../components/PitStopVotingCard';
import PitStopSuggestionDialog from '../components/PitStopSuggestionDialog';
import { toast } from 'sonner';

export default function PitStopsView() {
  const navigate = useNavigate();
  const { data: userProfile, isLoading: profileLoading, error: profileError } = useGetCallerUserProfile();
  const { data: userSquads = [], error: squadsError } = useGetUserSquads();
  const [showSuggestionDialog, setShowSuggestionDialog] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(null);

  // Get first squad for pit-stops
  const currentSquad = userSquads[0];
  const currentSquadId = currentSquad?.id;

  const { data: activePitStops = [], error: pitStopsError } = useGetActivePitStops(currentSquadId);
  const { data: squadRoute = [], error: routeError } = useGetSquadRoute(currentSquadId);

  const handleSuggestPitStop = () => {
    if (!currentSquadId) {
      toast.info('Join a squad to suggest pit-stops', {
        description: 'Create or join a squad from the Squads page.',
      });
      return;
    }

    // Use a default location (user can specify coordinates in the dialog)
    setSelectedLocation({ lat: 19.0760, lng: 72.8777 });
    setShowSuggestionDialog(true);
  };

  const hasError = profileError || squadsError || pitStopsError || routeError;
  const isTimeout = hasError && (
    profileError?.message.includes('timeout') ||
    squadsError?.message.includes('timeout') ||
    pitStopsError?.message.includes('timeout') ||
    routeError?.message.includes('timeout')
  );

  if (profileLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Loading profile...</p>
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
      <header className="w-full py-6 px-4 border-b border-border shadow-sm">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              onClick={() => navigate({ to: '/profile' })}
              variant="ghost"
              size="lg"
              className="h-12 w-12 p-0 hover:bg-primary/20"
            >
              <ArrowLeft className="h-6 w-6" />
            </Button>
            <div className="flex items-center gap-2">
              <img 
                src="/assets/generated/squadride-logo-transparent.dim_200x200.png" 
                alt="SquadRide" 
                className="h-8 w-8" 
              />
              <h1 className="text-xl font-bold text-foreground">Pit-Stops</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={() => navigate({ to: '/map' })}
              variant="outline"
              size="lg"
              className="h-12"
            >
              <MapPin className="mr-2 h-5 w-5" />
              <span className="hidden sm:inline">Map</span>
            </Button>
            <Button
              onClick={() => navigate({ to: '/squads' })}
              variant="outline"
              size="lg"
              className="h-12"
            >
              <Users className="mr-2 h-5 w-5" />
              <span className="hidden sm:inline">Squads</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 py-8">
        <div className="container mx-auto max-w-6xl space-y-6">
          {/* Error Alert */}
          {isTimeout && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Connection Timed Out</AlertTitle>
              <AlertDescription className="flex items-center justify-between">
                <span>Unable to load pit-stops data. Please check your connection.</span>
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

          {/* No Squad Warning */}
          {!currentSquadId && !isTimeout && (
            <Card className="border-2 border-yellow-500/50 bg-yellow-500/10">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-yellow-700 dark:text-yellow-300">
                  <AlertCircle className="h-5 w-5" />
                  No Squad Selected
                </CardTitle>
                <CardDescription>
                  You need to join a squad to suggest and vote on pit-stops.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  onClick={() => navigate({ to: '/squads' })}
                  variant="outline"
                  className="border-yellow-500 text-yellow-700 dark:text-yellow-300 hover:bg-yellow-500/20"
                >
                  <Users className="mr-2 h-4 w-4" />
                  Go to Squads
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Current Squad Info */}
          {currentSquad && !isTimeout && (
            <Card className="border-2 border-primary shadow-xl">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl flex items-center gap-2">
                      <Users className="h-6 w-6 text-primary" />
                      {currentSquad.name}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {currentSquad.members.length} member{currentSquad.members.length !== 1 ? 's' : ''}
                    </CardDescription>
                  </div>
                  <Button
                    onClick={handleSuggestPitStop}
                    size="lg"
                    className="bg-primary hover:bg-primary/90 h-12"
                  >
                    <Plus className="mr-2 h-5 w-5" />
                    Suggest Pit-Stop
                  </Button>
                </div>
              </CardHeader>
            </Card>
          )}

          {/* Active Voting Section */}
          {currentSquadId && activePitStops.length > 0 && !isTimeout && (
            <Card className="border-2 border-border shadow-xl">
              <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-2">
                  <MapPin className="h-6 w-6 text-primary" />
                  Active Pit-Stop Votes
                </CardTitle>
                <CardDescription>
                  Vote on suggested pit-stops for your squad
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="max-h-[600px] pr-4">
                  <div className="space-y-4">
                    {activePitStops.map((suggestion) => (
                      <PitStopVotingCard
                        key={suggestion.id}
                        suggestion={suggestion}
                        totalMembers={currentSquad?.members.length || 1}
                      />
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          )}

          {/* No Active Votes */}
          {currentSquadId && activePitStops.length === 0 && !isTimeout && (
            <Card className="border-2 border-border shadow-xl">
              <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-2">
                  <MapPin className="h-6 w-6 text-primary" />
                  Active Pit-Stop Votes
                </CardTitle>
                <CardDescription>
                  No active pit-stop suggestions at the moment
                </CardDescription>
              </CardHeader>
              <CardContent className="py-12">
                <div className="text-center text-muted-foreground">
                  <MapPin className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p className="text-lg mb-2">No active suggestions</p>
                  <p className="text-sm">Be the first to suggest a pit-stop for your squad!</p>
                  <Button
                    onClick={handleSuggestPitStop}
                    variant="outline"
                    size="lg"
                    className="mt-6"
                  >
                    <Plus className="mr-2 h-5 w-5" />
                    Suggest Pit-Stop
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <Separator />

          {/* Approved Pit-Stops Section */}
          {currentSquadId && !isTimeout && (
            <Card className="border-2 border-border shadow-xl">
              <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-2">
                  <CheckCircle2 className="h-6 w-6 text-green-500" />
                  Approved Pit-Stops
                </CardTitle>
                <CardDescription>
                  Pit-stops that have been approved and added to your route
                </CardDescription>
              </CardHeader>
              <CardContent>
                {squadRoute.length > 0 ? (
                  <ScrollArea className="max-h-[400px] pr-4">
                    <div className="space-y-3">
                      {squadRoute.map((pitStop, index) => (
                        <div
                          key={pitStop.id}
                          className="p-4 rounded-lg border-2 border-green-500/30 bg-green-500/5"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <Badge className="bg-green-500 hover:bg-green-600">
                                  Stop #{index + 1}
                                </Badge>
                                <h3 className="font-semibold text-lg">{pitStop.details.name}</h3>
                              </div>
                              <div className="text-sm text-muted-foreground space-y-1">
                                <div className="flex items-center gap-2">
                                  <MapPin className="h-4 w-4" />
                                  <span>
                                    {pitStop.location.lat.toFixed(4)}, {pitStop.location.lng.toFixed(4)}
                                  </span>
                                </div>
                                {pitStop.approvalTimestamp && (
                                  <div className="text-xs">
                                    Approved: {new Date(Number(pitStop.approvalTimestamp) / 1_000_000).toLocaleString()}
                                  </div>
                                )}
                              </div>
                            </div>
                            <CheckCircle2 className="h-6 w-6 text-green-500 flex-shrink-0" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                ) : (
                  <div className="text-center text-muted-foreground py-8">
                    <CheckCircle2 className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No approved pit-stops yet</p>
                    <p className="text-sm mt-1">Suggest and vote to add stops to your route</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      {/* Pit-Stop Suggestion Dialog */}
      {selectedLocation && (
        <PitStopSuggestionDialog
          open={showSuggestionDialog}
          onOpenChange={setShowSuggestionDialog}
          squadId={currentSquadId || ''}
          location={selectedLocation}
        />
      )}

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

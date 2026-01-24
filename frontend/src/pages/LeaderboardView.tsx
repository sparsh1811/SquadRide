import { useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useGetCallerUserProfile } from '../hooks/useQueries';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ArrowLeft, Trophy, TrendingUp, Coffee, Shield, Crown, Compass } from 'lucide-react';
import { toast } from 'sonner';
import { validateSessionBeforeNavigation } from '../lib/sessionManager';

interface LeaderboardEntry {
  rank: number;
  name: string;
  value: number;
  isCurrentUser: boolean;
}

interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlocked: boolean;
  progress?: number;
}

export default function LeaderboardView() {
  const navigate = useNavigate();
  const { data: userProfile, isLoading: profileLoading } = useGetCallerUserProfile();
  const [activeTab, setActiveTab] = useState('distance');

  // Enhanced session persistence with bulletproof navigation guard implementation
  useEffect(() => {
    console.log('→ Leaderboard page mounted: Validating session state');
    const sessionValid = validateSessionBeforeNavigation();
    
    if (sessionValid) {
      console.log('✓ Leaderboard session validation: Session preserved on mount');
      console.log('✓ Navigation guard: User authentication maintained');
    } else {
      console.log('✗ Leaderboard session validation: No valid session found');
      toast.error('Session expired. Please log in again.');
      navigate({ to: '/user-login' });
    }
  }, [navigate]);

  // Client-side navigation handler for back button (React Router only)
  const handleBackNavigation = () => {
    console.log('→ Leaderboard: Client-side back navigation triggered');
    console.log('✓ Using React Router history API (no page reload)');
    
    // Validate session before navigation
    const sessionValid = validateSessionBeforeNavigation();
    if (sessionValid) {
      console.log('✓ Session state maintained during back navigation from Leaderboard');
      navigate({ to: '/profile' });
    } else {
      console.log('✗ Session invalid during back navigation');
      navigate({ to: '/user-login' });
    }
  };

  // Mock leaderboard data (will be replaced with backend data)
  const distanceLeaderboard: LeaderboardEntry[] = [
    { rank: 1, name: 'Alex Rider', value: 523.4, isCurrentUser: false },
    { rank: 2, name: 'Sarah Connor', value: 487.2, isCurrentUser: false },
    { rank: 3, name: 'John Doe', value: 456.8, isCurrentUser: false },
    { rank: 4, name: userProfile?.name || 'You', value: 145.5, isCurrentUser: true },
    { rank: 5, name: 'Mike Johnson', value: 132.1, isCurrentUser: false },
  ];

  const pitStopLeaderboard: LeaderboardEntry[] = [
    { rank: 1, name: 'Sarah Connor', value: 28, isCurrentUser: false },
    { rank: 2, name: 'Alex Rider', value: 24, isCurrentUser: false },
    { rank: 3, name: userProfile?.name || 'You', value: 12, isCurrentUser: true },
    { rank: 4, name: 'John Doe', value: 10, isCurrentUser: false },
    { rank: 5, name: 'Mike Johnson', value: 8, isCurrentUser: false },
  ];

  const safetyLeaderboard: LeaderboardEntry[] = [
    { rank: 1, name: 'John Doe', value: 15, isCurrentUser: false },
    { rank: 2, name: 'Mike Johnson', value: 12, isCurrentUser: false },
    { rank: 3, name: 'Sarah Connor', value: 9, isCurrentUser: false },
    { rank: 4, name: 'Alex Rider', value: 7, isCurrentUser: false },
    { rank: 5, name: userProfile?.name || 'You', value: 3, isCurrentUser: true },
  ];

  const achievements: Achievement[] = [
    {
      id: '100km',
      name: '100 km Rider',
      description: 'Travel 100+ kilometers total',
      icon: '/assets/generated/distance-badge-transparent.dim_64x64.png',
      unlocked: true,
      progress: 100,
    },
    {
      id: 'pitstop',
      name: 'Pit-Stop Champion',
      description: 'Suggest 10+ approved pit-stops',
      icon: '/assets/generated/pitstop-champion-badge-transparent.dim_64x64.png',
      unlocked: true,
      progress: 100,
    },
    {
      id: 'safety',
      name: 'Safety Hero',
      description: 'Report 5+ safety incidents',
      icon: '/assets/generated/safety-hero-badge-transparent.dim_64x64.png',
      unlocked: false,
      progress: 60,
    },
    {
      id: 'leader',
      name: 'Squad Leader',
      description: 'Successfully lead squads',
      icon: '/assets/generated/squad-leader-badge-transparent.dim_64x64.png',
      unlocked: true,
      progress: 100,
    },
    {
      id: 'explorer',
      name: 'Explorer',
      description: 'Visit different types of pit-stops',
      icon: '/assets/generated/explorer-badge-transparent.dim_64x64.png',
      unlocked: false,
      progress: 75,
    },
  ];

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="h-5 w-5 text-yellow-500" />;
    if (rank === 2) return <Trophy className="h-5 w-5 text-gray-400" />;
    if (rank === 3) return <Trophy className="h-5 w-5 text-amber-600" />;
    return <span className="text-sm font-semibold text-muted-foreground">#{rank}</span>;
  };

  const getAchievementIcon = (achievementId: string) => {
    switch (achievementId) {
      case '100km':
        return <TrendingUp className="h-8 w-8" />;
      case 'pitstop':
        return <Coffee className="h-8 w-8" />;
      case 'safety':
        return <Shield className="h-8 w-8" />;
      case 'leader':
        return <Crown className="h-8 w-8" />;
      case 'explorer':
        return <Compass className="h-8 w-8" />;
      default:
        return <Trophy className="h-8 w-8" />;
    }
  };

  if (profileLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Loading leaderboard...</p>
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
          <h1 className="text-2xl font-bold text-foreground">Leaderboard</h1>
          <div className="w-20"></div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Leaderboard Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-8">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="distance">Distance</TabsTrigger>
            <TabsTrigger value="pitstops">Pit-Stops</TabsTrigger>
            <TabsTrigger value="safety">Safety</TabsTrigger>
          </TabsList>

          <TabsContent value="distance" className="space-y-4 mt-6">
            <Card className="border-2 border-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Distance Champions
                </CardTitle>
                <CardDescription>Top riders by total kilometers traveled</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {distanceLeaderboard.map((entry) => (
                  <div
                    key={entry.rank}
                    className={`flex items-center justify-between p-3 rounded-lg ${
                      entry.isCurrentUser ? 'bg-primary/10 border-2 border-primary' : 'bg-muted/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 flex justify-center">{getRankIcon(entry.rank)}</div>
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-primary/20 text-primary-foreground">
                          {entry.name.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold">{entry.name}</p>
                        {entry.isCurrentUser && (
                          <Badge variant="secondary" className="text-xs mt-1">
                            You
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-primary">{entry.value}</p>
                      <p className="text-xs text-muted-foreground">km</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pitstops" className="space-y-4 mt-6">
            <Card className="border-2 border-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Coffee className="h-5 w-5 text-primary" />
                  Pit-Stop Masters
                </CardTitle>
                <CardDescription>Top riders by approved pit-stop suggestions</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {pitStopLeaderboard.map((entry) => (
                  <div
                    key={entry.rank}
                    className={`flex items-center justify-between p-3 rounded-lg ${
                      entry.isCurrentUser ? 'bg-primary/10 border-2 border-primary' : 'bg-muted/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 flex justify-center">{getRankIcon(entry.rank)}</div>
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-primary/20 text-primary-foreground">
                          {entry.name.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold">{entry.name}</p>
                        {entry.isCurrentUser && (
                          <Badge variant="secondary" className="text-xs mt-1">
                            You
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-primary">{entry.value}</p>
                      <p className="text-xs text-muted-foreground">stops</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="safety" className="space-y-4 mt-6">
            <Card className="border-2 border-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-primary" />
                  Safety Heroes
                </CardTitle>
                <CardDescription>Top riders by incidents reported and resolved</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {safetyLeaderboard.map((entry) => (
                  <div
                    key={entry.rank}
                    className={`flex items-center justify-between p-3 rounded-lg ${
                      entry.isCurrentUser ? 'bg-primary/10 border-2 border-primary' : 'bg-muted/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 flex justify-center">{getRankIcon(entry.rank)}</div>
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-primary/20 text-primary-foreground">
                          {entry.name.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold">{entry.name}</p>
                        {entry.isCurrentUser && (
                          <Badge variant="secondary" className="text-xs mt-1">
                            You
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-primary">{entry.value}</p>
                      <p className="text-xs text-muted-foreground">reports</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Achievements Section */}
        <Card className="border-2 border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-primary" />
              Your Achievements
            </CardTitle>
            <CardDescription>Milestones and badges you've earned</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {achievements.map((achievement) => (
              <div
                key={achievement.id}
                className={`p-4 rounded-lg border-2 ${
                  achievement.unlocked
                    ? 'bg-primary/10 border-primary'
                    : 'bg-muted/50 border-border opacity-60'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg ${achievement.unlocked ? 'bg-primary/20' : 'bg-muted'}`}>
                    {getAchievementIcon(achievement.id)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="font-semibold">{achievement.name}</h4>
                      {achievement.unlocked && (
                        <Badge variant="default" className="text-xs">
                          Unlocked
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">{achievement.description}</p>
                    {!achievement.unlocked && achievement.progress !== undefined && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>Progress</span>
                          <span>{achievement.progress}%</span>
                        </div>
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary transition-all"
                            style={{ width: `${achievement.progress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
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

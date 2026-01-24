import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { useGetCallerUserProfile } from '../hooks/useQueries';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import ProfileEdit from '../components/ProfileEdit';
import { 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  Users, 
  Coffee,
  LogOut,
  Edit,
  Map,
  AlertTriangle,
  History,
  MessageCircle,
  Trophy,
} from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { clearAllSessions } from '../lib/sessionManager';

export default function ProfileView() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { clear, identity } = useInternetIdentity();
  const { data: userProfile, isLoading } = useGetCallerUserProfile();
  const [isEditing, setIsEditing] = useState(false);

  const handleLogout = async () => {
    try {
      clearAllSessions();
      queryClient.clear();
      await clear();
      toast.success('Logged out successfully');
      navigate({ to: '/' });
    } catch (error) {
      toast.error('Failed to logout');
    }
  };

  const handleSaveProfile = () => {
    setIsEditing(false);
    queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
  };

  if (isLoading) {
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
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>Profile Not Found</CardTitle>
            <CardDescription>Unable to load your profile information</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate({ to: '/' })} className="w-full">
              Return to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isEditing) {
    return <ProfileEdit profile={userProfile} onCancel={() => setIsEditing(false)} onSave={handleSaveProfile} />;
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const profileImageUrl = userProfile.profilePicture?.getDirectURL();

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-card to-background">
      {/* Header */}
      <header className="w-full py-6 px-4 border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/assets/generated/squadride-logo-transparent.dim_200x200.png" alt="SquadRide" className="h-12 w-12" />
            <h1 className="text-2xl font-bold text-foreground">SquadRide</h1>
          </div>
          <Button variant="ghost" onClick={handleLogout} className="text-destructive hover:text-destructive hover:bg-destructive/10">
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Profile Card */}
        <Card className="mb-8 border-2 border-border shadow-xl">
          <CardHeader className="text-center pb-4">
            <div className="flex justify-center mb-4">
              <Avatar className="h-32 w-32 border-4 border-primary">
                <AvatarImage src={profileImageUrl} alt={userProfile.name} />
                <AvatarFallback className="text-3xl bg-primary/20 text-primary-foreground">
                  {getInitials(userProfile.name)}
                </AvatarFallback>
              </Avatar>
            </div>
            <CardTitle className="text-3xl">{userProfile.name}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <Phone className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Phone Number</p>
                  <p className="font-medium">{userProfile.phoneNumber}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <Mail className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Emergency Contact</p>
                  <p className="font-medium">{userProfile.emergencyEmail}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <MapPin className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Route Preference</p>
                  <p className="font-medium capitalize">{userProfile.ridePreferences.routeType}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <User className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Vehicle Type</p>
                  <p className="font-medium capitalize">{userProfile.ridePreferences.vehicleType}</p>
                </div>
              </div>
            </div>

            <Button onClick={() => setIsEditing(true)} className="w-full h-12 text-lg" size="lg">
              <Edit className="mr-2 h-5 w-5" />
              Edit Profile
            </Button>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 border-border" onClick={() => navigate({ to: '/map' })}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Map className="h-6 w-6 text-primary" />
                Map View
              </CardTitle>
              <CardDescription>View your location and squad members</CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 border-border" onClick={() => navigate({ to: '/squads' })}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Users className="h-6 w-6 text-primary" />
                My Squads
              </CardTitle>
              <CardDescription>Manage your riding groups</CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 border-border" onClick={() => navigate({ to: '/pit-stops' })}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Coffee className="h-6 w-6 text-primary" />
                Pit-Stops
              </CardTitle>
              <CardDescription>Vote on stops and suggestions</CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 border-border" onClick={() => navigate({ to: '/safety-hub' })}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <AlertTriangle className="h-6 w-6 text-destructive" />
                Safety Hub
              </CardTitle>
              <CardDescription>Emergency SOS and incident reports</CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 border-border" onClick={() => navigate({ to: '/ride-history' })}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <History className="h-6 w-6 text-primary" />
                Ride History
              </CardTitle>
              <CardDescription>View and replay past rides</CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 border-border" onClick={() => navigate({ to: '/chat' })}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <MessageCircle className="h-6 w-6 text-primary" />
                Group Chat
              </CardTitle>
              <CardDescription>Chat with your squad members</CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 border-border" onClick={() => navigate({ to: '/leaderboard' })}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Trophy className="h-6 w-6 text-primary" />
                Leaderboard
              </CardTitle>
              <CardDescription>Rankings and achievements</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full py-6 px-4 border-t border-border bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto text-center text-sm text-muted-foreground">
          Created by Sparsh Tabhane
        </div>
      </footer>
    </div>
  );
}

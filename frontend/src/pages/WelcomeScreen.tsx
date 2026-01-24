import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useNavigate } from '@tanstack/react-router';
import { Shield, Users, Smartphone, UserCog } from 'lucide-react';

export default function WelcomeScreen() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-card to-background flex flex-col">
      {/* Header */}
      <header className="w-full py-6 px-4">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/assets/generated/squadride-logo-transparent.dim_200x200.png" alt="SquadRide" className="h-12 w-12" />
            <h1 className="text-2xl font-bold text-foreground">SquadRide</h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md space-y-8">
          {/* Hero Section */}
          <div className="text-center space-y-4 mb-8">
            <h2 className="text-4xl md:text-5xl font-bold text-foreground">
              Ride Together,
              <span className="block text-primary">Save Together</span>
            </h2>
            <p className="text-lg text-muted-foreground">
              Join the community of riders sharing journeys and experiences
            </p>
          </div>

          {/* Features */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="text-center space-y-2">
              <div className="mx-auto w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <p className="text-sm text-muted-foreground">Community</p>
            </div>
            <div className="text-center space-y-2">
              <div className="mx-auto w-12 h-12 rounded-full bg-secondary/20 flex items-center justify-center">
                <Shield className="h-6 w-6 text-secondary-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">Secure</p>
            </div>
            <div className="text-center space-y-2">
              <div className="mx-auto w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                <Smartphone className="h-6 w-6 text-primary" />
              </div>
              <p className="text-sm text-muted-foreground">Easy</p>
            </div>
          </div>

          {/* Login Options */}
          <Card className="border-2 border-border shadow-xl">
            <CardHeader className="space-y-1">
              <CardTitle className="text-2xl text-center">Get Started</CardTitle>
              <CardDescription className="text-center">
                Choose your login type
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                onClick={() => navigate({ to: '/user-login' })}
                className="w-full h-14 text-lg font-semibold bg-primary hover:bg-primary/90"
                size="lg"
              >
                <Smartphone className="mr-2 h-5 w-5" />
                User Login
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">Or</span>
                </div>
              </div>

              <Button
                onClick={() => navigate({ to: '/admin-login' })}
                className="w-full h-14 text-lg font-semibold bg-secondary hover:bg-secondary/90 text-secondary-foreground"
                size="lg"
              >
                <UserCog className="mr-2 h-5 w-5" />
                Admin Login
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full py-6 px-4 border-t border-border">
        <div className="container mx-auto text-center text-sm text-muted-foreground">
          Created by Sparsh Tabhane
        </div>
      </footer>
    </div>
  );
}

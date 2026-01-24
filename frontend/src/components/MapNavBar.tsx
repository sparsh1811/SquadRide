import { useNavigate, useLocation } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { User, History, Trophy, Users } from 'lucide-react';

export default function MapNavBar() {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    {
      id: 'profile',
      label: 'Profile',
      icon: User,
      path: '/profile',
      iconSrc: '/assets/generated/nav-profile-icon-transparent.dim_64x64.png',
    },
    {
      id: 'ride-history',
      label: 'Ride History',
      icon: History,
      path: '/ride-history',
      iconSrc: '/assets/generated/nav-ride-history-icon-transparent.dim_64x64.png',
    },
    {
      id: 'leaderboard',
      label: 'Leaderboard',
      icon: Trophy,
      path: '/leaderboard',
      iconSrc: '/assets/generated/nav-leaderboard-icon-transparent.dim_64x64.png',
    },
    {
      id: 'squads',
      label: 'My Squads',
      icon: Users,
      path: '/squads',
      iconSrc: '/assets/generated/nav-squads-icon-transparent.dim_64x64.png',
    },
  ];

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  const handleNavigation = (path: string) => {
    navigate({ to: path });
  };

  return (
    <>
      {/* Mobile Navigation - Fixed Bottom with high z-index for persistent visibility */}
      <nav 
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-t-2 border-border shadow-2xl"
        style={{ 
          pointerEvents: 'auto',
          touchAction: 'manipulation',
        }}
      >
        <div className="flex items-center justify-around px-2 py-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            
            return (
              <Button
                key={item.id}
                onClick={() => handleNavigation(item.path)}
                variant="ghost"
                className={`flex flex-col items-center justify-center gap-1 h-auto py-2 px-3 min-w-[72px] transition-all duration-300 ${
                  active
                    ? 'bg-primary/20 text-primary border-2 border-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                <Icon className={`h-7 w-7 ${active ? 'text-primary' : ''}`} />
                <span className={`text-xs font-medium ${active ? 'text-primary' : ''}`}>
                  {item.label}
                </span>
              </Button>
            );
          })}
        </div>
      </nav>

      {/* Desktop Navigation - Fixed Top Right with high z-index for persistent visibility */}
      <nav 
        className="hidden md:block fixed top-24 right-4 z-50 bg-background/95 backdrop-blur-sm border-2 border-border rounded-lg shadow-2xl overflow-hidden animate-slide-left"
        style={{ 
          pointerEvents: 'auto',
          touchAction: 'manipulation',
        }}
      >
        <div className="flex flex-col">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            
            return (
              <Button
                key={item.id}
                onClick={() => handleNavigation(item.path)}
                variant="ghost"
                className={`flex items-center justify-start gap-3 h-16 px-6 rounded-none border-b border-border last:border-b-0 transition-all duration-300 ${
                  active
                    ? 'bg-primary/20 text-primary border-l-4 border-l-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted border-l-4 border-l-transparent'
                }`}
              >
                <Icon className={`h-6 w-6 ${active ? 'text-primary' : ''}`} />
                <span className={`text-base font-medium ${active ? 'text-primary' : ''}`}>
                  {item.label}
                </span>
              </Button>
            );
          })}
        </div>
      </nav>

      {/* Tablet Navigation - Fixed Side with high z-index for persistent visibility */}
      <nav 
        className="hidden sm:block md:hidden fixed left-4 top-1/2 -translate-y-1/2 z-50 bg-background/95 backdrop-blur-sm border-2 border-border rounded-lg shadow-2xl overflow-hidden animate-slide-right"
        style={{ 
          pointerEvents: 'auto',
          touchAction: 'manipulation',
        }}
      >
        <div className="flex flex-col">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            
            return (
              <Button
                key={item.id}
                onClick={() => handleNavigation(item.path)}
                variant="ghost"
                className={`flex flex-col items-center justify-center gap-2 h-20 w-20 rounded-none border-b border-border last:border-b-0 transition-all duration-300 ${
                  active
                    ? 'bg-primary/20 text-primary border-l-4 border-l-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted border-l-4 border-l-transparent'
                }`}
              >
                <Icon className={`h-7 w-7 ${active ? 'text-primary' : ''}`} />
                <span className={`text-xs font-medium ${active ? 'text-primary' : ''}`}>
                  {item.label.split(' ')[0]}
                </span>
              </Button>
            );
          })}
        </div>
      </nav>
    </>
  );
}


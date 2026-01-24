import { useNavigate, useLocation } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { User, History, Trophy, Users, Menu, X } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';

export default function TopNavBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const scrollThreshold = 10; // Minimum scroll distance to trigger hide/show
  const ticking = useRef(false);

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

  useEffect(() => {
    const handleScroll = () => {
      if (!ticking.current) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;

          // Show navbar when at the top of the page
          if (currentScrollY < scrollThreshold) {
            setIsVisible(true);
          } 
          // Hide when scrolling down
          else if (currentScrollY > lastScrollY && currentScrollY > scrollThreshold) {
            setIsVisible(false);
            setMobileMenuOpen(false); // Close mobile menu when hiding
          } 
          // Show when scrolling up
          else if (currentScrollY < lastScrollY) {
            setIsVisible(true);
          }

          setLastScrollY(currentScrollY);
          ticking.current = false;
        });

        ticking.current = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [lastScrollY]);

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  const handleNavigation = (path: string) => {
    navigate({ to: path });
    setMobileMenuOpen(false);
  };

  return (
    <>
      {/* Top Navigation Bar - Fixed at top with auto-hide scroll functionality */}
      <nav 
        className={`fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b-2 border-border shadow-2xl transition-transform duration-300 ease-in-out ${
          isVisible ? 'translate-y-0' : '-translate-y-full'
        }`}
        style={{ 
          pointerEvents: 'auto',
          touchAction: 'manipulation',
        }}
      >
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-20">
            {/* Logo and Brand */}
            <div className="flex items-center gap-3">
              <img 
                src="/assets/generated/squadride-logo-transparent.dim_200x200.png" 
                alt="SquadRide" 
                className="h-10 w-10" 
              />
              <h1 className="text-xl font-bold text-foreground hidden sm:block">SquadRide</h1>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                
                return (
                  <Button
                    key={item.id}
                    onClick={() => handleNavigation(item.path)}
                    variant="ghost"
                    className={`flex items-center gap-3 h-14 px-6 transition-all duration-300 ${
                      active
                        ? 'bg-primary/20 text-primary border-2 border-primary'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                    }`}
                  >
                    <img 
                      src={item.iconSrc} 
                      alt={item.label}
                      className={`h-7 w-7 ${active ? 'opacity-100' : 'opacity-70'}`}
                    />
                    <span className={`text-base font-medium ${active ? 'text-primary' : ''}`}>
                      {item.label}
                    </span>
                  </Button>
                );
              })}
            </div>

            {/* Mobile Menu Button */}
            <Button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              variant="ghost"
              className="md:hidden h-14 w-14 p-0"
            >
              {mobileMenuOpen ? (
                <X className="h-7 w-7" />
              ) : (
                <Menu className="h-7 w-7" />
              )}
            </Button>
          </div>

          {/* Mobile Navigation Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden pb-4 animate-slide-down">
              <div className="flex flex-col gap-2">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.path);
                  
                  return (
                    <Button
                      key={item.id}
                      onClick={() => handleNavigation(item.path)}
                      variant="ghost"
                      className={`flex items-center justify-start gap-4 h-16 px-6 transition-all duration-300 ${
                        active
                          ? 'bg-primary/20 text-primary border-2 border-primary'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                      }`}
                    >
                      <img 
                        src={item.iconSrc} 
                        alt={item.label}
                        className={`h-8 w-8 ${active ? 'opacity-100' : 'opacity-70'}`}
                      />
                      <span className={`text-lg font-medium ${active ? 'text-primary' : ''}`}>
                        {item.label}
                      </span>
                    </Button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </nav>
    </>
  );
}

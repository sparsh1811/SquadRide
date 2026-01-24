import { useEffect, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Plus, Minus, Sun, Moon, AlertCircle, RefreshCw, Clock, Users, MapPin, ShieldAlert, Cloud, CloudRain, Thermometer, Navigation } from 'lucide-react';
import { toast } from 'sonner';
import { useGetCallerUserProfile, useUpdateLocation, useGetSquadLocations, useGetUserSquads, useGetSquadRoute, useGetSquadIncidents, useGetWeatherOverlay } from '../hooks/useQueries';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { IncidentType } from '../backend';

// Mapbox types for window global
declare global {
  interface Window {
    mapboxgl: any;
  }
}

// Mapbox access token from environment variables with default fallback
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || 'pk.eyJ1IjoiZGFkdTE4MTEiLCJhIjoiY21qcmV3ZnBrMzQ0ajNnc2NuZXo1N211byJ9.CGfunwOus3DCemzE-sz9-Q';

interface UserLocation {
  longitude: number;
  latitude: number;
}

// Default fallback location (Mumbai, India)
const DEFAULT_LOCATION = {
  longitude: 72.8777,
  latitude: 19.0760,
  name: 'Mumbai, India',
};

// Dummy squadmate data for fallback when no real riders exist
const DUMMY_SQUADMATES = [
  { id: 'dummy-1', name: 'Alex (Demo)', longitude: 72.88, latitude: 19.08 },
  { id: 'dummy-2', name: 'Jordan (Demo)', longitude: 72.87, latitude: 19.09 },
  { id: 'dummy-3', name: 'Sam (Demo)', longitude: 72.89, latitude: 19.07 },
];

export default function MapView() {
  const navigate = useNavigate();
  const { identity } = useInternetIdentity();
  const { data: userProfile, isLoading: profileLoading } = useGetCallerUserProfile();
  const { data: userSquads = [] } = useGetUserSquads();
  
  // Get first squad for location tracking
  const currentSquad = userSquads[0];
  const currentSquadId = currentSquad?.id;
  
  const { data: squadLocations = [], isLoading: squadLoading } = useGetSquadLocations(currentSquadId);
  const { data: squadRoute = [] } = useGetSquadRoute(currentSquadId);
  const { data: incidents = [] } = useGetSquadIncidents(currentSquadId);
  const updateLocationMutation = useUpdateLocation();
  
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const userMarkerRef = useRef<any>(null);
  const squadMarkersRef = useRef<Map<string, any>>(new Map());
  const pitStopMarkersRef = useRef<Map<string, any>>(new Map());
  const incidentMarkersRef = useRef<Map<string, any>>(new Map());
  
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [mapTheme, setMapTheme] = useState<'light' | 'dark'>('dark');
  const [isLoadingLocation, setIsLoadingLocation] = useState(true);
  const [mapboxLoaded, setMapboxLoaded] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [mapInitialized, setMapInitialized] = useState(false);
  const [locationFallback, setLocationFallback] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [showWeatherOverlay, setShowWeatherOverlay] = useState(false);
  const [weatherData, setWeatherData] = useState<{ temperature: number; precipitation: number; condition: string } | null>(null);

  // Fetch weather data when location is available
  const { data: currentWeather } = useGetWeatherOverlay(
    userLocation ? { lat: userLocation.latitude, lng: userLocation.longitude } : undefined
  );

  useEffect(() => {
    if (currentWeather) {
      setWeatherData(currentWeather);
    }
  }, [currentWeather]);

  // Load Mapbox GL JS from CDN with caching
  useEffect(() => {
    if (window.mapboxgl) {
      setMapboxLoaded(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://api.mapbox.com/mapbox-gl-js/v3.2.0/mapbox-gl.js';
    script.async = true;
    script.onload = () => {
      setMapboxLoaded(true);
    };
    script.onerror = () => {
      const errorMsg = 'Failed to load map library. Please check your internet connection.';
      setInitError(errorMsg);
      console.error('Mapbox script loading error');
      setIsLoadingLocation(false);
    };
    document.head.appendChild(script);

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, []);

  // Upload user location every 7 seconds with optimized batching
  useEffect(() => {
    if (!userLocation || !mapInitialized) return;

    const uploadLocation = () => {
      updateLocationMutation.mutate({
        lat: userLocation.latitude,
        lng: userLocation.longitude,
      });
    };

    // Upload immediately
    uploadLocation();

    // Then upload every 7 seconds
    const intervalId = setInterval(uploadLocation, 7000);

    return () => clearInterval(intervalId);
  }, [userLocation, mapInitialized]);

  // Update last updated timestamp when squad locations change
  useEffect(() => {
    if (squadLocations.length > 0) {
      setLastUpdated(new Date());
    }
  }, [squadLocations]);

  // Track user's current location continuously
  useEffect(() => {
    if (!mapInitialized || !navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { longitude, latitude } = position.coords;
        setUserLocation({ longitude, latitude });
        
        // Update user marker on map
        if (map.current && userMarkerRef.current) {
          userMarkerRef.current.setLngLat([longitude, latitude]);
        }
      },
      (error) => {
        console.error('Geolocation watch error:', error);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 10000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [mapInitialized]);

  // Initialize map with performance optimizations
  useEffect(() => {
    if (!mapContainer.current || map.current || !mapboxLoaded || !userProfile) return;

    // Validate Mapbox token
    if (!MAPBOX_TOKEN || MAPBOX_TOKEN === '' || MAPBOX_TOKEN === 'undefined') {
      const errorMsg = 'Mapbox access token is not configured. Please set VITE_MAPBOX_ACCESS_TOKEN in your environment variables.';
      setInitError(errorMsg);
      console.error('Mapbox token validation failed:', MAPBOX_TOKEN);
      setIsLoadingLocation(false);
      return;
    }

    const mapboxgl = window.mapboxgl;
    mapboxgl.accessToken = MAPBOX_TOKEN;

    // Function to initialize map with given coordinates
    const initializeMap = (longitude: number, latitude: number, isFallback = false) => {
      try {
        console.log('Initializing map with coordinates:', { longitude, latitude, isFallback });

        map.current = new mapboxgl.Map({
          container: mapContainer.current!,
          style: `mapbox://styles/mapbox/${mapTheme}-v11`,
          center: [longitude, latitude],
          zoom: 13,
          pitch: 0,
          attributionControl: true,
          // Performance optimizations
          preserveDrawingBuffer: false,
          refreshExpiredTiles: false,
          maxTileCacheSize: 50,
        });

        // Add navigation controls
        map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

        // Handle map load event
        map.current.on('load', () => {
          console.log('Map loaded successfully');
          setMapInitialized(true);
          setIsLoadingLocation(false);

          // Create custom marker element for current user with enhanced visibility
          const userMarkerEl = document.createElement('div');
          userMarkerEl.className = 'user-marker';
          userMarkerEl.style.width = '48px';
          userMarkerEl.style.height = '48px';
          userMarkerEl.style.borderRadius = '50%';
          userMarkerEl.style.backgroundColor = '#FF5F1F'; // Electric Orange
          userMarkerEl.style.border = '4px solid white';
          userMarkerEl.style.boxShadow = '0 0 30px rgba(255, 95, 31, 1), 0 0 60px rgba(255, 95, 31, 0.6)';
          userMarkerEl.style.animation = 'pulse-bright 2s infinite';
          userMarkerEl.style.cursor = 'pointer';

          // Add enhanced pulsing animation for night mode visibility
          const style = document.createElement('style');
          style.textContent = `
            @keyframes pulse-bright {
              0%, 100% {
                box-shadow: 0 0 30px rgba(255, 95, 31, 1), 0 0 60px rgba(255, 95, 31, 0.6);
                transform: scale(1);
              }
              50% {
                box-shadow: 0 0 50px rgba(255, 95, 31, 1), 0 0 100px rgba(255, 95, 31, 0.8);
                transform: scale(1.15);
              }
            }
          `;
          document.head.appendChild(style);

          // Add user marker
          userMarkerRef.current = new mapboxgl.Marker({ element: userMarkerEl })
            .setLngLat([longitude, latitude])
            .setPopup(
              new mapboxgl.Popup({ offset: 25 }).setHTML(
                `<div style="color: #121212; font-weight: bold; padding: 4px;">You (${userProfile.name})</div>`
              )
            )
            .addTo(map.current!);

          // Show notification if using fallback location
          if (isFallback) {
            toast.info(`Using default location: ${DEFAULT_LOCATION.name}`, {
              description: 'Unable to access your current location',
            });
          }
        });

        // Handle map errors
        map.current.on('error', (e: any) => {
          console.error('Map error:', e);
          const errorMsg = 'Map initialization error. Please check your Mapbox token and try again.';
          setInitError(errorMsg);
          setIsLoadingLocation(false);
        });

        // Ensure map resizes properly
        setTimeout(() => {
          if (map.current) {
            map.current.resize();
          }
        }, 100);
      } catch (error) {
        console.error('Error initializing map:', error);
        const errorMsg = 'Failed to initialize map. Please try refreshing the page.';
        setInitError(errorMsg);
        setIsLoadingLocation(false);
      }
    };

    // Get user's current location
    if (navigator.geolocation) {
      const timeoutId = setTimeout(() => {
        console.warn('Geolocation timeout, using fallback location');
        setLocationFallback(true);
        setUserLocation(DEFAULT_LOCATION);
        initializeMap(DEFAULT_LOCATION.longitude, DEFAULT_LOCATION.latitude, true);
      }, 10000); // 10 second timeout

      navigator.geolocation.getCurrentPosition(
        (position) => {
          clearTimeout(timeoutId);
          const { longitude, latitude } = position.coords;
          console.log('Geolocation success:', { longitude, latitude });
          setUserLocation({ longitude, latitude });
          initializeMap(longitude, latitude, false);
        },
        (error) => {
          clearTimeout(timeoutId);
          console.error('Geolocation error:', error.code, error.message);
          setLocationFallback(true);
          setUserLocation(DEFAULT_LOCATION);
          initializeMap(DEFAULT_LOCATION.longitude, DEFAULT_LOCATION.latitude, true);
        },
        {
          enableHighAccuracy: true,
          timeout: 8000,
          maximumAge: 0,
        }
      );
    } else {
      console.warn('Geolocation not supported');
      setLocationFallback(true);
      setUserLocation(DEFAULT_LOCATION);
      initializeMap(DEFAULT_LOCATION.longitude, DEFAULT_LOCATION.latitude, true);
    }

    return () => {
      if (map.current) {
        console.log('Cleaning up map');
        map.current.remove();
        map.current = null;
        setMapInitialized(false);
      }
    };
  }, [mapboxLoaded, mapTheme, userProfile]);

  // Update squadmate markers with enhanced visibility
  useEffect(() => {
    if (!map.current || !mapInitialized || !identity) return;

    const mapboxgl = window.mapboxgl;
    const currentUserId = identity.getPrincipal().toString();

    // Filter out current user from squad locations
    const otherRiders = squadLocations.filter(
      (loc) => loc.id.toString() !== currentUserId
    );

    // Use dummy data if no other riders exist
    const ridersToDisplay = otherRiders.length > 0 ? otherRiders : DUMMY_SQUADMATES.map(dummy => ({
      id: { toString: () => dummy.id } as any,
      coordinates: {
        lat: dummy.latitude,
        lng: dummy.longitude,
        timestamp: BigInt(Date.now() * 1_000_000),
      },
      lastUpdate: BigInt(Date.now() * 1_000_000),
    }));

    // Get current marker IDs
    const currentMarkerIds = new Set(squadMarkersRef.current.keys());
    const newMarkerIds = new Set(ridersToDisplay.map((loc) => loc.id.toString()));

    // Remove markers that no longer exist
    currentMarkerIds.forEach((id) => {
      if (!newMarkerIds.has(id)) {
        const marker = squadMarkersRef.current.get(id);
        if (marker) {
          marker.remove();
          squadMarkersRef.current.delete(id);
        }
      }
    });

    // Add or update markers with enhanced visibility
    ridersToDisplay.forEach((location, index) => {
      const riderId = location.id.toString();
      const { lat, lng } = location.coordinates;

      // Check if marker already exists
      if (squadMarkersRef.current.has(riderId)) {
        // Update existing marker position with smooth transition
        const marker = squadMarkersRef.current.get(riderId);
        marker.setLngLat([lng, lat]);
      } else {
        // Create new marker with enhanced night mode visibility
        const el = document.createElement('div');
        el.className = 'squadmate-marker';
        el.style.width = '40px';
        el.style.height = '40px';
        el.style.borderRadius = '50%';
        el.style.backgroundColor = '#FFD700'; // Sunshine Yellow
        el.style.border = '4px solid #121212'; // Deep Charcoal
        el.style.boxShadow = '0 0 20px rgba(255, 215, 0, 0.8), 0 0 40px rgba(255, 215, 0, 0.4)';
        el.style.cursor = 'pointer';
        el.style.transition = 'all 0.3s ease';

        const isDummy = riderId.startsWith('dummy-');
        const displayName = isDummy 
          ? DUMMY_SQUADMATES.find(d => d.id === riderId)?.name || 'Rider'
          : `Rider ${index + 1}`;

        const marker = new mapboxgl.Marker({ element: el })
          .setLngLat([lng, lat])
          .setPopup(
            new mapboxgl.Popup({ offset: 25 }).setHTML(
              `<div style="color: #121212; font-weight: bold; padding: 4px;">${displayName}</div>`
            )
          )
          .addTo(map.current!);

        squadMarkersRef.current.set(riderId, marker);
      }
    });

    console.log(`Updated ${ridersToDisplay.length} squadmate markers`);
  }, [squadLocations, mapInitialized, identity]);

  // Update pit-stop markers with enhanced visibility
  useEffect(() => {
    if (!map.current || !mapInitialized) return;

    const mapboxgl = window.mapboxgl;

    // Get current pit-stop marker IDs
    const currentPitStopIds = new Set(pitStopMarkersRef.current.keys());
    const newPitStopIds = new Set(squadRoute.map((stop) => stop.id));

    // Remove markers that no longer exist
    currentPitStopIds.forEach((id) => {
      if (!newPitStopIds.has(id)) {
        const marker = pitStopMarkersRef.current.get(id);
        if (marker) {
          marker.remove();
          pitStopMarkersRef.current.delete(id);
        }
      }
    });

    // Add or update pit-stop markers with enhanced visibility
    squadRoute.forEach((pitStop) => {
      const { lat, lng } = pitStop.location;

      if (pitStopMarkersRef.current.has(pitStop.id)) {
        // Update existing marker
        const marker = pitStopMarkersRef.current.get(pitStop.id);
        marker.setLngLat([lng, lat]);
      } else {
        // Create new marker with bright colors for night mode
        const el = document.createElement('div');
        el.className = 'pitstop-marker';
        el.style.width = '44px';
        el.style.height = '44px';
        el.style.borderRadius = '50%';
        el.style.backgroundColor = '#10b981'; // Bright green
        el.style.border = '4px solid white';
        el.style.boxShadow = '0 0 25px rgba(16, 185, 129, 0.9), 0 0 50px rgba(16, 185, 129, 0.5)';
        el.style.cursor = 'pointer';
        el.style.display = 'flex';
        el.style.alignItems = 'center';
        el.style.justifyContent = 'center';
        el.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="white"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>';

        const marker = new mapboxgl.Marker({ element: el })
          .setLngLat([lng, lat])
          .setPopup(
            new mapboxgl.Popup({ offset: 25 }).setHTML(
              `<div style="color: #121212; padding: 4px;">
                <div style="font-weight: bold;">${pitStop.details.name}</div>
                <div style="font-size: 12px; color: #666;">Approved Pit-Stop</div>
              </div>`
            )
          )
          .addTo(map.current!);

        pitStopMarkersRef.current.set(pitStop.id, marker);
      }
    });

    console.log(`Updated ${squadRoute.length} pit-stop markers`);
  }, [squadRoute, mapInitialized]);

  // Update incident markers with enhanced visibility
  useEffect(() => {
    if (!map.current || !mapInitialized) return;

    const mapboxgl = window.mapboxgl;

    // Get current incident marker IDs
    const currentIncidentIds = new Set(incidentMarkersRef.current.keys());
    const newIncidentIds = new Set(incidents.map((incident) => incident.id));

    // Remove markers that no longer exist
    currentIncidentIds.forEach((id) => {
      if (!newIncidentIds.has(id)) {
        const marker = incidentMarkersRef.current.get(id);
        if (marker) {
          marker.remove();
          incidentMarkersRef.current.delete(id);
        }
      }
    });

    // Add or update incident markers with enhanced visibility
    incidents.forEach((incident) => {
      const { lat, lng } = incident.coordinates;
      const isBreakdown = incident.incidentType === IncidentType.breakdown;

      if (incidentMarkersRef.current.has(incident.id)) {
        // Update existing marker
        const marker = incidentMarkersRef.current.get(incident.id);
        marker.setLngLat([lng, lat]);
      } else {
        // Create new marker with bright colors and enhanced pulsing
        const el = document.createElement('div');
        el.className = 'incident-marker';
        el.style.width = '48px';
        el.style.height = '48px';
        el.style.borderRadius = '50%';
        el.style.backgroundColor = isBreakdown ? '#f97316' : '#ef4444'; // Bright orange/red
        el.style.border = '4px solid white';
        el.style.boxShadow = `0 0 30px ${isBreakdown ? 'rgba(249, 115, 22, 1)' : 'rgba(239, 68, 68, 1)'}, 0 0 60px ${isBreakdown ? 'rgba(249, 115, 22, 0.6)' : 'rgba(239, 68, 68, 0.6)'}`;
        el.style.cursor = 'pointer';
        el.style.display = 'flex';
        el.style.alignItems = 'center';
        el.style.justifyContent = 'center';
        el.style.animation = 'pulse-incident-bright 2s infinite';

        // Add enhanced pulsing animation for incidents
        if (!document.getElementById('incident-pulse-bright-style')) {
          const style = document.createElement('style');
          style.id = 'incident-pulse-bright-style';
          style.textContent = `
            @keyframes pulse-incident-bright {
              0%, 100% {
                transform: scale(1);
                opacity: 1;
              }
              50% {
                transform: scale(1.2);
                opacity: 0.85;
              }
            }
          `;
          document.head.appendChild(style);
        }

        // Add icon
        if (isBreakdown) {
          el.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24" fill="white"><path d="M22.7 19l-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.4 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4z"/></svg>';
        } else {
          el.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24" fill="white"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>';
        }

        const marker = new mapboxgl.Marker({ element: el })
          .setLngLat([lng, lat])
          .setPopup(
            new mapboxgl.Popup({ offset: 25 }).setHTML(
              `<div style="color: #121212; padding: 4px;">
                <div style="font-weight: bold; color: ${isBreakdown ? '#f97316' : '#ef4444'};">
                  ${isBreakdown ? 'Breakdown' : 'Accident'}
                </div>
                <div style="font-size: 12px; color: #666;">Active Incident</div>
              </div>`
            )
          )
          .addTo(map.current!);

        incidentMarkersRef.current.set(incident.id, marker);
      }
    });

    console.log(`Updated ${incidents.length} incident markers`);
  }, [incidents, mapInitialized]);

  // Handle theme toggle with smooth transition
  const toggleTheme = () => {
    if (!map.current) return;
    const newTheme = mapTheme === 'light' ? 'dark' : 'light';
    setMapTheme(newTheme);
    map.current.setStyle(`mapbox://styles/mapbox/${newTheme}-v11`);
  };

  // Handle zoom in
  const zoomIn = () => {
    if (map.current) {
      map.current.zoomIn({ duration: 300 });
    }
  };

  // Handle zoom out
  const zoomOut = () => {
    if (map.current) {
      map.current.zoomOut({ duration: 300 });
    }
  };

  // Toggle weather overlay
  const toggleWeatherOverlay = () => {
    setShowWeatherOverlay(!showWeatherOverlay);
    if (!showWeatherOverlay && weatherData) {
      toast.success('Weather overlay enabled', {
        description: `${weatherData.temperature}°C, ${weatherData.condition}`,
      });
    }
  };

  // Handle retry
  const handleRetry = () => {
    setInitError(null);
    setIsLoadingLocation(true);
    setMapInitialized(false);
    setLocationFallback(false);
    
    // Clean up existing map
    if (map.current) {
      map.current.remove();
      map.current = null;
    }

    // Reload the page to reinitialize everything
    window.location.reload();
  };

  // Format last updated time
  const formatLastUpdated = () => {
    const now = new Date();
    const diff = Math.floor((now.getTime() - lastUpdated.getTime()) / 1000);
    
    if (diff < 10) return 'Just now';
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return lastUpdated.toLocaleTimeString();
  };

  // Check if profile exists - if not, the App.tsx will handle redirection
  if (profileLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center animate-fade-in">
          <div className="mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Loading profile...</p>
        </div>
      </div>
    );
  }

  // Safety fallback - should not happen as App.tsx handles this
  if (!userProfile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center animate-fade-in">
          <div className="mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">Redirecting to profile setup...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen overflow-hidden">
      {/* Map Container - Fixed height with guaranteed 100vh */}
      <div 
        ref={mapContainer} 
        className="absolute inset-0 w-full h-full"
        style={{ 
          minHeight: '100vh',
          height: '100vh',
          width: '100%',
          touchAction: 'pan-x pan-y',
        }}
      />

      {/* Error Overlay */}
      {initError && (
        <div className="absolute inset-0 bg-background/95 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <Alert variant="destructive" className="max-w-md shadow-2xl">
            <AlertCircle className="h-5 w-5" />
            <AlertTitle className="text-lg font-bold">Map Initialization Error</AlertTitle>
            <AlertDescription className="mt-3 space-y-4">
              <p className="text-sm">{initError}</p>
              <div className="space-y-2">
                <p className="text-sm font-semibold">To fix this issue:</p>
                <ol className="text-sm list-decimal list-inside space-y-1.5 pl-2">
                  <li>Get a free Mapbox access token from{' '}
                    <a 
                      href="https://account.mapbox.com/" 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="underline text-primary hover:text-primary/80"
                    >
                      mapbox.com
                    </a>
                  </li>
                  <li>Create a <code className="bg-muted px-1.5 py-0.5 rounded text-xs">.env</code> file in your project root</li>
                  <li>Add: <code className="bg-muted px-1.5 py-0.5 rounded text-xs">VITE_MAPBOX_ACCESS_TOKEN=your_token_here</code></li>
                  <li>Restart the development server</li>
                </ol>
              </div>
              <div className="flex gap-2 pt-2">
                <Button
                  onClick={handleRetry}
                  variant="outline"
                  size="lg"
                  className="flex items-center gap-2 h-12 min-w-[120px]"
                >
                  <RefreshCw className="h-5 w-5" />
                  Retry
                </Button>
                <Button
                  onClick={() => navigate({ to: '/profile' })}
                  variant="default"
                  size="lg"
                  className="h-12 min-w-[120px]"
                >
                  Go Back
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Loading Overlay */}
      {(isLoadingLocation || !mapboxLoaded) && !initError && (
        <div className="absolute inset-0 bg-background/90 backdrop-blur-sm flex items-center justify-center z-40 animate-fade-in">
          <div className="text-center">
            <div className="mb-4 h-16 w-16 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
            <p className="text-foreground font-medium text-lg">
              {!mapboxLoaded ? 'Loading map library...' : 'Getting your location...'}
            </p>
            <p className="text-muted-foreground text-sm mt-2">
              {!mapboxLoaded ? 'Please wait' : 'This may take a few seconds'}
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="absolute top-0 left-0 right-0 z-30 bg-background/90 backdrop-blur-sm border-b border-border shadow-sm animate-slide-down">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              onClick={() => navigate({ to: '/profile' })}
              variant="ghost"
              size="lg"
              className="h-14 w-14 p-0 hover:bg-primary/20 transition-all duration-300"
            >
              <ArrowLeft className="h-7 w-7" />
            </Button>
            <div className="flex items-center gap-2">
              <img 
                src="/assets/generated/squadride-logo-transparent.dim_200x200.png" 
                alt="SquadRide" 
                className="h-8 w-8" 
              />
              <h1 className="text-xl font-bold text-foreground">Squad Map</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={() => navigate({ to: '/safety-hub' })}
              variant="outline"
              size="lg"
              className="h-14 min-w-[120px] border-red-500 text-red-500 hover:bg-red-500/10 transition-all duration-300"
            >
              <ShieldAlert className="mr-2 h-6 w-6" />
              <span className="hidden sm:inline">Safety</span>
            </Button>
            <Button
              onClick={() => navigate({ to: '/pit-stops' })}
              variant="outline"
              size="lg"
              className="h-14 min-w-[120px] transition-all duration-300"
            >
              <MapPin className="mr-2 h-6 w-6" />
              <span className="hidden sm:inline">Pit-Stops</span>
            </Button>
            <Button
              onClick={() => navigate({ to: '/squads' })}
              variant="outline"
              size="lg"
              className="h-14 min-w-[120px] transition-all duration-300"
            >
              <Users className="mr-2 h-6 w-6" />
              <span className="hidden sm:inline">Squads</span>
            </Button>
            {locationFallback && (
              <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground bg-muted px-3 py-1.5 rounded-full">
                <AlertCircle className="h-4 w-4" />
                <span>Using default location</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Weather Overlay Display */}
      {!initError && mapInitialized && showWeatherOverlay && weatherData && (
        <div className="absolute top-24 left-4 z-20 bg-background/95 backdrop-blur-sm rounded-lg border-2 border-border shadow-xl p-4 animate-slide-right">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              {(weatherData.precipitation ?? 0) > 0 ? (
                <CloudRain className="h-8 w-8 text-blue-500" />
              ) : (
                <Cloud className="h-8 w-8 text-gray-500" />
              )}
              <div>
                <div className="flex items-center gap-2">
                  <Thermometer className="h-5 w-5 text-primary" />
                  <span className="text-2xl font-bold text-foreground">{weatherData.temperature}°C</span>
                </div>
                <p className="text-sm text-muted-foreground">{weatherData.condition}</p>
                {(weatherData.precipitation ?? 0) > 0 && (
                  <p className="text-xs text-blue-500">Rain: {weatherData.precipitation}mm</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Last Updated Badge */}
      {!initError && mapInitialized && (
        <div className="absolute top-24 right-4 z-20 bg-background/95 backdrop-blur-sm rounded-lg border-2 border-border shadow-xl px-4 py-2 flex items-center gap-2 animate-slide-left">
          <Clock className="h-5 w-5 text-primary" />
          <span className="text-sm font-medium text-foreground">
            Last Updated: {formatLastUpdated()}
          </span>
        </div>
      )}

      {/* Map Controls - Enhanced for glove-friendly operation */}
      {!initError && mapInitialized && (
        <div className="absolute bottom-28 right-4 z-20 flex flex-col gap-3 animate-slide-up">
          {/* Zoom Controls */}
          <div className="bg-background/95 backdrop-blur-sm rounded-lg border-2 border-border shadow-xl overflow-hidden">
            <Button
              onClick={zoomIn}
              variant="ghost"
              size="lg"
              className="h-16 w-16 rounded-none border-b border-border hover:bg-primary/20 transition-all duration-300"
            >
              <Plus className="h-7 w-7" />
            </Button>
            <Button
              onClick={zoomOut}
              variant="ghost"
              size="lg"
              className="h-16 w-16 rounded-none hover:bg-primary/20 transition-all duration-300"
            >
              <Minus className="h-7 w-7" />
            </Button>
          </div>

          {/* Weather Toggle */}
          <Button
            onClick={toggleWeatherOverlay}
            size="lg"
            className={`h-16 w-16 bg-background/95 backdrop-blur-sm border-2 shadow-xl transition-all duration-300 ${
              showWeatherOverlay ? 'border-primary bg-primary/10' : 'border-border'
            }`}
            variant="ghost"
          >
            {(weatherData?.precipitation ?? 0) > 0 ? (
              <CloudRain className="h-7 w-7" />
            ) : (
              <Cloud className="h-7 w-7" />
            )}
          </Button>

          {/* Theme Toggle */}
          <Button
            onClick={toggleTheme}
            size="lg"
            className="h-16 w-16 bg-background/95 backdrop-blur-sm border-2 border-border shadow-xl hover:bg-primary/20 transition-all duration-300"
            variant="ghost"
          >
            {mapTheme === 'light' ? <Moon className="h-7 w-7" /> : <Sun className="h-7 w-7" />}
          </Button>
        </div>
      )}

      {/* Legend - Enhanced visibility */}
      {!initError && mapInitialized && (
        <div className="absolute bottom-28 left-4 z-20 bg-background/95 backdrop-blur-sm rounded-lg border-2 border-border shadow-xl p-4 max-w-xs animate-slide-up">
          <h3 className="font-bold text-foreground mb-3 text-sm">Legend</h3>
          <div className="space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-primary animate-pulse shadow-lg"></div>
              <span className="text-sm text-foreground font-medium">You</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-secondary border-2 border-foreground shadow-lg"></div>
              <span className="text-sm text-foreground font-medium">Squadmates</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-green-500 border-2 border-white shadow-lg"></div>
              <span className="text-sm text-foreground font-medium">Approved Pit-Stops</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-orange-500 border-2 border-white shadow-lg"></div>
              <span className="text-sm text-foreground font-medium">Breakdown</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-red-500 border-2 border-white shadow-lg"></div>
              <span className="text-sm text-foreground font-medium">Accident</span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-border">
            <p className="text-xs text-muted-foreground">
              {squadLocations.length === 0 ? 'Showing demo riders' : `${squadLocations.length} active riders`}
            </p>
            {squadRoute.length > 0 && (
              <p className="text-xs text-muted-foreground mt-1">
                {squadRoute.length} approved pit-stop{squadRoute.length !== 1 ? 's' : ''}
              </p>
            )}
            {incidents.length > 0 && (
              <p className="text-xs text-muted-foreground mt-1">
                {incidents.length} active incident{incidents.length !== 1 ? 's' : ''}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="absolute bottom-0 left-0 right-0 z-10 bg-background/90 backdrop-blur-sm border-t border-border py-2.5">
        <div className="container mx-auto text-center text-xs text-muted-foreground">
          Created by Sparsh Tabhane
        </div>
      </footer>
    </div>
  );
}

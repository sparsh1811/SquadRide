import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import { UserProfile, Variant_scenic_fastest, Variant_car_bike, ExternalBlob, UserLocation, Squad, SquadInvite, SharedPitStopSuggestion, LocationData, PitStopDetails, Incident, IncidentType, SOSAlert, AdminDashboardMetrics, WeatherCondition, SignUpUserResponse } from '../backend';
import { Principal } from '@icp-sdk/core/principal';

// Production timeout configuration
const QUERY_TIMEOUT = 5000; // 5 seconds for most operations
const PROFILE_SAVE_TIMEOUT = 15000; // 15 seconds for profile save operations
const WEATHER_TIMEOUT = 8000; // 8 seconds for weather API calls

// Production helper function to create timeout promise
function createTimeoutPromise<T>(promise: Promise<T>, timeoutMs: number, errorMessage: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(errorMessage)), timeoutMs)
    ),
  ]);
}

// Production helper function for retry with exponential backoff
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 2,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: Error | undefined;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      
      if (attempt === maxRetries) {
        throw error;
      }
      
      const delay = baseDelay * Math.pow(2, attempt);
      console.log(`[Production] Retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms delay`);
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError || new Error('Retry failed');
}

export function useGetCallerUserProfile() {
  const { actor, isFetching: actorFetching } = useActor();

  const query = useQuery<UserProfile | null>({
    queryKey: ['currentUserProfile'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      try {
        const profile = await createTimeoutPromise(
          actor.getCallerUserProfile(),
          QUERY_TIMEOUT,
          'Profile fetch timeout. Please check your connection.'
        );
        return profile;
      } catch (error: any) {
        if (error.message.includes('timeout')) {
          console.error('[Production] Profile fetch timeout:', error.message);
          throw error;
        }
        console.warn('[Production] Profile fetch error:', error.message);
        return null;
      }
    },
    enabled: !!actor && !actorFetching,
    retry: 2,
    retryDelay: 1000,
    staleTime: 30000,
    gcTime: 60000,
  });

  return {
    ...query,
    isLoading: actorFetching || query.isLoading,
    isFetched: !!actor && query.isFetched,
  };
}

export function useSaveUserProfile() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      phoneNumber,
      name,
      profilePicture,
      emergencyEmail,
      routeType,
      vehicleType,
    }: {
      id: Principal;
      phoneNumber: string;
      name: string;
      profilePicture: ExternalBlob | null;
      emergencyEmail: string;
      routeType: Variant_scenic_fastest;
      vehicleType: Variant_car_bike;
    }) => {
      if (!actor) throw new Error('Actor not available');
      
      const profile: UserProfile = {
        id,
        phoneNumber,
        name,
        profilePicture: profilePicture || undefined,
        emergencyEmail,
        ridePreferences: {
          routeType,
          vehicleType,
        },
        createdAt: BigInt(Date.now() * 1_000_000),
      };
      
      // Production: Use retry mechanism with exponential backoff
      await retryWithBackoff(
        async () => {
          await createTimeoutPromise(
            actor.saveCallerUserProfile(profile),
            PROFILE_SAVE_TIMEOUT,
            'Profile save timeout. Please try again.'
          );
        },
        2,
        1000
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
      queryClient.refetchQueries({ queryKey: ['currentUserProfile'] });
    },
  });
}

export function useSignUpUser() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async ({ phoneNumber, passwordHash }: { phoneNumber: string; passwordHash: string }) => {
      if (!actor) throw new Error('Actor not available');
      
      const response = await createTimeoutPromise(
        actor.signUpUser(phoneNumber, passwordHash),
        QUERY_TIMEOUT,
        'Signup timeout. Please try again.'
      );
      
      // Handle the SignUpUserResponse variant
      if (response.__kind__ === 'success') {
        return { 
          success: true, 
          createdNewProfile: response.success.createdNewProfile,
          message: response.success.createdNewProfile 
            ? 'Profile recovered successfully' 
            : 'Account created successfully' 
        };
      } else if (response.__kind__ === 'failure') {
        throw new Error(response.failure.reason);
      }
      
      throw new Error('Unexpected response from server');
    },
  });
}

export function useSendOTP() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async (phoneNumber: string) => {
      if (!actor) throw new Error('Actor not available');
      await createTimeoutPromise(
        actor.requestOTP(phoneNumber),
        QUERY_TIMEOUT,
        'OTP request timeout. Please try again.'
      );
    },
  });
}

export function useVerifyOTP() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async ({ phoneNumber, code }: { phoneNumber: string; code: string }) => {
      if (!actor) throw new Error('Actor not available');
      return await createTimeoutPromise(
        actor.verifyOTP(phoneNumber, code),
        QUERY_TIMEOUT,
        'OTP verification timeout. Please try again.'
      );
    },
  });
}

export function useValidateAdminCredentials() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async ({ username, passwordHash }: { username: string; passwordHash: string }) => {
      if (!actor) throw new Error('Actor not available');
      return await createTimeoutPromise(
        actor.validateAdminCredentials(username, passwordHash),
        QUERY_TIMEOUT,
        'Admin validation timeout. Please try again.'
      );
    },
  });
}

export function useUpdateLocation() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async ({ lat, lng }: { lat: number; lng: number }) => {
      if (!actor) throw new Error('Actor not available');
      await createTimeoutPromise(
        actor.updateLocation(lat, lng),
        QUERY_TIMEOUT,
        'Location update timeout'
      );
    },
    onError: (error) => {
      console.error('[Production] Failed to update location:', error);
    },
    retry: 1,
  });
}

export function useGetSquadLocations(squadId?: string) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<UserLocation[]>({
    queryKey: ['squadLocations', squadId],
    queryFn: async () => {
      if (!actor || !squadId) return [];
      try {
        const locations = await createTimeoutPromise(
          actor.getSquadLocations(squadId),
          QUERY_TIMEOUT,
          'Squad locations fetch timeout'
        );
        return locations;
      } catch (error: any) {
        console.error('[Production] Failed to fetch squad locations:', error.message);
        return [];
      }
    },
    enabled: !!actor && !actorFetching && !!squadId,
    refetchInterval: 4000,
    staleTime: 3000,
    gcTime: 10000,
    retry: 2,
    retryDelay: 1000,
  });
}

export function useGetUserSquads() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<Squad[]>({
    queryKey: ['userSquads'],
    queryFn: async () => {
      if (!actor) return [];
      try {
        const squads = await createTimeoutPromise(
          actor.getMySquads(),
          QUERY_TIMEOUT,
          'Squads fetch timeout'
        );
        return squads;
      } catch (error: any) {
        console.error('[Production] Failed to fetch user squads:', error.message);
        return [];
      }
    },
    enabled: !!actor && !actorFetching,
    refetchInterval: 6000,
    staleTime: 5000,
    gcTime: 30000,
    retry: 2,
    retryDelay: 1000,
  });
}

export function useCreateSquad() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ name, description }: { name: string; description: string | null }) => {
      if (!actor) throw new Error('Actor not available');
      return await createTimeoutPromise(
        actor.createSquad(name, description),
        QUERY_TIMEOUT,
        'Squad creation timeout. Please try again.'
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userSquads'] });
    },
  });
}

export function useGetPendingInvitations() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<SquadInvite[]>({
    queryKey: ['pendingInvitations'],
    queryFn: async () => {
      if (!actor) return [];
      try {
        const invites = await createTimeoutPromise(
          actor.getMyInvitations(),
          QUERY_TIMEOUT,
          'Invitations fetch timeout'
        );
        return invites;
      } catch (error: any) {
        console.error('[Production] Failed to fetch pending invitations:', error.message);
        return [];
      }
    },
    enabled: !!actor && !actorFetching,
    refetchInterval: 6000,
    staleTime: 5000,
    gcTime: 30000,
    retry: 2,
    retryDelay: 1000,
  });
}

export function useAcceptInvitation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (inviteId: string) => {
      if (!actor) throw new Error('Actor not available');
      await createTimeoutPromise(
        actor.acceptInvitation(inviteId),
        QUERY_TIMEOUT,
        'Accept invitation timeout. Please try again.'
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingInvitations'] });
      queryClient.invalidateQueries({ queryKey: ['userSquads'] });
    },
  });
}

export function useDeclineInvitation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (inviteId: string) => {
      if (!actor) throw new Error('Actor not available');
      await createTimeoutPromise(
        actor.declineInvitation(inviteId),
        QUERY_TIMEOUT,
        'Decline invitation timeout. Please try again.'
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingInvitations'] });
    },
  });
}

export function useInviteToSquad() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ squadId, recipient }: { squadId: string; recipient: string }) => {
      if (!actor) throw new Error('Actor not available');
      const recipientPrincipal = Principal.fromText(recipient);
      await createTimeoutPromise(
        actor.inviteToSquad(squadId, recipientPrincipal),
        QUERY_TIMEOUT,
        'Invite member timeout. Please try again.'
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userSquads'] });
    },
  });
}

export function useRemoveMember() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ squadId, member }: { squadId: string; member: string }) => {
      if (!actor) throw new Error('Actor not available');
      const memberPrincipal = Principal.fromText(member);
      await createTimeoutPromise(
        actor.removeMember(squadId, memberPrincipal),
        QUERY_TIMEOUT,
        'Remove member timeout. Please try again.'
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userSquads'] });
    },
  });
}

export function useLeaveSquad() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (squadId: string) => {
      if (!actor) throw new Error('Actor not available');
      await createTimeoutPromise(
        actor.leaveSquad(squadId),
        QUERY_TIMEOUT,
        'Leave squad timeout. Please try again.'
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userSquads'] });
    },
  });
}

export function useDisbandSquad() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (squadId: string) => {
      if (!actor) throw new Error('Actor not available');
      await createTimeoutPromise(
        actor.disbandSquad(squadId),
        QUERY_TIMEOUT,
        'Disband squad timeout. Please try again.'
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userSquads'] });
    },
  });
}

export function useSuggestPitStop() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      squadId, 
      location, 
      details 
    }: { 
      squadId: string; 
      location: LocationData; 
      details: PitStopDetails;
    }) => {
      if (!actor) throw new Error('Actor not available');
      return await createTimeoutPromise(
        actor.suggestPitStop(squadId, location, details),
        QUERY_TIMEOUT,
        'Pit-stop suggestion timeout. Please try again.'
      );
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['activePitStops', variables.squadId] });
      queryClient.invalidateQueries({ queryKey: ['squadRoute', variables.squadId] });
    },
  });
}

export function useGetActivePitStops(squadId?: string) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<SharedPitStopSuggestion[]>({
    queryKey: ['activePitStops', squadId],
    queryFn: async () => {
      if (!actor || !squadId) return [];
      try {
        const suggestions = await createTimeoutPromise(
          actor.getActivePitStopSuggestions(squadId),
          QUERY_TIMEOUT,
          'Active pit-stops fetch timeout'
        );
        return suggestions;
      } catch (error: any) {
        console.error('[Production] Failed to fetch active pit-stops:', error.message);
        return [];
      }
    },
    enabled: !!actor && !actorFetching && !!squadId,
    refetchInterval: 6000,
    staleTime: 5000,
    gcTime: 30000,
    retry: 2,
    retryDelay: 1000,
  });
}

export function useVotePitStop() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      suggestionId, 
      inFavor,
      squadId,
    }: { 
      suggestionId: string; 
      inFavor: boolean;
      squadId: string;
    }) => {
      if (!actor) throw new Error('Actor not available');
      await createTimeoutPromise(
        actor.votePitStop(suggestionId, inFavor),
        QUERY_TIMEOUT,
        'Vote submission timeout. Please try again.'
      );
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['activePitStops', variables.squadId] });
      queryClient.invalidateQueries({ queryKey: ['squadRoute', variables.squadId] });
    },
  });
}

export function useGetSquadRoute(squadId?: string) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<SharedPitStopSuggestion[]>({
    queryKey: ['squadRoute', squadId],
    queryFn: async () => {
      if (!actor || !squadId) return [];
      try {
        const route = await createTimeoutPromise(
          actor.getSquadRoute(squadId),
          QUERY_TIMEOUT,
          'Squad route fetch timeout'
        );
        return route;
      } catch (error: any) {
        console.error('[Production] Failed to fetch squad route:', error.message);
        return [];
      }
    },
    enabled: !!actor && !actorFetching && !!squadId,
    refetchInterval: 6000,
    staleTime: 5000,
    gcTime: 30000,
    retry: 2,
    retryDelay: 1000,
  });
}

export function useMarkPitStopCompleted() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ suggestionId, squadId }: { suggestionId: string; squadId: string }) => {
      if (!actor) throw new Error('Actor not available');
      await createTimeoutPromise(
        actor.markPitStopCompleted(suggestionId),
        QUERY_TIMEOUT,
        'Mark completed timeout. Please try again.'
      );
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['activePitStops', variables.squadId] });
      queryClient.invalidateQueries({ queryKey: ['squadRoute', variables.squadId] });
    },
  });
}

export function useReportIncident() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      location, 
      incidentType,
      squadId,
    }: { 
      location: LocationData; 
      incidentType: IncidentType;
      squadId: string;
    }) => {
      if (!actor) throw new Error('Actor not available');
      await createTimeoutPromise(
        actor.reportIncident(location, incidentType, squadId),
        QUERY_TIMEOUT,
        'Incident report timeout. Please try again.'
      );
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['squadIncidents', variables.squadId] });
      queryClient.invalidateQueries({ queryKey: ['squadEvents', variables.squadId] });
    },
  });
}

export function useGetSquadIncidents(squadId?: string) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<Incident[]>({
    queryKey: ['squadIncidents', squadId],
    queryFn: async () => {
      if (!actor || !squadId) return [];
      try {
        const incidents = await createTimeoutPromise(
          actor.getSquadIncidents(squadId),
          QUERY_TIMEOUT,
          'Incidents fetch timeout'
        );
        return incidents;
      } catch (error: any) {
        console.error('[Production] Failed to fetch squad incidents:', error.message);
        return [];
      }
    },
    enabled: !!actor && !actorFetching && !!squadId,
    refetchInterval: 5000,
    staleTime: 4000,
    gcTime: 20000,
    retry: 2,
    retryDelay: 1000,
  });
}

export function useResolveIncident() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ incidentId, squadId }: { incidentId: string; squadId: string }) => {
      if (!actor) throw new Error('Actor not available');
      await createTimeoutPromise(
        actor.resolveIncident(incidentId),
        QUERY_TIMEOUT,
        'Resolve incident timeout. Please try again.'
      );
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['squadIncidents', variables.squadId] });
      queryClient.invalidateQueries({ queryKey: ['squadEvents', variables.squadId] });
    },
  });
}

export function useTriggerSOS() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      location, 
      squadId,
    }: { 
      location: LocationData; 
      squadId: string;
    }) => {
      if (!actor) throw new Error('Actor not available');
      return await createTimeoutPromise(
        actor.triggerSOS(location, squadId),
        QUERY_TIMEOUT,
        'SOS trigger timeout. Please try again.'
      );
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['activeSOS', variables.squadId] });
      queryClient.invalidateQueries({ queryKey: ['squadEvents', variables.squadId] });
    },
  });
}

export function useGetActiveSOS(squadId?: string) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<SOSAlert[]>({
    queryKey: ['activeSOS', squadId],
    queryFn: async () => {
      if (!actor || !squadId) return [];
      try {
        const sosAlerts = await createTimeoutPromise(
          actor.getActiveSOS(squadId),
          QUERY_TIMEOUT,
          'SOS alerts fetch timeout'
        );
        return sosAlerts;
      } catch (error: any) {
        console.error('[Production] Failed to fetch SOS alerts:', error.message);
        return [];
      }
    },
    enabled: !!actor && !actorFetching && !!squadId,
    refetchInterval: 5000,
    staleTime: 4000,
    gcTime: 20000,
    retry: 2,
    retryDelay: 1000,
  });
}

export function useResolveSOS() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ sosId, squadId }: { sosId: string; squadId: string }) => {
      if (!actor) throw new Error('Actor not available');
      await createTimeoutPromise(
        actor.resolveSOS(sosId),
        QUERY_TIMEOUT,
        'Resolve SOS timeout. Please try again.'
      );
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['activeSOS', variables.squadId] });
      queryClient.invalidateQueries({ queryKey: ['squadEvents', variables.squadId] });
    },
  });
}

export function useGetAllSquadEvents(squadId?: string) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<{ incidents: Incident[]; sosAlerts: SOSAlert[] }>({
    queryKey: ['squadEvents', squadId],
    queryFn: async () => {
      if (!actor || !squadId) return { incidents: [], sosAlerts: [] };
      try {
        const events = await createTimeoutPromise(
          actor.getAllEventsForSquad(squadId),
          QUERY_TIMEOUT,
          'Squad events fetch timeout'
        );
        return events;
      } catch (error: any) {
        console.error('[Production] Failed to fetch squad events:', error.message);
        return { incidents: [], sosAlerts: [] };
      }
    },
    enabled: !!actor && !actorFetching && !!squadId,
    refetchInterval: 5000,
    staleTime: 4000,
    gcTime: 20000,
    retry: 2,
    retryDelay: 1000,
  });
}

export function useIsAdmin() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<boolean>({
    queryKey: ['isAdmin'],
    queryFn: async () => {
      if (!actor) return false;
      try {
        return await createTimeoutPromise(
          actor.isCallerAdmin(),
          QUERY_TIMEOUT,
          'Admin check timeout'
        );
      } catch (error: any) {
        console.error('[Production] Failed to check admin status:', error.message);
        return false;
      }
    },
    enabled: !!actor && !actorFetching,
    staleTime: 60000,
    gcTime: 120000,
    retry: 1,
  });
}

export function useGetAdminDashboardMetrics() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<AdminDashboardMetrics>({
    queryKey: ['adminDashboardMetrics'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return await createTimeoutPromise(
        actor.getAdminDashboardMetrics(),
        QUERY_TIMEOUT,
        'Admin metrics fetch timeout'
      );
    },
    enabled: !!actor && !actorFetching,
    refetchInterval: 10000,
    staleTime: 8000,
    gcTime: 30000,
    retry: 2,
    retryDelay: 1000,
  });
}

export function useGetWeatherOverlay(location?: LocationData) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<WeatherCondition>({
    queryKey: ['weatherOverlay', location?.lat, location?.lng],
    queryFn: async () => {
      if (!actor || !location) throw new Error('Actor or location not available');
      return await createTimeoutPromise(
        actor.getWeatherOverlay(location),
        WEATHER_TIMEOUT,
        'Weather data fetch timeout'
      );
    },
    enabled: !!actor && !actorFetching && !!location,
    refetchInterval: 300000,
    staleTime: 240000,
    gcTime: 600000,
    retry: 2,
    retryDelay: 2000,
  });
}

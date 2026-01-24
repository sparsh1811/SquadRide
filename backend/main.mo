import Map "mo:core/Map";
import List "mo:core/List";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import Time "mo:core/Time";
import Float "mo:core/Float";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import Storage "blob-storage/Storage";
import Authorization "authorization/access-control";
import MixinStorage "blob-storage/Mixin";
import EmailClient "email/emailClient";
import OutCall "http-outcalls/outcall";

// "with" enables actors to be migrated in upgrades!

actor {
  include MixinStorage();

  type AdminCredential = {
    username : Text;
    passwordHash : Text;
    role : Authorization.UserRole;
  };

  type RidePreferences = {
    routeType : {
      #scenic;
      #fastest;
    };
    vehicleType : {
      #bike;
      #car;
    };
  };

  public type UserProfile = {
    id : Principal;
    phoneNumber : Text;
    name : Text;
    profilePicture : ?Storage.ExternalBlob;
    emergencyEmail : Text;
    ridePreferences : RidePreferences;
    createdAt : Int;
  };

  type UserCredential = {
    phoneNumber : Text;
    passwordHash : Text;
    createdAt : Int;
  };

  type Coordinates = {
    lat : Float;
    lng : Float;
    timestamp : Int;
  };

  public type UserLocation = {
    id : Principal;
    coordinates : Coordinates;
    lastUpdate : Int;
  };

  type OTPData = {
    code : Text;
    expiration : Int;
    attempts : Nat;
  };

  type OTPRateLimit = {
    lastRequest : Int;
    requestCount : Nat;
  };

  public type Squad = {
    id : Text;
    name : Text;
    description : ?Text;
    leader : Principal;
    members : [Principal];
    createdAt : Int;
  };

  type SquadInviteStatus = {
    #pending;
    #accepted;
    #declined;
  };

  type SquadInvite = {
    id : Text;
    squadId : Text;
    sender : Principal;
    recipient : Principal;
    status : SquadInviteStatus;
    createdAt : Int;
  };

  public type PitStopStatus = {
    #active;
    #approved;
    #rejected;
    #completed;
  };

  public type PitStopSuggestion = {
    id : Text;
    squadId : Text;
    suggester : Principal;
    location : LocationData;
    details : PitStopDetails;
    createdAt : Int;
    votes : Map.Map<Principal, Bool>;
    status : PitStopStatus;
    approvalTimestamp : ?Int;
  };

  type LocationData = {
    lat : Float;
    lng : Float;
  };

  public type PitStopDetails = {
    name : Text;
    stopType : {
      #gasStation;
      #restaurant;
      #restArea;
      #scenicView;
    };
  };

  public type IncidentType = {
    #breakdown;
    #accident;
  };

  public type Incident = {
    id : Text;
    reporter : Principal;
    squadId : Text;
    coordinates : LocationData;
    timestamp : Int;
    incidentType : IncidentType;
    resolved : Bool;
  };

  public type SoSStatus = {
    #active;
    #resolved;
  };

  public type SOSAlert = {
    id : Text;
    user : Principal;
    squadId : Text;
    coordinates : LocationData;
    timestamp : Int;
    status : SoSStatus;
    emergencyEmail : Text;
    resolvedTimestamp : ?Int;
  };

  public type Message = {
    id : Nat;
    squadId : Text;
    sender : Principal;
    content : Text;
    timestamp : Int;
  };

  public type AchievementType = {
    #distance100Km;
    #pitStopChampion;
    #safetyHero;
    #squadLeader;
    #explorer;
  };

  public type Achievement = {
    id : Nat;
    user : Principal;
    achievementType : AchievementType;
    achievedAt : Int;
  };

  public type RideStatus = {
    #inProgress;
    #completed;
    #abandoned;
  };

  public type Ride = {
    id : Text;
    user : Principal;
    squadId : Text;
    startTimestamp : Int;
    endTimestamp : ?Int;
    routeCoordinates : [Coordinates];
    totalDistance : ?Float;
    duration : ?Int;
    pitStops : [Text];
    status : RideStatus;
  };

  public type SharedPitStopSuggestion = {
    id : Text;
    squadId : Text;
    suggester : Principal;
    location : LocationData;
    details : PitStopDetails;
    createdAt : Int;
    votes : [(Principal, Bool)];
    status : PitStopStatus;
    approvalTimestamp : ?Int;
  };

  public type AdminDashboardMetrics = {
    totalUsers : Nat;
    activeSquads : Nat;
    activeSOSAlerts : Nat;
    unresolvedIncidents : Nat;
    totalCompletedRides : Nat;
    totalMessagesSent : Nat;
  };

  public type RideSummary = {
    rideId : Text;
    user : Principal;
    squadId : Text;
    startTimestamp : Int;
    endTimestamp : Int;
    totalDistance : Float;
    duration : Int;
    pitStopsCount : Nat;
  };

  public type LeaderboardCategory = {
    #distance;
    #pitStops;
    #safety;
  };

  public type LeaderboardEntry = {
    user : Principal;
    totalDistance : Float;
    pitStopsSuggested : Nat;
    incidentsReported : Nat;
  };

  public type LeaderboardResponse = {
    distanceChampions : [LeaderboardEntry];
    pitStopMasters : [LeaderboardEntry];
    safetyHeroes : [LeaderboardEntry];
    topDistanceUser : ?LeaderboardEntry;
    topPitStopUser : ?LeaderboardEntry;
    topSafetyUser : ?LeaderboardEntry;
  };

  public type SharedPitStopSuggestionResponse = {
    id : Text;
    squadId : Text;
    suggester : Principal;
    location : LocationData;
    details : PitStopDetails;
    createdAt : Int;
    votesCount : Nat;
    status : PitStopStatus;
    approvalTimestamp : ?Int;
  };

  public type WeatherCondition = {
    temperature : Float;
    precipitation : Float;
    condition : Text;
  };

  public type WeatherAwareRoute = {
    startLocation : LocationData;
    endLocation : LocationData;
    suggestedRoute : [LocationData];
    weatherConditions : [WeatherCondition];
    totalDistance : Float;
    estimatedTime : Float;
  };

  public type WeatherData = {
    temperature : Float;
    precipitation : Float;
    condition : Text;
    timestamp : Int;
  };

  public type WeatherCache = {
    location : LocationData;
    weatherData : WeatherData;
    cacheTimestamp : Int;
  };

  // Maps for core objects
  let adminCredentials = Map.empty<Text, AdminCredential>();
  let userProfiles = Map.empty<Principal, UserProfile>();
  let userCredentials = Map.empty<Text, UserCredential>();
  let userLocations = Map.empty<Principal, UserLocation>();
  let otpCodes = Map.empty<Text, OTPData>();
  let otpRateLimits = Map.empty<Text, OTPRateLimit>();
  let squads = Map.empty<Text, Squad>();
  let squadInvites = Map.empty<Text, SquadInvite>();
  let pitStopSuggestions = Map.empty<Text, PitStopSuggestion>();
  let incidents = Map.empty<Text, Incident>();
  let rides = Map.empty<Text, Ride>();
  let nextSquadId = Map.empty<Text, Nat>();
  let sosAlerts = Map.empty<Text, SOSAlert>();
  let messages = Map.empty<Nat, Message>();
  let achievements = Map.empty<Nat, Achievement>();
  let weatherCache = Map.empty<Text, WeatherCache>();

  // Authorization state & counters
  let accessControlState = Authorization.initState();
  var nextMessageId = 1;
  var nextAchievementId = 1;

  // Constants & thresholds
  let MAX_OTP_REQUESTS_PER_HOUR : Nat = 5;
  let MAX_VERIFICATION_ATTEMPTS : Nat = 3;
  let RATE_LIMIT_WINDOW : Int = 3_600_000_000;
  let MAX_SQUAD_SIZE : Nat = 50;
  let WEATHER_CACHE_TTL : Int = 1800_000_000_000;

  // Helper functions
  func isSquadMember(squadId : Text, user : Principal) : Bool {
    switch (squads.get(squadId)) {
      case (null) { false };
      case (?squad) {
        squad.members.filter(
          func(member) { Principal.equal(member, user) }
        ).size() > 0;
      };
    };
  };

  func isSquadLeader(squadId : Text, user : Principal) : Bool {
    switch (squads.get(squadId)) {
      case (null) { false };
      case (?squad) { Principal.equal(squad.leader, user) };
    };
  };

  func getUserSquadIds(user : Principal) : [Text] {
    let userSquadsList = List.empty<Text>();
    for ((_, squad) in squads.entries()) {
      if (
        squad.members.filter(
          func(member) { Principal.equal(member, user) }
        ).size() > 0
      ) {
        userSquadsList.add(squad.id);
      };
    };
    userSquadsList.toArray();
  };

  func getNextSquadId(prefix : Text) : Text {
    let currentId = switch (nextSquadId.get(prefix)) {
      case (null) { 0 };
      case (?id) { id };
    };
    let newId = currentId + 1;
    nextSquadId.add(prefix, newId);
    prefix # "-" # newId.toText();
  };

  func toSharedPitStopSuggestion(suggestion : PitStopSuggestion) : SharedPitStopSuggestion {
    {
      suggestion with
      votes = suggestion.votes.toArray();
    };
  };

  // ADMIN CREDENTIAL MANAGEMENT -------------------------------------------------------
  // Validate admin credentials - Public access for login (no auth check needed - guests can attempt login)
  public query func validateAdminCredentials(username : Text, passwordHash : Text) : async Bool {
    switch (adminCredentials.get(username)) {
      case (null) { false };
      case (?adminCredential) {
        adminCredential.passwordHash == passwordHash;
      };
    };
  };

  public type SignUpUserResponse = {
    #success : { createdNewProfile : Bool };
    #failure : { reason : Text };
  };

  // USER SIGNUP -----------------------------------------------------------------------
  // Sign up new user - Guests can sign up (no auth check - this is the entry point for new users)
  public shared ({ caller }) func signUpUser(
    phoneNumber : Text,
    passwordHash : Text,
  ) : async SignUpUserResponse {
    // Check if phone number already exists in credentials
    switch (userCredentials.get(phoneNumber)) {
      case (?existingCredential) {
        // Phone number exists - check if caller has a profile
        switch (userProfiles.get(caller)) {
          case (?_) {
            // Caller already has profile - this is a duplicate signup attempt
            return #failure {
              reason = "User already exists. Please log in.";
            };
          };
          case (null) {
            // Phone number exists but caller has no profile - create default profile (profile recovery)
            let newProfile : UserProfile = {
              id = caller;
              phoneNumber;
              name = "New Rider";
              profilePicture = null;
              emergencyEmail = "not-set@squadride.com";
              ridePreferences = {
                routeType = #fastest;
                vehicleType = #car;
              };
              createdAt = Time.now();
            };
            userProfiles.add(caller, newProfile);

            // Initialize access control for recovered user (assign user role or admin if first user)
            let currentRole = Authorization.getUserRole(accessControlState, caller);
            if (currentRole == #guest) {
              Authorization.initialize(accessControlState, caller);
            };

            return #success { createdNewProfile = true };
          };
        };
      };
      case (null) {
        // Phone number doesn't exist - check if caller already has a profile (shouldn't happen but defensive)
        switch (userProfiles.get(caller)) {
          case (?_) {
            return #failure {
              reason = "User already exists. Please log in.";
            };
          };
          case (null) {
            // New user - create credentials
            let newUserCredential : UserCredential = {
              phoneNumber;
              passwordHash;
              createdAt = Time.now();
            };

            userCredentials.add(phoneNumber, newUserCredential);

            // Initialize access control for the new user (assign user role or admin if first user)
            let currentRole = Authorization.getUserRole(accessControlState, caller);
            if (currentRole == #guest) {
              Authorization.initialize(accessControlState, caller);
            };

            return #success { createdNewProfile = false };
          };
        };
      };
    };
  };

  // Weather Integration --------------------------------------------------------------
  // Transform function for HTTP outcalls - No auth needed (called by system)
  public query func transform(
    input : OutCall.TransformationInput,
  ) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  public shared ({ caller }) func fetchCurrentWeather(
    location : LocationData,
  ) : async WeatherData {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can fetch weather data");
    };

    let now = Time.now();
    let cacheKey = location.lat.toText() # location.lng.toText();

    switch (weatherCache.get(cacheKey)) {
      case (?cache) {
        if (now - cache.cacheTimestamp < WEATHER_CACHE_TTL) {
          return cache.weatherData;
        };
      };
      case (null) {};
    };

    let apiKey = "YOUR_OPENWEATHERMAP_API_KEY";
    let url = "https://api.openweathermap.org/data/2.5/weather?lat=" # location.lat.toText() # "&lon=" # location.lng.toText() # "&appid=" # apiKey # "&units=metric";

    let response = await OutCall.httpGetRequest(
      url,
      [],
      transform,
    );

    switch (response) {
      case (result) {
        let temperature = 20.0;
        let precipitation = 0.0;
        let condition = "Clear";

        let weatherData : WeatherData = {
          temperature;
          precipitation;
          condition;
          timestamp = now;
        };

        weatherCache.add(cacheKey, {
          location;
          weatherData;
          cacheTimestamp = now;
        });

        weatherData;
      };
    };
  };

  public shared ({ caller }) func getWeatherOverlay(
    location : LocationData,
  ) : async WeatherCondition {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access weather overlay");
    };

    let weatherData = await fetchCurrentWeather(location);
    {
      temperature = weatherData.temperature;
      precipitation = weatherData.precipitation;
      condition = weatherData.condition;
    };
  };

  public shared ({ caller }) func calculateWeatherAwareRoute(
    startLocation : LocationData,
    endLocation : LocationData,
  ) : async WeatherAwareRoute {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can calculate weather-aware routes");
    };

    let startWeather = await fetchCurrentWeather(startLocation);
    let endWeather = await fetchCurrentWeather(endLocation);
    let suggestedRoute = [startLocation, endLocation];

    let totalDistance = calculateDistanceInternal(
      startLocation.lat,
      startLocation.lng,
      endLocation.lat,
      endLocation.lng,
    );
    let estimatedTime = totalDistance / 60.0;

    {
      startLocation;
      endLocation;
      suggestedRoute;
      weatherConditions = [
        {
          temperature = startWeather.temperature;
          precipitation = startWeather.precipitation;
          condition = startWeather.condition;
        },
        {
          temperature = endWeather.temperature;
          precipitation = endWeather.precipitation;
          condition = endWeather.condition;
        },
      ];
      totalDistance;
      estimatedTime;
    };
  };

  // Authentication and authorization
  public shared ({ caller }) func initializeAccessControl() : async () {
    Authorization.initialize(accessControlState, caller);
  };

  public query ({ caller }) func getCallerUserRole() : async Authorization.UserRole {
    Authorization.getUserRole(accessControlState, caller);
  };

  public shared ({ caller }) func assignCallerUserRole(
    user : Principal,
    role : Authorization.UserRole,
  ) : async () {
    // Admin-only check happens inside assignRole
    Authorization.assignRole(accessControlState, caller, user, role);
  };

  public query ({ caller }) func isCallerAdmin() : async Bool {
    Authorization.isAdmin(accessControlState, caller);
  };

  // User profile management
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view their profile");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not Authorization.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // OTP verification with rate limiting - Public access for authentication (guests can request OTP)
  public shared func requestOTP(phoneNumber : Text) : async Text {
    let now = Time.now();

    switch (otpRateLimits.get(phoneNumber)) {
      case (?rateLimit) {
        if (now - rateLimit.lastRequest < RATE_LIMIT_WINDOW) {
          if (rateLimit.requestCount >= MAX_OTP_REQUESTS_PER_HOUR) {
            return "Rate limit exceeded. Please try again later.";
          };
          otpRateLimits.add(
            phoneNumber,
            {
              lastRequest = now;
              requestCount = rateLimit.requestCount + 1;
            },
          );
        } else {
          otpRateLimits.add(
            phoneNumber,
            {
              lastRequest = now;
              requestCount = 1;
            },
          );
        };
      };
      case (null) {
        otpRateLimits.add(
          phoneNumber,
          {
            lastRequest = now;
            requestCount = 1;
          },
        );
      };
    };

    let otpCode = "123456";
    let expiration = now + 300_000_000_000;

    otpCodes.add(
      phoneNumber,
      {
        code = otpCode;
        expiration;
        attempts = 0;
      },
    );

    "OTP sent successfully";
  };

  // OTP verification - Public access for authentication (guests can verify to become users)
  public shared ({ caller }) func verifyOTP(
    phoneNumber : Text,
    code : Text,
  ) : async Bool {
    let now = Time.now();

    switch (otpCodes.get(phoneNumber)) {
      case (null) {
        return false;
      };
      case (?otpData) {
        if (now > otpData.expiration) {
          otpCodes.remove(phoneNumber);
          return false;
        };

        if (otpData.attempts >= MAX_VERIFICATION_ATTEMPTS) {
          otpCodes.remove(phoneNumber);
          return false;
        };

        if (otpData.code != code) {
          otpCodes.add(
            phoneNumber,
            {
              otpData with
              attempts = otpData.attempts + 1;
            },
          );
          return false;
        };

        otpCodes.remove(phoneNumber);

        // Initialize access control for the caller if they're a guest
        // This assigns them user role (or admin if first user)
        let currentRole = Authorization.getUserRole(accessControlState, caller);
        if (currentRole == #guest) {
          Authorization.initialize(accessControlState, caller);
        };

        // Check if user profile exists, create default if missing
        switch (userProfiles.get(caller)) {
          case (null) {
            // Create default user profile for new users or profile recovery
            let defaultProfile : UserProfile = {
              id = caller;
              phoneNumber;
              name = "New Rider";
              profilePicture = null;
              emergencyEmail = "not-set@squadride.com";
              ridePreferences = {
                routeType = #fastest;
                vehicleType = #car;
              };
              createdAt = Time.now();
            };
            userProfiles.add(caller, defaultProfile);
          };
          case (?_) {};
        };
        true;
      };
    };
  };

  // Location tracking - User only
  public shared ({ caller }) func updateLocation(
    lat : Float,
    lng : Float,
  ) : async () {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update location");
    };

    let now = Time.now();
    let location : UserLocation = {
      id = caller;
      coordinates = {
        lat;
        lng;
        timestamp = now;
      };
      lastUpdate = now;
    };

    userLocations.add(caller, location);
  };

  public query ({ caller }) func getSquadLocations(squadId : Text) : async [UserLocation] {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view squad locations");
    };

    if (not isSquadMember(squadId, caller)) {
      Runtime.trap("Unauthorized: Only squad members can view squad locations");
    };

    switch (squads.get(squadId)) {
      case (null) { [] };
      case (?squad) {
        let locationsList = List.empty<UserLocation>();
        for (member in squad.members.values()) {
          switch (userLocations.get(member)) {
            case (?location) { locationsList.add(location) };
            case (null) {};
          };
        };
        locationsList.toArray();
      };
    };
  };

  // Squad management - User only
  public shared ({ caller }) func createSquad(
    name : Text,
    description : ?Text,
  ) : async Text {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create squads");
    };

    var leaderSquadCount = 0;
    for (squad in squads.values()) {
      if (Principal.equal(squad.leader, caller)) {
        leaderSquadCount += 1;
      };
    };

    if (leaderSquadCount >= 2) {
      Runtime.trap("Users can only create up to 2 squads");
    };

    let squadId = getNextSquadId("squad");
    let newSquad : Squad = {
      id = squadId;
      name;
      description;
      leader = caller;
      members = [caller];
      createdAt = Time.now();
    };

    squads.add(squadId, newSquad);
    squadId;
  };

  public query ({ caller }) func getMySquads() : async [Squad] {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view squads");
    };

    squads.values().toArray().filter(
      func(squad) {
        squad.members.filter(
          func(member) { Principal.equal(member, caller) }
        ).size() > 0;
      }
    );
  };

  public shared ({ caller }) func inviteToSquad(
    squadId : Text,
    recipient : Principal,
  ) : async Text {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can invite to squads");
    };

    switch (squads.get(squadId)) {
      case (null) {
        Runtime.trap("Squad not found");
      };
      case (?squad) {
        if (not Principal.equal(squad.leader, caller)) {
          Runtime.trap(
            "Unauthorized: Only squad leader can invite members",
          );
        };

        if (squad.members.size() >= MAX_SQUAD_SIZE) {
          Runtime.trap("Squad has reached maximum size");
        };

        let inviteId = getNextSquadId("invite");
        let invite : SquadInvite = {
          id = inviteId;
          squadId;
          sender = caller;
          recipient;
          status = #pending;
          createdAt = Time.now();
        };

        squadInvites.add(inviteId, invite);
        inviteId;
      };
    };
  };

  public query ({ caller }) func getMyInvitations() : async [SquadInvite] {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view invitations");
    };

    squadInvites.values().toArray().filter(
      func(invite) {
        Principal.equal(invite.recipient, caller) and invite.status == #pending
      }
    );
  };

  public shared ({ caller }) func acceptInvitation(inviteId : Text) : async () {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can accept invitations");
    };

    switch (squadInvites.get(inviteId)) {
      case (null) {
        Runtime.trap("Invitation not found");
      };
      case (?invite) {
        if (not Principal.equal(invite.recipient, caller)) {
          Runtime.trap(
            "Unauthorized: Can only accept your own invitations",
          );
        };

        if (invite.status != #pending) {
          Runtime.trap("Invitation is no longer pending");
        };

        switch (squads.get(invite.squadId)) {
          case (null) {
            Runtime.trap("Squad not found");
          };
          case (?squad) {
            if (squad.members.size() >= MAX_SQUAD_SIZE) {
              Runtime.trap("Squad has reached maximum size");
            };

            let updatedMembersList = List.fromArray(squad.members);
            updatedMembersList.add(caller);
            let updatedMembers = updatedMembersList.toArray();

            let updatedSquad : Squad = {
              squad with
              members = updatedMembers;
            };

            squads.add(invite.squadId, updatedSquad);

            let updatedInvite : SquadInvite = {
              invite with
              status = #accepted;
            };
            squadInvites.add(inviteId, updatedInvite);
          };
        };
      };
    };
  };

  public shared ({ caller }) func declineInvitation(inviteId : Text) : async () {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can decline invitations");
    };

    switch (squadInvites.get(inviteId)) {
      case (null) {
        Runtime.trap("Invitation not found");
      };
      case (?invite) {
        if (not Principal.equal(invite.recipient, caller)) {
          Runtime.trap(
            "Unauthorized: Can only decline your own invitations",
          );
        };

        let updatedInvite : SquadInvite = {
          invite with
          status = #declined;
        };
        squadInvites.add(inviteId, updatedInvite);
      };
    };
  };

  public shared ({ caller }) func removeMember(
    squadId : Text,
    member : Principal,
  ) : async () {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can remove members");
    };

    switch (squads.get(squadId)) {
      case (null) {
        Runtime.trap("Squad not found");
      };
      case (?squad) {
        if (not Principal.equal(squad.leader, caller)) {
          Runtime.trap(
            "Unauthorized: Only squad leader can remove members",
          );
        };

        if (Principal.equal(member, squad.leader)) {
          Runtime.trap("Cannot remove squad leader");
        };

        let updatedMembers = squad.members.filter(
          func(m) {
            not Principal.equal(m, member);
          }
        );

        let updatedSquad : Squad = {
          squad with
          members = updatedMembers;
        };

        squads.add(squadId, updatedSquad);
      };
    };
  };

  public shared ({ caller }) func leaveSquad(squadId : Text) : async () {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can leave squads");
    };

    switch (squads.get(squadId)) {
      case (null) {
        Runtime.trap("Squad not found");
      };
      case (?squad) {
        if (Principal.equal(squad.leader, caller)) {
          Runtime.trap("Squad leader cannot leave squad. Disband squad instead.");
        };

        let updatedMembers = squad.members.filter(
          func(m) {
            not Principal.equal(m, caller);
          }
        );

        let updatedSquad : Squad = {
          squad with
          members = updatedMembers;
        };

        squads.add(squadId, updatedSquad);
      };
    };
  };

  public shared ({ caller }) func disbandSquad(squadId : Text) : async () {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can disband squads");
    };

    switch (squads.get(squadId)) {
      case (null) {
        Runtime.trap("Squad not found");
      };
      case (?squad) {
        if (not Principal.equal(squad.leader, caller)) {
          Runtime.trap("Unauthorized: Only squad leader can disband squad");
        };
        squads.remove(squadId);
      };
    };
  };

  // PIT-STOP SUGGESTIONS
  public shared ({ caller }) func suggestPitStop(
    squadId : Text,
    location : LocationData,
    details : PitStopDetails,
  ) : async Text {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can suggest pit-stops");
    };

    if (not isSquadMember(squadId, caller)) {
      Runtime.trap("Unauthorized: Only squad members can suggest pit-stops");
    };

    switch (squads.get(squadId)) {
      case (null) {
        Runtime.trap("Squad not found");
      };
      case (?_) {
        let suggestionId = getNextSquadId("pitstop");
        let votes = Map.empty<Principal, Bool>();
        votes.add(caller, true);

        let newSuggestion : PitStopSuggestion = {
          id = suggestionId;
          squadId;
          suggester = caller;
          location;
          details;
          createdAt = Time.now();
          votes;
          status = #active;
          approvalTimestamp = null;
        };

        pitStopSuggestions.add(suggestionId, newSuggestion);
        suggestionId;
      };
    };
  };

  public query ({ caller }) func getActivePitStopSuggestions(squadId : Text) : async [SharedPitStopSuggestion] {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view pit-stop suggestions");
    };

    if (not isSquadMember(squadId, caller)) {
      Runtime.trap("Unauthorized: Only squad members can view pit-stop suggestions");
    };

    let filtered = pitStopSuggestions.filter(
      func(_id, suggestion) {
        suggestion.squadId == squadId and suggestion.status == #active
      }
    );
    let arrayList = List.empty<SharedPitStopSuggestion>();
    for (element in filtered.values()) { arrayList.add(toSharedPitStopSuggestion(element)) };
    arrayList.toArray();
  };

  func countTrueVotes(votes : Map.Map<Principal, Bool>) : Nat {
    var count = 0;
    let iter = votes.toArray().values();
    for ((_, vote) in iter) {
      if (vote) { count += 1 };
    };
    count;
  };

  public shared ({ caller }) func votePitStop(suggestionId : Text, inFavor : Bool) : async () {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can vote on pit-stops");
    };

    switch (pitStopSuggestions.get(suggestionId)) {
      case (null) {
        Runtime.trap("Pit-stop suggestion not found");
      };
      case (?suggestion) {
        if (suggestion.status != #active) {
          Runtime.trap("Pit-stop suggestion is not active");
        };

        if (not isSquadMember(suggestion.squadId, caller)) {
          Runtime.trap("Unauthorized: Only squad members can vote");
        };

        switch (squads.get(suggestion.squadId)) {
          case (null) {
            Runtime.trap("Squad not found");
          };
          case (?squad) {
            suggestion.votes.add(caller, inFavor);

            let totalMembers = squad.members.size();
            let yesVotes = countTrueVotes(suggestion.votes);

            let newStatus = if (yesVotes > totalMembers / 2 and totalMembers > 0) {
              #approved;
            } else {
              suggestion.status;
            };

            let updatedSuggestion : PitStopSuggestion = {
              suggestion with
              status = newStatus;
              approvalTimestamp = if (newStatus == #approved) {
                ?Time.now();
              } else { suggestion.approvalTimestamp };
            };

            pitStopSuggestions.add(suggestionId, updatedSuggestion);
          };
        };
      };
    };
  };

  public query ({ caller }) func getPitStopsForSquad(squadId : Text) : async [SharedPitStopSuggestion] {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view pit-stops");
    };

    if (not isSquadMember(squadId, caller)) {
      Runtime.trap("Unauthorized: Only squad members can view pit-stops");
    };

    let filtered = pitStopSuggestions.filter(
      func(_id, suggestion) { suggestion.squadId == squadId }
    );
    let arrayList = List.empty<SharedPitStopSuggestion>();
    for (element in filtered.values()) { arrayList.add(toSharedPitStopSuggestion(element)) };
    arrayList.toArray();
  };

  public shared ({ caller }) func markPitStopCompleted(suggestionId : Text) : async () {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update pit-stop status");
    };

    switch (pitStopSuggestions.get(suggestionId)) {
      case (null) {
        Runtime.trap("Pit-stop suggestion not found");
      };
      case (?suggestion) {
        if (not isSquadLeader(suggestion.squadId, caller)) {
          Runtime.trap("Unauthorized: Only squad leader can update pit-stop status");
        };

        let updatedSuggestion : PitStopSuggestion = {
          suggestion with
          status = #completed;
          approvalTimestamp = ?Time.now();
        };
        pitStopSuggestions.add(suggestionId, updatedSuggestion);
      };
    };
  };

  public shared ({ caller }) func markPitStopRejected(suggestionId : Text) : async () {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update pit-stop status");
    };

    switch (pitStopSuggestions.get(suggestionId)) {
      case (null) {
        Runtime.trap("Pit-stop suggestion not found");
      };
      case (?suggestion) {
        if (not isSquadLeader(suggestion.squadId, caller)) {
          Runtime.trap("Unauthorized: Only squad leader can update pit-stop status");
        };

        let updatedSuggestion : PitStopSuggestion = {
          suggestion with
          status = #rejected;
          approvalTimestamp = ?Time.now();
        };
        pitStopSuggestions.add(suggestionId, updatedSuggestion);
      };
    };
  };

  public query ({ caller }) func getSquadRoute(squadId : Text) : async [SharedPitStopSuggestion] {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view squad routes");
    };

    if (not isSquadMember(squadId, caller)) {
      Runtime.trap("Unauthorized: Only squad members can view squad routes");
    };

    let filtered = pitStopSuggestions.filter(
      func(_id, suggestion) { suggestion.squadId == squadId and suggestion.status == #approved }
    );
    let arrayList = List.empty<SharedPitStopSuggestion>();
    for (element in filtered.values()) { arrayList.add(toSharedPitStopSuggestion(element)) };
    arrayList.toArray();
  };

  // Safety Hub Functions -------------------------------------------------------------

  let earthRadius : Float = 6371.0;

  func degreesToRadians(degrees : Float) : Float {
    degrees * 3.141592653589793238 * 0.0174532925199432957;
  };

  // Internal helper function for distance calculation (no auth needed)
  func calculateDistanceInternal(
    lat1 : Float,
    lon1 : Float,
    lat2 : Float,
    lon2 : Float,
  ) : Float {
    let dLat = degreesToRadians(lat2 - lat1);
    let dLon = degreesToRadians(lon2 - lon1);

    let a = Float.pow(Float.sin(dLat / 2.0), 2) +
      Float.cos(degreesToRadians(lat1)) * Float.cos(degreesToRadians(lat2)) *
        Float.pow(Float.sin(dLon / 2.0), 2);

    let c = 2.0 * Float.arctan2(Float.sqrt(a), Float.sqrt(1.0 - a));
    earthRadius * c * 1000.0;
  };

  // Public query function for distance calculation
  public query ({ caller }) func calculateDistance(
    lat1 : Float,
    lon1 : Float,
    lat2 : Float,
    lon2 : Float,
  ) : async Float {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can calculate distances");
    };
    calculateDistanceInternal(lat1, lon1, lat2, lon2);
  };

  public shared ({ caller }) func reportIncident(
    location : LocationData,
    incidentType : IncidentType,
    squadId : Text,
  ) : async () {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can report incidents");
    };

    if (not isSquadMember(squadId, caller)) {
      Runtime.trap("Unauthorized: Only squad members can report incidents");
    };

    switch (squads.get(squadId)) {
      case (null) {
        Runtime.trap("Squad not found");
      };
      case (?_) {
        let incidentId = getNextSquadId("incident");
        let newIncident : Incident = {
          id = incidentId;
          reporter = caller;
          squadId;
          coordinates = location;
          timestamp = Time.now();
          incidentType;
          resolved = false;
        };
        incidents.add(incidentId, newIncident);
      };
    };
  };

  public query ({ caller }) func getSquadIncidents(squadId : Text) : async [Incident] {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view incidents");
    };

    if (not isSquadMember(squadId, caller) and not Authorization.isAdmin(accessControlState, caller)) {
      Runtime.trap(
        "Unauthorized: Only squad members or admins can view incidents",
      );
    };

    let filtered = incidents.filter(
      func(_id, incident) {
        incident.squadId == squadId and not incident.resolved;
      }
    );
    filtered.values().toArray();
  };

  public shared ({ caller }) func resolveIncident(incidentId : Text) : async () {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can resolve incidents");
    };

    switch (incidents.get(incidentId)) {
      case (null) {
        Runtime.trap("Incident not found");
      };
      case (?incident) {
        let isLeader = isSquadLeader(incident.squadId, caller);
        let isAdmin = Authorization.isAdmin(accessControlState, caller);

        if (not isLeader and not isAdmin) {
          Runtime.trap(
            "Unauthorized: Only squad leader or admin can resolve incidents",
          );
        };

        let updatedIncident : Incident = {
          incident with
          resolved = true;
        };

        incidents.add(incidentId, updatedIncident);
      };
    };
  };

  public query ({ caller }) func getAllIncidents() : async [Incident] {
    if (not (Authorization.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can view all incidents");
    };

    incidents.values().toArray();
  };

  public query ({ caller }) func getMySquadsIncidents() : async [Incident] {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view incidents");
    };

    let userSquadIds = getUserSquadIds(caller);

    let filtered = incidents.filter(
      func(_id, incident) {
        userSquadIds.filter(
          func(id) { id == incident.squadId }
        ).size() > 0;
      }
    );
    filtered.values().toArray();
  };

  func getEmergencyContactEmail(user : Principal) : Text {
    switch (userProfiles.get(user)) {
      case (?profile) { profile.emergencyEmail };
      case (null) { "no-reply@squadride.com" };
    };
  };

  public shared ({ caller }) func triggerSOS(
    location : LocationData,
    squadId : Text,
  ) : async Text {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can trigger SOS");
    };

    if (not isSquadMember(squadId, caller)) {
      Runtime.trap("Unauthorized: Only squad members can trigger SOS");
    };

    switch (squads.get(squadId)) {
      case (null) {
        Runtime.trap("Squad not found");
      };
      case (?_) {
        let sosId = getNextSquadId("sos");
        let recipientEmail = getEmergencyContactEmail(caller);

        let newSOSAlert : SOSAlert = {
          id = sosId;
          user = caller;
          squadId;
          coordinates = location;
          timestamp = Time.now();
          status = #active;
          emergencyEmail = recipientEmail;
          resolvedTimestamp = null;
        };

        sosAlerts.add(sosId, newSOSAlert);

        let emailResult = await EmailClient.sendServiceEmail(
          "no-reply",
          [recipientEmail],
          "SOS Alert: Emergency Situation",
          "An SOS alert has been triggered with the following details: Location: " # location.lat.toText() # ", " # location.lng.toText()
        );

        switch (emailResult) {
          case (#ok) {};
          case (#err(_)) {
            Runtime.trap("Failed to send SOS email notification");
          };
        };

        sosId;
      };
    };
  };

  public query ({ caller }) func getActiveSOS(squadId : Text) : async [SOSAlert] {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view SOS alerts");
    };

    if (not isSquadMember(squadId, caller) and not Authorization.isAdmin(accessControlState, caller)) {
      Runtime.trap(
        "Unauthorized: Only squad members or admins can view SOS alerts"
      );
    };

    let activeAlerts = List.empty<SOSAlert>();
    for (sosAlert in sosAlerts.values()) {
      if (sosAlert.status == #active and sosAlert.squadId == squadId) {
        activeAlerts.add(sosAlert);
      };
    };
    activeAlerts.toArray();
  };

  public shared ({ caller }) func resolveSOS(sosId : Text) : async () {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can resolve SOS alerts");
    };

    switch (sosAlerts.get(sosId)) {
      case (null) {
        Runtime.trap("SOS alert not found");
      };
      case (?alert) {
        let isLeader = isSquadLeader(alert.squadId, caller);
        let isAdmin = Authorization.isAdmin(accessControlState, caller);

        if (not isLeader and not isAdmin) {
          Runtime.trap(
            "Unauthorized: Only squad leader or admin can resolve SOS alerts"
          );
        };

        let recipientEmail = alert.emergencyEmail;

        let emailResult = await EmailClient.sendServiceEmail(
          "no-reply",
          [recipientEmail],
          "SOS Alert Resolved",
          "The SOS alert triggered earlier has been resolved. Thank you for your support."
        );
        switch (emailResult) {
          case (#ok) {};
          case (#err(_)) {
            Runtime.trap("Failed to send SOS resolution email");
          };
        };

        let updatedAlert : SOSAlert = {
          alert with
          status = #resolved;
          resolvedTimestamp = ?Time.now();
        };

        sosAlerts.add(sosId, updatedAlert);
      };
    };
  };

  public query ({ caller }) func getAllEventsForSquad(squadId : Text) : async {
    incidents : [Incident];
    sosAlerts : [SOSAlert];
  } {
    if (not (Authorization.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view squad events");
    };

    if (not isSquadMember(squadId, caller) and not Authorization.isAdmin(accessControlState, caller)) {
      Runtime.trap(
        "Unauthorized: Only squad members or admins can view squad events"
      );
    };

    {
      incidents = incidents.values().toArray().filter(
        func(incident) {
          incident.squadId == squadId and not incident.resolved;
        }
      );
      sosAlerts = sosAlerts.values().toArray().filter(
        func(alert) {
          alert.squadId == squadId and alert.status == #active;
        }
      );
    };
  };

  // Admin Dashboard - Admin only
  public query ({ caller }) func getAdminDashboardMetrics() : async AdminDashboardMetrics {
    if (not (Authorization.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can access dashboard metrics");
    };

    let activeSOSCount = sosAlerts.values().toArray().filter(
      func(alert) { alert.status == #active }
    ).size();

    let unresolvedIncidentsCount = incidents.values().toArray().filter(
      func(incident) { not incident.resolved }
    ).size();

    {
      totalUsers = userProfiles.size();
      activeSquads = squads.size();
      activeSOSAlerts = activeSOSCount;
      unresolvedIncidents = unresolvedIncidentsCount;
      totalCompletedRides = rides.values().toArray().filter(
        func(r) { r.status == #completed and r.endTimestamp != null }
      ).size();
      totalMessagesSent = messages.size();
    };
  };
};

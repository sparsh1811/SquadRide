import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useSaveUserProfile } from '../hooks/useQueries';
import { UserProfile, Variant_scenic_fastest, Variant_car_bike, ExternalBlob } from '../backend';
import { toast } from 'sonner';
import { Camera, User, Phone, MapPin, Car, X, Mail, Loader2, AlertCircle, RefreshCw } from 'lucide-react';

interface ProfileEditProps {
  profile: UserProfile;
  onCancel: () => void;
  onSave: () => void;
}

export default function ProfileEdit({ profile, onCancel, onSave }: ProfileEditProps) {
  const [name, setName] = useState(profile.name);
  const [phoneNumber, setPhoneNumber] = useState(profile.phoneNumber);
  const [emergencyEmail, setEmergencyEmail] = useState(profile.emergencyEmail || '');
  const [profilePicture, setProfilePicture] = useState<ExternalBlob | null>(profile.profilePicture || null);
  const [profilePicturePreview, setProfilePicturePreview] = useState<string>('');
  const [routeType, setRouteType] = useState<Variant_scenic_fastest>(profile.ridePreferences.routeType as Variant_scenic_fastest);
  const [vehicleType, setVehicleType] = useState<Variant_car_bike>(profile.ridePreferences.vehicleType as Variant_car_bike);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [connectionError, setConnectionError] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);

  const saveProfileMutation = useSaveUserProfile();

  useEffect(() => {
    if (profile.profilePicture) {
      const url = profile.profilePicture.getDirectURL();
      setProfilePicturePreview(url);
    }
  }, [profile.profilePicture]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size should be less than 5MB');
      return;
    }

    try {
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      const blob = ExternalBlob.fromBytes(uint8Array).withUploadProgress((percentage) => {
        setUploadProgress(percentage);
      });
      
      setProfilePicture(blob);
      setProfilePicturePreview(URL.createObjectURL(file));
      toast.success('Profile picture updated');
    } catch (error) {
      toast.error('Failed to upload image');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error('Please enter your name');
      return;
    }

    if (!phoneNumber.trim() || phoneNumber.length < 10) {
      toast.error('Please enter a valid phone number');
      return;
    }

    if (!emergencyEmail.trim()) {
      toast.error('Please enter an emergency contact email');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emergencyEmail.trim())) {
      toast.error('Please enter a valid email address');
      return;
    }

    setConnectionError(false);
    setIsReconnecting(false);

    const loadingToast = toast.loading('Saving your profile…');

    try {
      await saveProfileMutation.mutateAsync({
        id: profile.id,
        phoneNumber,
        name,
        profilePicture,
        emergencyEmail: emergencyEmail.trim(),
        routeType,
        vehicleType,
      });
      
      toast.dismiss(loadingToast);
      toast.success('Profile saved successfully!');
      
      onSave();
    } catch (error: any) {
      console.error('Profile save error:', error);
      
      toast.dismiss(loadingToast);
      
      const errorMessage = error.message || 'Failed to save profile';
      const isActorError = errorMessage.includes('Actor not available') || 
                          errorMessage.includes('not available') ||
                          errorMessage.includes('connection');
      
      if (isActorError) {
        setConnectionError(true);
        toast.error('Connection to backend lost. Please retry saving your profile.', {
          duration: 6000,
        });
      } else if (errorMessage.includes('timeout')) {
        setConnectionError(true);
        toast.error('Profile save timed out. Please check your connection and retry.', {
          duration: 6000,
        });
      } else {
        toast.error(`Failed to save profile: ${errorMessage}`, {
          duration: 5000,
        });
      }
    }
  };

  const handleRetry = async () => {
    setIsReconnecting(true);
    setConnectionError(false);
    
    toast.info('Reconnecting to backend…', { duration: 2000 });
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setIsReconnecting(false);
    
    const form = document.querySelector('form');
    if (form) {
      form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-card to-background flex flex-col">
      {/* Header */}
      <header className="w-full py-6 px-4 border-b border-border">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/assets/generated/squadride-logo-transparent.dim_200x200.png" alt="SquadRide" className="h-10 w-10" />
            <h1 className="text-xl font-bold text-foreground">SquadRide</h1>
          </div>
          <Button onClick={onCancel} variant="outline" size="lg" className="h-12">
            <X className="mr-2 h-5 w-5" />
            Cancel
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-2xl">
          <Card className="border-2 border-border shadow-xl">
            <CardHeader className="space-y-1">
              <CardTitle className="text-3xl text-center">Edit Profile</CardTitle>
              <CardDescription className="text-center text-base">
                Update your information and preferences
              </CardDescription>
            </CardHeader>
            <CardContent>
              {connectionError && (
                <Alert variant="destructive" className="mb-6">
                  <AlertCircle className="h-5 w-5" />
                  <AlertDescription className="flex items-center justify-between">
                    <span>Connection issue detected. Your data is preserved.</span>
                    <Button
                      onClick={handleRetry}
                      disabled={isReconnecting || saveProfileMutation.isPending}
                      variant="outline"
                      size="sm"
                      className="ml-4"
                    >
                      {isReconnecting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Reconnecting…
                        </>
                      ) : (
                        <>
                          <RefreshCw className="mr-2 h-4 w-4" />
                          Retry
                        </>
                      )}
                    </Button>
                  </AlertDescription>
                </Alert>
              )}

              <form onSubmit={handleSubmit} className="space-y-8">
                {/* Profile Picture */}
                <div className="flex flex-col items-center space-y-4">
                  <Avatar className="h-32 w-32 border-4 border-primary">
                    <AvatarImage src={profilePicturePreview || '/assets/generated/default-avatar.dim_200x200.png'} />
                    <AvatarFallback className="bg-muted text-4xl">
                      <User className="h-16 w-16" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="relative">
                    <input
                      type="file"
                      id="profile-picture-edit"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      onClick={() => document.getElementById('profile-picture-edit')?.click()}
                      className="h-12"
                      disabled={saveProfileMutation.isPending}
                    >
                      <Camera className="mr-2 h-5 w-5" />
                      Change Photo
                    </Button>
                  </div>
                  {uploadProgress > 0 && uploadProgress < 100 && (
                    <div className="w-full max-w-xs">
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                      <p className="text-xs text-center text-muted-foreground mt-1">
                        Uploading... {uploadProgress}%
                      </p>
                    </div>
                  )}
                </div>

                {/* Name */}
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-base flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Full Name
                  </Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="John Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-14 text-lg"
                    required
                    disabled={saveProfileMutation.isPending}
                  />
                </div>

                {/* Phone Number */}
                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-base flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    Phone Number
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+1 (555) 000-0000"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="h-14 text-lg"
                    required
                    disabled={saveProfileMutation.isPending}
                  />
                </div>

                {/* Emergency Contact Email */}
                <div className="space-y-2">
                  <Label htmlFor="emergency-email" className="text-base flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    Emergency Contact Email
                  </Label>
                  <Input
                    id="emergency-email"
                    type="email"
                    placeholder="emergency@example.com"
                    value={emergencyEmail}
                    onChange={(e) => setEmergencyEmail(e.target.value)}
                    className="h-14 text-lg"
                    required
                    disabled={saveProfileMutation.isPending}
                  />
                  <p className="text-sm text-muted-foreground">
                    This email will receive SOS alerts in case of emergencies
                  </p>
                </div>

                {/* Route Preference */}
                <div className="space-y-3">
                  <Label className="text-base flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Preferred Route Type
                  </Label>
                  <RadioGroup
                    value={routeType}
                    onValueChange={(value) => setRouteType(value as Variant_scenic_fastest)}
                    className="grid grid-cols-2 gap-4"
                    disabled={saveProfileMutation.isPending}
                  >
                    <div>
                      <RadioGroupItem value={Variant_scenic_fastest.fastest} id="fastest-edit" className="peer sr-only" />
                      <Label
                        htmlFor="fastest-edit"
                        className="flex flex-col items-center justify-between rounded-lg border-2 border-muted bg-card p-6 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/10 cursor-pointer transition-all h-full"
                      >
                        <div className="text-4xl mb-2">⚡</div>
                        <div className="text-center">
                          <div className="font-semibold text-lg">Fastest</div>
                          <div className="text-sm text-muted-foreground mt-1">Quick routes</div>
                        </div>
                      </Label>
                    </div>
                    <div>
                      <RadioGroupItem value={Variant_scenic_fastest.scenic} id="scenic-edit" className="peer sr-only" />
                      <Label
                        htmlFor="scenic-edit"
                        className="flex flex-col items-center justify-between rounded-lg border-2 border-muted bg-card p-6 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/10 cursor-pointer transition-all h-full"
                      >
                        <div className="text-4xl mb-2">🌄</div>
                        <div className="text-center">
                          <div className="font-semibold text-lg">Scenic</div>
                          <div className="text-sm text-muted-foreground mt-1">Beautiful views</div>
                        </div>
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                {/* Vehicle Preference */}
                <div className="space-y-3">
                  <Label className="text-base flex items-center gap-2">
                    <Car className="h-4 w-4" />
                    Preferred Vehicle Type
                  </Label>
                  <RadioGroup
                    value={vehicleType}
                    onValueChange={(value) => setVehicleType(value as Variant_car_bike)}
                    className="grid grid-cols-2 gap-4"
                    disabled={saveProfileMutation.isPending}
                  >
                    <div>
                      <RadioGroupItem value={Variant_car_bike.car} id="car-edit" className="peer sr-only" />
                      <Label
                        htmlFor="car-edit"
                        className="flex flex-col items-center justify-between rounded-lg border-2 border-muted bg-card p-6 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/10 cursor-pointer transition-all h-full"
                      >
                        <div className="text-4xl mb-2">🚗</div>
                        <div className="text-center">
                          <div className="font-semibold text-lg">Car</div>
                          <div className="text-sm text-muted-foreground mt-1">Comfortable rides</div>
                        </div>
                      </Label>
                    </div>
                    <div>
                      <RadioGroupItem value={Variant_car_bike.bike} id="bike-edit" className="peer sr-only" />
                      <Label
                        htmlFor="bike-edit"
                        className="flex flex-col items-center justify-between rounded-lg border-2 border-muted bg-card p-6 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/10 cursor-pointer transition-all h-full"
                      >
                        <div className="text-4xl mb-2">🏍️</div>
                        <div className="text-center">
                          <div className="font-semibold text-lg">Bike</div>
                          <div className="text-sm text-muted-foreground mt-1">Quick & agile</div>
                        </div>
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onCancel}
                    className="flex-1 h-14 text-lg"
                    size="lg"
                    disabled={saveProfileMutation.isPending || isReconnecting}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={saveProfileMutation.isPending || isReconnecting}
                    className="flex-1 h-14 text-lg font-semibold bg-primary hover:bg-primary/90"
                    size="lg"
                  >
                    {saveProfileMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Saving your profile…
                      </>
                    ) : isReconnecting ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Reconnecting…
                      </>
                    ) : (
                      'Save Changes'
                    )}
                  </Button>
                </div>
              </form>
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

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useSaveUserProfile } from '../hooks/useQueries';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { toast } from 'sonner';
import { Variant_scenic_fastest, Variant_car_bike, ExternalBlob } from '../backend';
import { Upload, User, Phone, MapPin, Car, Mail, Loader2, AlertCircle, RefreshCw } from 'lucide-react';

interface ProfileSetupProps {
  onComplete: () => void;
}

export default function ProfileSetup({ onComplete }: ProfileSetupProps) {
  const { identity } = useInternetIdentity();
  const saveProfileMutation = useSaveUserProfile();
  
  const [name, setName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [emergencyEmail, setEmergencyEmail] = useState('');
  const [profilePicture, setProfilePicture] = useState<ExternalBlob | null>(null);
  const [routeType, setRouteType] = useState<Variant_scenic_fastest>(Variant_scenic_fastest.fastest);
  const [vehicleType, setVehicleType] = useState<Variant_car_bike>(Variant_car_bike.car);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [connectionError, setConnectionError] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      
      const blob = ExternalBlob.fromBytes(uint8Array).withUploadProgress((percentage) => {
        setUploadProgress(percentage);
      });

      setProfilePicture(blob);
      toast.success('Profile picture uploaded successfully!');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload image. Please try again.');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error('Please enter your name');
      return;
    }

    if (!phoneNumber.trim()) {
      toast.error('Please enter your phone number');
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

    if (!identity) {
      toast.error('Authentication required');
      return;
    }

    setConnectionError(false);
    setIsReconnecting(false);

    const loadingToast = toast.loading('Saving your profile…');

    try {
      const principal = identity.getPrincipal();
      
      await saveProfileMutation.mutateAsync({
        id: principal,
        phoneNumber: phoneNumber.trim(),
        name: name.trim(),
        profilePicture,
        emergencyEmail: emergencyEmail.trim(),
        routeType,
        vehicleType,
      });

      toast.dismiss(loadingToast);
      toast.success('Profile saved successfully!');
      
      setTimeout(() => {
        onComplete();
      }, 500);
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
    
    // Wait a moment before retrying
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setIsReconnecting(false);
    
    // Trigger form submission again
    const form = document.querySelector('form');
    if (form) {
      form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-card to-background flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl border-2 border-border shadow-2xl">
        <CardHeader className="text-center space-y-2">
          <div className="flex justify-center mb-4">
            <img 
              src="/assets/generated/squadride-logo-transparent.dim_200x200.png" 
              alt="SquadRide" 
              className="h-20 w-20" 
            />
          </div>
          <CardTitle className="text-3xl font-bold">Complete Your Profile</CardTitle>
          <CardDescription className="text-base">
            Let's set up your SquadRide profile to get started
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

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Profile Picture Upload */}
            <div className="space-y-3">
              <Label htmlFor="profile-picture" className="text-base font-semibold flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Profile Picture (Optional)
              </Label>
              <div className="flex flex-col items-center gap-4">
                {profilePicture && (
                  <div className="relative">
                    <img
                      src={profilePicture.getDirectURL()}
                      alt="Profile preview"
                      className="h-32 w-32 rounded-full object-cover border-4 border-primary shadow-lg"
                    />
                  </div>
                )}
                <Input
                  id="profile-picture"
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={isUploading || saveProfileMutation.isPending}
                  className="cursor-pointer"
                />
                {isUploading && (
                  <div className="w-full space-y-2">
                    <Progress value={uploadProgress} className="h-2" />
                    <p className="text-sm text-muted-foreground text-center">
                      Uploading... {uploadProgress}%
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Name */}
            <div className="space-y-3">
              <Label htmlFor="name" className="text-base font-semibold flex items-center gap-2">
                <User className="h-5 w-5" />
                Name *
              </Label>
              <Input
                id="name"
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={saveProfileMutation.isPending}
                className="h-12 text-base"
              />
            </div>

            {/* Phone Number */}
            <div className="space-y-3">
              <Label htmlFor="phone" className="text-base font-semibold flex items-center gap-2">
                <Phone className="h-5 w-5" />
                Phone Number *
              </Label>
              <Input
                id="phone"
                type="tel"
                placeholder="Enter your phone number"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                required
                disabled={saveProfileMutation.isPending}
                className="h-12 text-base"
              />
            </div>

            {/* Emergency Contact Email */}
            <div className="space-y-3">
              <Label htmlFor="emergency-email" className="text-base font-semibold flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Emergency Contact Email *
              </Label>
              <Input
                id="emergency-email"
                type="email"
                placeholder="emergency@example.com"
                value={emergencyEmail}
                onChange={(e) => setEmergencyEmail(e.target.value)}
                required
                disabled={saveProfileMutation.isPending}
                className="h-12 text-base"
              />
              <p className="text-sm text-muted-foreground">
                This email will receive SOS alerts in case of emergencies
              </p>
            </div>

            {/* Route Preference */}
            <div className="space-y-3">
              <Label className="text-base font-semibold flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Route Preference
              </Label>
              <RadioGroup
                value={routeType}
                onValueChange={(value) => setRouteType(value as Variant_scenic_fastest)}
                disabled={saveProfileMutation.isPending}
                className="grid grid-cols-2 gap-4"
              >
                <div className="flex items-center space-x-2 border-2 border-border rounded-lg p-4 hover:border-primary transition-colors cursor-pointer">
                  <RadioGroupItem value={Variant_scenic_fastest.scenic} id="scenic" />
                  <Label htmlFor="scenic" className="cursor-pointer flex-1">
                    <div className="font-semibold">Scenic</div>
                    <div className="text-sm text-muted-foreground">Enjoy the view</div>
                  </Label>
                </div>
                <div className="flex items-center space-x-2 border-2 border-border rounded-lg p-4 hover:border-primary transition-colors cursor-pointer">
                  <RadioGroupItem value={Variant_scenic_fastest.fastest} id="fastest" />
                  <Label htmlFor="fastest" className="cursor-pointer flex-1">
                    <div className="font-semibold">Fastest</div>
                    <div className="text-sm text-muted-foreground">Quick routes</div>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {/* Vehicle Preference */}
            <div className="space-y-3">
              <Label className="text-base font-semibold flex items-center gap-2">
                <Car className="h-5 w-5" />
                Vehicle Type
              </Label>
              <RadioGroup
                value={vehicleType}
                onValueChange={(value) => setVehicleType(value as Variant_car_bike)}
                disabled={saveProfileMutation.isPending}
                className="grid grid-cols-2 gap-4"
              >
                <div className="flex items-center space-x-2 border-2 border-border rounded-lg p-4 hover:border-primary transition-colors cursor-pointer">
                  <RadioGroupItem value={Variant_car_bike.bike} id="bike" />
                  <Label htmlFor="bike" className="cursor-pointer flex-1">
                    <div className="font-semibold">Bike</div>
                    <div className="text-sm text-muted-foreground">Two wheels</div>
                  </Label>
                </div>
                <div className="flex items-center space-x-2 border-2 border-border rounded-lg p-4 hover:border-primary transition-colors cursor-pointer">
                  <RadioGroupItem value={Variant_car_bike.car} id="car" />
                  <Label htmlFor="car" className="cursor-pointer flex-1">
                    <div className="font-semibold">Car</div>
                    <div className="text-sm text-muted-foreground">Four wheels</div>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={saveProfileMutation.isPending || isUploading || isReconnecting}
              className="w-full h-14 text-lg font-semibold bg-primary hover:bg-primary/90"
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
                'Complete Setup'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

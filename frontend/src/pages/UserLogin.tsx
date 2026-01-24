import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { useSendOTP, useVerifyOTP } from '../hooks/useQueries';
import { toast } from 'sonner';
import { SiFacebook } from 'react-icons/si';
import { Smartphone, Shield, ArrowLeft, UserPlus } from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';
import { saveUserSession } from '../lib/sessionManager';

export default function UserLogin() {
  const navigate = useNavigate();
  const { login, loginStatus } = useInternetIdentity();
  const [showOTPFlow, setShowOTPFlow] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  const sendOTPMutation = useSendOTP();
  const verifyOTPMutation = useVerifyOTP();

  const handleSendOTP = async () => {
    if (!phoneNumber || phoneNumber.length < 10) {
      toast.error('Please enter a valid phone number');
      return;
    }

    try {
      await sendOTPMutation.mutateAsync(phoneNumber);
      setOtpSent(true);
      toast.success('OTP sent! Use code: 123456 (simulated)');
    } catch (error) {
      toast.error('Failed to send OTP');
    }
  };

  const handleVerifyOTP = async () => {
    if (otpCode.length !== 6) {
      toast.error('Please enter the 6-digit OTP code');
      return;
    }

    try {
      const isValid = await verifyOTPMutation.mutateAsync({ phoneNumber, code: otpCode });
      if (isValid) {
        // Save user session to local storage
        saveUserSession();
        toast.success('OTP verified! Logging in...');
        // Use client-side navigation instead of page reload
        setTimeout(() => navigate({ to: '/profile' }), 500);
      } else {
        toast.error('Invalid OTP code');
      }
    } catch (error) {
      toast.error('Failed to verify OTP');
    }
  };

  const handleInternetIdentityLogin = async () => {
    try {
      await login();
      // Save user session to local storage
      saveUserSession();
      // Use client-side navigation instead of page reload
      navigate({ to: '/profile' });
    } catch (error: any) {
      if (error.message !== 'User is already authenticated') {
        toast.error('Login failed. Please try again.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-card to-background flex flex-col">
      {/* Header */}
      <header className="w-full py-6 px-4">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/assets/generated/squadride-logo-transparent.dim_200x200.png" alt="SquadRide" className="h-12 w-12" />
            <h1 className="text-2xl font-bold text-foreground">SquadRide</h1>
          </div>
          <Button variant="ghost" onClick={() => navigate({ to: '/' })}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md space-y-8">
          {!showOTPFlow ? (
            <Card className="border-2 border-border shadow-xl">
              <CardHeader className="space-y-1">
                <CardTitle className="text-2xl text-center">User Login</CardTitle>
                <CardDescription className="text-center">
                  Choose your preferred authentication method
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  onClick={() => setShowOTPFlow(true)}
                  className="w-full h-14 text-lg font-semibold bg-primary hover:bg-primary/90"
                  size="lg"
                >
                  <Smartphone className="mr-2 h-5 w-5" />
                  Continue with Phone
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
                  onClick={handleInternetIdentityLogin}
                  disabled={loginStatus === 'logging-in'}
                  className="w-full h-14 text-lg font-semibold bg-secondary hover:bg-secondary/90 text-secondary-foreground"
                  size="lg"
                >
                  {loginStatus === 'logging-in' ? (
                    <>
                      <div className="mr-2 h-5 w-5 animate-spin rounded-full border-2 border-secondary-foreground border-t-transparent" />
                      Logging in...
                    </>
                  ) : (
                    <>
                      <Shield className="mr-2 h-5 w-5" />
                      Internet Identity
                    </>
                  )}
                </Button>

                <div className="space-y-2">
                  <p className="text-xs text-center text-muted-foreground">Future integrations</p>
                  <div className="grid grid-cols-2 gap-3">
                    <Button variant="outline" disabled className="h-12" size="lg">
                      <svg className="mr-2 h-5 w-5" viewBox="0 0 24 24">
                        <path
                          fill="currentColor"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="currentColor"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="currentColor"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        />
                        <path
                          fill="currentColor"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        />
                      </svg>
                      Google
                    </Button>
                    <Button variant="outline" disabled className="h-12" size="lg">
                      <SiFacebook className="mr-2 h-5 w-5" />
                      Facebook
                    </Button>
                  </div>
                </div>

                {/* Prominent Sign Up Section */}
                <div className="pt-6 border-t-2 border-border space-y-3">
                  <p className="text-center text-sm font-medium text-foreground">
                    New to SquadRide?
                  </p>
                  <Button
                    onClick={() => navigate({ to: '/user-signup' })}
                    variant="outline"
                    className="w-full h-14 text-lg font-semibold border-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground transition-all"
                    size="lg"
                  >
                    <UserPlus className="mr-2 h-5 w-5" />
                    Sign Up
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-2 border-border shadow-xl">
              <CardHeader className="space-y-1">
                <CardTitle className="text-2xl text-center">Phone Login</CardTitle>
                <CardDescription className="text-center">
                  {otpSent ? 'Enter the OTP sent to your phone' : 'Enter your phone number to receive an OTP'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {!otpSent ? (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="phone" className="text-base">Phone Number</Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+1 (555) 000-0000"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        className="h-14 text-lg"
                      />
                    </div>
                    <Button
                      onClick={handleSendOTP}
                      disabled={sendOTPMutation.isPending}
                      className="w-full h-14 text-lg font-semibold bg-primary hover:bg-primary/90"
                      size="lg"
                    >
                      {sendOTPMutation.isPending ? (
                        <>
                          <div className="mr-2 h-5 w-5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                          Sending...
                        </>
                      ) : (
                        'Send OTP'
                      )}
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="space-y-4">
                      <Label htmlFor="otp" className="text-base text-center block">Enter OTP Code</Label>
                      <div className="flex justify-center">
                        <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode}>
                          <InputOTPGroup>
                            <InputOTPSlot index={0} className="h-14 w-12 text-xl" />
                            <InputOTPSlot index={1} className="h-14 w-12 text-xl" />
                            <InputOTPSlot index={2} className="h-14 w-12 text-xl" />
                            <InputOTPSlot index={3} className="h-14 w-12 text-xl" />
                            <InputOTPSlot index={4} className="h-14 w-12 text-xl" />
                            <InputOTPSlot index={5} className="h-14 w-12 text-xl" />
                          </InputOTPGroup>
                        </InputOTP>
                      </div>
                      <p className="text-sm text-center text-muted-foreground">
                        Demo code: <span className="font-mono font-bold text-secondary">123456</span>
                      </p>
                    </div>
                    <Button
                      onClick={handleVerifyOTP}
                      disabled={verifyOTPMutation.isPending}
                      className="w-full h-14 text-lg font-semibold bg-primary hover:bg-primary/90"
                      size="lg"
                    >
                      {verifyOTPMutation.isPending ? (
                        <>
                          <div className="mr-2 h-5 w-5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                          Verifying...
                        </>
                      ) : (
                        'Verify & Login'
                      )}
                    </Button>
                  </>
                )}
                <Button
                  variant="ghost"
                  onClick={() => {
                    setShowOTPFlow(false);
                    setOtpSent(false);
                    setPhoneNumber('');
                    setOtpCode('');
                  }}
                  className="w-full"
                >
                  Back to login options
                </Button>

                {/* Sign Up Link in OTP Flow */}
                <div className="text-center pt-4 border-t border-border">
                  <p className="text-sm text-muted-foreground">
                    Don't have an account?{' '}
                    <button
                      onClick={() => navigate({ to: '/user-signup' })}
                      className="text-primary hover:underline font-medium inline-flex items-center gap-1"
                    >
                      <UserPlus className="h-4 w-4" />
                      Sign up here
                    </button>
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full py-6 px-4 border-t border-border">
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

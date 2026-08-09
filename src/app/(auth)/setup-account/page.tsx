'use client';

import { useActionState, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { setupAccount } from '@/actions/setup-account';
import { getOrganizationSettings } from '@/actions/settings';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';

import { Suspense } from 'react';

function SetupAccountForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const router = useRouter();
  
  const [state, formAction, isPending] = useActionState(setupAccount, undefined);
  const [showPassword, setShowPassword] = useState(false);
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    getOrganizationSettings().then(setSettings);
  }, []);

  useEffect(() => {
    if (state?.success) {
      setTimeout(() => {
        router.push('/login');
      }, 2000);
    }
  }, [state, router]);

  if (!token) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
        <Card className="w-full max-w-sm border-red-200">
          <CardHeader>
            <CardTitle className="text-red-600">Invalid Link</CardTitle>
            <CardDescription>
              This setup link is invalid or missing the required security token. Please ask your HR administrator to send a new invitation.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/login" className="flex h-10 w-full items-center justify-center rounded-md bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90">
              Return to Login
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex items-center gap-2 self-center font-medium">
          {settings?.logoBase64 ? (
            <img src={settings?.logoBase64} alt="Logo" className="h-6 w-6 object-contain" />
          ) : (
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Building2 className="size-4" />
            </div>
          )}
          {settings?.companyName || "HRM System"}
        </div>
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-xl">Welcome to the team!</CardTitle>
              <CardDescription>
                Set up your password to activate your account.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {state?.success ? (
                <div className="flex flex-col items-center justify-center gap-4 py-4 text-center">
                  <div className="text-green-600 font-medium">
                    {state.message}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Redirecting to login...
                  </div>
                </div>
              ) : (
                <form action={formAction}>
                  <input type="hidden" name="token" value={token} />
                  <div className="grid gap-6">
                    <div className="grid gap-2">
                      <label htmlFor="password" className="text-sm font-medium leading-none">New Password</label>
                      <div className="relative">
                        <Input 
                          id="password" 
                          name="password" 
                          type={showPassword ? "text" : "password"} 
                          required 
                          minLength={6}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <Eye className="h-4 w-4 text-muted-foreground" />
                          )}
                        </Button>
                      </div>
                    </div>
                    
                    <div className="grid gap-2">
                      <label htmlFor="confirmPassword" className="text-sm font-medium leading-none">Confirm Password</label>
                      <Input 
                        id="confirmPassword" 
                        name="confirmPassword" 
                        type={showPassword ? "text" : "password"} 
                        required 
                        minLength={6}
                      />
                    </div>
                    
                    {state?.error && (
                      <div className="text-sm text-red-500 font-medium text-center">
                        {state.error}
                      </div>
                    )}
                    
                    <Button type="submit" className="w-full" disabled={isPending}>
                      {isPending ? 'Setting up account...' : 'Activate Account'}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function SetupAccountPage() {
  return (
    <Suspense fallback={<div className="flex min-h-svh items-center justify-center">Loading...</div>}>
      <SetupAccountForm />
    </Suspense>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { requestPasswordReset } from '@/actions/auth';
import { getOrganizationSettings } from '@/actions/settings';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2 } from 'lucide-react';
import Link from 'next/link';

export default function ForgotPasswordPage() {
  const [isPending, setIsPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [simulatedLink, setSimulatedLink] = useState<string | null>(null);
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    getOrganizationSettings().then(setSettings);
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsPending(true);
    setError(null);
    setMessage(null);
    setSimulatedLink(null);
    
    const formData = new FormData(e.currentTarget);
    const result = await requestPasswordReset(null, formData);
    
    if (result.error) {
      setError(result.error);
    } else if (result.success) {
      setMessage(result.message || 'Success');
      if (result.simulatedLink) {
        setSimulatedLink(result.simulatedLink);
      }
    }
    setIsPending(false);
  };

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link href="/" className="flex items-center gap-2 self-center font-medium">
          {settings?.logoBase64 ? (
            <img src={settings?.logoBase64} alt="Logo" className="h-6 w-6 object-contain" />
          ) : (
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Building2 className="size-4" />
            </div>
          )}
          {settings?.companyName || "HRM System"}
        </Link>
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-xl">Forgot Password</CardTitle>
              <CardDescription>
                Enter your email to receive a reset link
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit}>
                <div className="grid gap-6">
                  <div className="grid gap-2">
                    <label htmlFor="email" className="text-sm font-medium leading-none">Email</label>
                    <Input
                      id="email"
                      type="email"
                      name="email"
                      placeholder="m@example.com"
                      required
                    />
                  </div>
                  
                  {error && (
                    <div className="text-sm text-red-500 font-medium text-center">
                      {error}
                    </div>
                  )}
                  {message && (
                    <div className="text-sm text-green-600 font-medium text-center bg-green-50 p-2 rounded-md">
                      {message}
                    </div>
                  )}
                  {simulatedLink && (
                    <div className="mt-4 p-3 border rounded bg-slate-100 break-all text-sm">
                      <strong>DEV MODE LINK:</strong><br />
                      <Link href={simulatedLink} className="text-blue-600 hover:underline">
                        Click here to reset password
                      </Link>
                    </div>
                  )}

                  <Button type="submit" className="w-full" disabled={isPending}>
                    {isPending ? 'Sending...' : 'Send Reset Link'}
                  </Button>
                  
                  <div className="text-center text-sm">
                    Remember your password?{' '}
                    <Link href="/login" className="underline underline-offset-4 hover:text-primary">
                      Login
                    </Link>
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

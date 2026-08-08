'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { checkIn, checkOut } from '@/actions/attendance';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

type Props = {
  hasCheckedIn: boolean;
  hasCheckedOut: boolean;
};

export function AttendanceAction({ hasCheckedIn, hasCheckedOut }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAction = async () => {
    setLoading(true);
    setError(null);
    try {
      if (!hasCheckedIn) {
        const res = await checkIn();
        if (res?.error) setError(res.error);
      } else if (!hasCheckedOut) {
        const res = await checkOut();
        if (res?.error) setError(res.error);
      }
    } catch (err) {
      setError('An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  if (hasCheckedIn && hasCheckedOut) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Attendance</CardTitle>
          <CardDescription>You have completed your shift for today.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
        <CardDescription>
          {!hasCheckedIn ? 'Record your check-in time for today.' : 'Record your check-out time for today.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button 
          size="lg" 
          className="w-full h-24 text-xl" 
          onClick={handleAction} 
          disabled={loading}
          variant={!hasCheckedIn ? 'default' : 'secondary'}
        >
          {loading ? 'Processing...' : (!hasCheckedIn ? 'Check In' : 'Check Out')}
        </Button>
        {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
      </CardContent>
    </Card>
  );
}

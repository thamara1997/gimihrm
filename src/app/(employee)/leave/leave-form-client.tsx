'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { applyForLeave } from '@/actions/leave';

export default function LeaveFormClient({ types }: { types: { id: string, name: string }[] }) {
  const [durationType, setDurationType] = useState('full_day');
  const [isSubmitting, setIsSubmitting] = useState(false);

  return (
    <form action={async (formData) => {
      const res = await applyForLeave(formData);
      if (res?.error) {
        alert(res.error);
      } else {
        alert('Leave application submitted successfully');
      }
    }} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="leaveTypeId">Leave Type</Label>
        <select 
          id="leaveTypeId" 
          name="leaveTypeId" 
          className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          required
        >
          <option value="">Select a leave type</option>
          {types.map(t => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="durationType">Duration</Label>
        <select 
          id="durationType" 
          name="durationType" 
          value={durationType}
          onChange={(e) => setDurationType(e.target.value)}
          className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
        >
          <option value="full_day">Full Day</option>
          <option value="half_day">Half Day</option>
          <option value="hours">Short Leave (Hours)</option>
        </select>
      </div>

      {durationType === 'hours' && (
        <div className="space-y-2">
          <Label htmlFor="hours">Number of Hours</Label>
          <Input type="number" id="hours" name="hours" min="0.5" step="0.5" required={durationType === 'hours'} />
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="startDate">Start Date</Label>
          <Input type="date" id="startDate" name="startDate" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="endDate">End Date</Label>
          <Input type="date" id="endDate" name="endDate" required />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="reason">Reason</Label>
        <Input type="text" id="reason" name="reason" placeholder="Briefly describe your reason" required />
      </div>

      <Button type="submit" className="w-full">Submit Request</Button>
    </form>
  );
}

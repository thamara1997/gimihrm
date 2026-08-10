'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
// removed checkbox import
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { createLeavePolicy, updateLeavePolicy } from '@/actions/leave-settings';
import { Plus, Pencil } from 'lucide-react';

export function AddLeavePolicyDialog({ 
  employmentTypes, 
  leaveTypes,
  initialData
}: { 
  employmentTypes: { id: string, name: string }[],
  leaveTypes: { id: string, name: string }[],
  initialData?: {
    id: string;
    employmentTypeId: string;
    leaveTypeId: string;
    accrualType: 'fixed_yearly' | 'monthly_accrual';
    amount: number;
    carryForwardAllowed: boolean;
    maxCarryForward: number;
    forfeitsOnTypeChange: boolean;
  }
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    
    const data = {
      employmentTypeId: formData.get('employmentTypeId') as string,
      leaveTypeId: formData.get('leaveTypeId') as string,
      accrualType: formData.get('accrualType') as 'fixed_yearly' | 'monthly_accrual',
      amount: parseFloat(formData.get('amount') as string) || 0,
      carryForwardAllowed: formData.get('carryForwardAllowed') === 'on',
      maxCarryForward: parseInt(formData.get('maxCarryForward') as string) || 0,
      forfeitsOnTypeChange: formData.get('forfeitsOnTypeChange') === 'on',
    };
    
    if (initialData) {
      await updateLeavePolicy(initialData.id, data);
    } else {
      await createLeavePolicy(data);
    }
    
    setLoading(false);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        initialData 
          ? <Button size="icon" variant="ghost"><Pencil className="size-4" /></Button>
          : <Button size="sm"><Plus className="size-4 mr-2" /> Add Policy</Button>
      } />
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{initialData ? 'Edit Leave Policy' : 'Add Leave Policy'}</DialogTitle>
            <DialogDescription>
              {initialData ? 'Modify the accrual rules.' : 'Map an employment type to a leave type with specific accrual rules.'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Employment Type</Label>
              <Select name="employmentTypeId" required defaultValue={initialData?.employmentTypeId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type..." />
                </SelectTrigger>
                <SelectContent>
                  {employmentTypes.map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid gap-2">
              <Label>Leave Type</Label>
              <Select name="leaveTypeId" required defaultValue={initialData?.leaveTypeId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type..." />
                </SelectTrigger>
                <SelectContent>
                  {leaveTypes.map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>Accrual Mode</Label>
              <Select name="accrualType" defaultValue={initialData?.accrualType || "fixed_yearly"} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select mode..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fixed_yearly">Fixed Yearly Allocation</SelectItem>
                  <SelectItem value="monthly_accrual">Monthly Accrual (Prorated)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="amount">Amount (Days)</Label>
              <Input id="amount" name="amount" type="number" step="0.5" required defaultValue={initialData?.amount} placeholder="e.g. 14" />
            </div>

            <div className="flex flex-col gap-2 mt-2">
              <div className="flex items-center gap-2">
                <input type="checkbox" id="carryForwardAllowed" name="carryForwardAllowed" defaultChecked={initialData?.carryForwardAllowed} className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary" />
                <Label htmlFor="carryForwardAllowed" className="text-sm font-normal">
                  Allow carry forward to next year?
                </Label>
              </div>
              
              <div className="grid gap-2 pl-6">
                <Label htmlFor="maxCarryForward">Max Carry Forward (Days)</Label>
                <Input id="maxCarryForward" name="maxCarryForward" type="number" defaultValue={initialData ? initialData.maxCarryForward : 0} />
              </div>

              <div className="flex items-center gap-2 mt-2">
                <input type="checkbox" id="forfeitsOnTypeChange" name="forfeitsOnTypeChange" defaultChecked={initialData?.forfeitsOnTypeChange} className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary" />
                <Label htmlFor="forfeitsOnTypeChange" className="text-sm font-normal">
                  Forfeits balance if employment type changes?
                </Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : 'Save changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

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
import { createLeaveType, updateLeaveType } from '@/actions/leave-settings';
import { Plus, Pencil } from 'lucide-react';

export function AddLeaveTypeDialog({ initialData }: { initialData?: { id: string; name: string; code: string; defaultDays: number; countsAsPaid: boolean; requiresDocument: boolean } }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    
    const data = {
      name: formData.get('name') as string,
      code: formData.get('code') as string,
      defaultDays: parseInt(formData.get('defaultDays') as string) || 0,
      countsAsPaid: formData.get('countsAsPaid') === 'on',
      requiresDocument: formData.get('requiresDocument') === 'on',
    };
    
    if (initialData) {
      await updateLeaveType(initialData.id, data);
    } else {
      await createLeaveType(data);
    }
    
    setLoading(false);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        initialData 
          ? <Button size="icon" variant="ghost"><Pencil className="size-4" /></Button>
          : <Button size="sm"><Plus className="size-4 mr-2" /> Add Leave Type</Button>
      } />
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{initialData ? 'Edit Leave Type' : 'Add Leave Type'}</DialogTitle>
            <DialogDescription>
              {initialData ? 'Modify leave category settings.' : 'Create a new leave category (e.g. Maternity).'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" required defaultValue={initialData?.name} placeholder="e.g. Maternity Leave" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="code">Code</Label>
              <Input id="code" name="code" required defaultValue={initialData?.code} placeholder="e.g. MAT" maxLength={10} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="defaultDays">Default Days</Label>
              <Input id="defaultDays" name="defaultDays" type="number" required defaultValue={initialData ? initialData.defaultDays : 0} />
            </div>
            <div className="flex flex-col gap-2 mt-2">
              <div className="flex items-center gap-2">
                <input type="checkbox" id="countsAsPaid" name="countsAsPaid" defaultChecked={initialData ? initialData.countsAsPaid : true} className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary" />
                <Label htmlFor="countsAsPaid" className="text-sm font-normal">
                  Counts as Paid Leave
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="requiresDocument" name="requiresDocument" defaultChecked={initialData?.requiresDocument} className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary" />
                <Label htmlFor="requiresDocument" className="text-sm font-normal">
                  Requires Supporting Document (e.g. Medical Certificate)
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

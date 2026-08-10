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
import { createEmploymentType, updateEmploymentType } from '@/actions/leave-settings';
import { Plus, Pencil } from 'lucide-react';

export function AddEmploymentTypeDialog({ initialData }: { initialData?: { id: string; name: string; isProbationary: boolean } }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    
    const data = {
      name: formData.get('name') as string,
      isProbationary: formData.get('isProbationary') === 'on',
    };
    
    if (initialData) {
      await updateEmploymentType(initialData.id, data);
    } else {
      await createEmploymentType(data);
    }
    
    setLoading(false);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        initialData 
          ? <Button size="icon" variant="ghost"><Pencil className="size-4" /></Button>
          : <Button size="sm"><Plus className="size-4 mr-2" /> Add Type</Button>
      } />
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{initialData ? 'Edit Employment Type' : 'Add Employment Type'}</DialogTitle>
            <DialogDescription>
              {initialData ? 'Modify the employment role settings.' : 'Create a new employment role (e.g. Contract, Trainee).'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" required defaultValue={initialData?.name} placeholder="e.g. Contract" />
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="isProbationary" name="isProbationary" defaultChecked={initialData?.isProbationary} className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary" />
              <Label htmlFor="isProbationary" className="text-sm font-normal">
                Is Probationary / Temporary?
              </Label>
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

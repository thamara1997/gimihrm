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
import { createHoliday, updateHoliday } from '@/actions/leave-settings';
import { Plus, Pencil } from 'lucide-react';

export function AddHolidayDialog({ initialData }: { initialData?: { id: string; name: string; date: string; type: 'public' | 'poya' | 'mercantile'; optional: boolean } }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    
    const data = {
      name: formData.get('name') as string,
      date: formData.get('date') as string,
      type: formData.get('type') as 'public' | 'poya' | 'mercantile',
      optional: formData.get('optional') === 'on',
    };
    
    if (initialData) {
      await updateHoliday(initialData.id, data);
    } else {
      await createHoliday(data);
    }
    
    setLoading(false);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        initialData 
          ? <Button size="icon" variant="ghost"><Pencil className="size-4" /></Button>
          : <Button size="sm"><Plus className="size-4 mr-2" /> Add Holiday</Button>
      } />
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{initialData ? 'Edit Holiday' : 'Add Holiday'}</DialogTitle>
            <DialogDescription>
              {initialData ? 'Modify the holiday details.' : 'Add a new regional or company holiday to the calendar.'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" required defaultValue={initialData?.name} placeholder="e.g. Christmas Day" />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="date">Date</Label>
              <Input id="date" name="date" type="date" required defaultValue={initialData?.date} />
            </div>

            <div className="grid gap-2">
              <Label>Type</Label>
              <Select name="type" defaultValue={initialData?.type || "public"} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select type..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="public">Public</SelectItem>
                  <SelectItem value="poya">Poya</SelectItem>
                  <SelectItem value="mercantile">Mercantile</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2 mt-2">
              <input type="checkbox" id="optional" name="optional" defaultChecked={initialData?.optional} className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary" />
              <Label htmlFor="optional" className="text-sm font-normal">
                Optional (Employees can choose to work for premium pay)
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

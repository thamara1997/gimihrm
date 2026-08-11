'use client';

import { useActionState, useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { saveEmployee } from '@/actions/employees';

export function EmployeeModal({ 
  isOpen, 
  onClose, 
  employee,
  managers,
  departments,
  employmentTypes
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  employee?: any,
  managers: any[],
  departments: string[],
  employmentTypes: any[]
}) {
  const isEditing = !!employee;
  const [saveState, formAction, isPending] = useActionState(saveEmployee, undefined);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [inviteLink, setInviteLink] = useState<string | null>(null);

  // We clear the success message when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setSuccessMsg(null);
      setInviteLink(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (saveState?.success) {
      setSuccessMsg(saveState.message);
      if (saveState.inviteLink) {
        setInviteLink(saveState.inviteLink);
      }
    }
  }, [saveState]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Employee' : 'Add New Employee'}</DialogTitle>
          <DialogDescription>
            {isEditing 
              ? 'Update employee profile details here.' 
              : 'Create a new employee profile. A temporary password will be generated for them.'}
          </DialogDescription>
        </DialogHeader>

        {successMsg ? (
          <div className="flex flex-col gap-4 py-4">
            <div className="p-4 bg-green-50 text-green-700 rounded-md whitespace-pre-wrap font-medium text-sm break-all">
              {successMsg}
            </div>
            {inviteLink && (
              <Button type="button" variant="outline" onClick={() => {
                navigator.clipboard.writeText(inviteLink);
                alert('Invite link copied to clipboard!');
              }}>
                Copy Invite Link
              </Button>
            )}
            <Button onClick={onClose} className="w-full">Done</Button>
          </div>
        ) : (
          <form action={formAction} className="grid gap-4 py-4">
            {isEditing && <input type="hidden" name="employeeId" value={employee.id} />}
            {saveState?.error && (
              <div className="p-3 bg-red-50 text-red-600 rounded-md text-sm font-medium">
                {saveState.error}
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input id="firstName" name="firstName" placeholder="Darshana" defaultValue={employee?.firstName} required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input id="lastName" name="lastName" placeholder="Hapangama" defaultValue={employee?.lastName} required />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="fullName">Full Name (Official Legal Name)</Label>
              <Input
                id="fullName"
                name="fullName"
                placeholder="e.g. Hapangamage Darshana Thamara Hapangama"
                defaultValue={employee?.fullName || ''}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="nameWithInitials">Name With Initials (Display Name)</Label>
              <Input
                id="nameWithInitials"
                name="nameWithInitials"
                placeholder="e.g. H.D.T. Hapangama"
                defaultValue={employee?.nameWithInitials || ''}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="email">Email (Username)</Label>
              <Input id="email" name="email" type="email" defaultValue={employee?.email} required disabled={isEditing} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="designation">Designation</Label>
                <Input id="designation" name="designation" defaultValue={employee?.designation} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="department">Department</Label>
                <select 
                  id="department" 
                  name="department"
                  defaultValue={employee?.department || ''}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">Select Dept</option>
                  {departments.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="employmentTypeId">Employment Type</Label>
                <select 
                  id="employmentTypeId" 
                  name="employmentTypeId"
                  defaultValue={employee?.employmentTypeId || ''}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                  required
                >
                  <option value="" disabled>Select Type</option>
                  {employmentTypes.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="role">System Role</Label>
                <select 
                  id="role" 
                  name="role"
                  defaultValue={employee?.role || 'employee'}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="employee">Employee</option>
                  <option value="hr">HR Admin</option>
                  <option value="admin">Super Admin</option>
                </select>
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="managerId">Reports To (Manager)</Label>
              <select 
                id="managerId" 
                name="managerId"
                defaultValue={employee?.managerId || ''}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">None / Top Level</option>
                {managers.map(m => (
                  <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>
                ))}
              </select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="biometricEmpId">Hikvision / Biometric Hardware ID</Label>
              <Input
                id="biometricEmpId"
                name="biometricEmpId"
                placeholder="e.g. 01, 02, 03..."
                defaultValue={employee?.biometricEmpId || ''}
              />
              <p className="text-xs text-muted-foreground">
                Matches the Employee ID on your Hikvision terminal (e.g. 01, 02, 05).
              </p>
            </div>

            <div className="flex justify-end gap-2 mt-4">
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? 'Saving...' : (isEditing ? 'Save Changes' : 'Create Employee')}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

'use client';

import { useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Pencil, Trash2 } from 'lucide-react';
import { EmployeeModal } from './employee-modal';
import { deleteEmployee } from '@/actions/employees';

export function EmployeeList({ employees, managers, departments, employmentTypes }: { employees: any[], managers: any[], departments: string[], employmentTypes: any[] }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<any>(null);
  const [deletingEmployee, setDeletingEmployee] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredEmployees = employees.filter(emp => 
    `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (emp.department && emp.department.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleEdit = (employee: any) => {
    setEditingEmployee(employee);
    setIsModalOpen(true);
  };

  const handleAddNew = () => {
    setEditingEmployee(null);
    setIsModalOpen(true);
  };

  const handleDeleteClick = (employee: any) => {
    setDeletingEmployee(employee);
  };

  const confirmDelete = async () => {
    if (deletingEmployee) {
      setIsDeleting(true);
      await deleteEmployee(deletingEmployee.id);
      setIsDeleting(false);
      setDeletingEmployee(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search employees..." 
            className="pl-8" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Button onClick={handleAddNew}>
          <Plus className="mr-2 h-4 w-4" /> Add Employee
        </Button>
      </div>

      <div className="border rounded-md bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Designation</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Biometric ID</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredEmployees.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center h-24 text-muted-foreground">
                  No employees found.
                </TableCell>
              </TableRow>
            ) : (
              filteredEmployees.map((emp) => (
                <TableRow key={emp.id}>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">
                        {emp.nameWithInitials || emp.fullName || `${emp.firstName} ${emp.lastName}`}
                      </span>
                      <span className="text-sm text-muted-foreground">{emp.email}</span>
                      {emp.fullName && emp.nameWithInitials && (
                        <span className="text-[11px] text-muted-foreground/80 truncate max-w-xs">{emp.fullName}</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{emp.designation || '-'}</TableCell>
                  <TableCell>{emp.department || '-'}</TableCell>
                  <TableCell>
                    {emp.biometricEmpId ? (
                      <Badge variant="secondary" className="font-mono">{emp.biometricEmpId}</Badge>
                    ) : (
                      <span className="text-muted-foreground text-xs">Unlinked</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={emp.role === 'admin' ? 'default' : emp.role === 'hr' ? 'secondary' : 'outline'}>
                      {emp.role.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {emp.employmentTypeName || 'Not Set'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(emp)} title="Edit Profile">
                        <Pencil className="h-4 w-4 text-muted-foreground" />
                      </Button>
                      <Button variant="ghost" size="icon" className="hover:text-destructive hover:bg-destructive/10 text-muted-foreground" onClick={() => handleDeleteClick(emp)} title="Delete Employee">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <EmployeeModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        employee={editingEmployee}
        managers={managers}
        departments={departments}
        employmentTypes={employmentTypes}
      />

      <Dialog open={!!deletingEmployee} onOpenChange={(open) => !open && setDeletingEmployee(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Delete Employee</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{deletingEmployee?.firstName} {deletingEmployee?.lastName}</strong>? This action will permanently remove their profile and user account from the system.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setDeletingEmployee(null)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={isDeleting}>
              {isDeleting ? 'Deleting...' : 'Delete Employee'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

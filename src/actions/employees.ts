'use server';

import { db } from '@/db';
import { users, employees, passwordResetTokens, employmentTypes } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import bcrypt from 'bcryptjs';
import { randomUUID, randomBytes } from 'crypto';

export async function getEmployees() {
  try {
    const allEmployees = await db
      .select({
        id: employees.id,
        userId: employees.userId,
        firstName: employees.firstName,
        lastName: employees.lastName,
        fullName: employees.fullName,
        nameWithInitials: employees.nameWithInitials,
        designation: employees.designation,
        department: employees.department,
        biometricEmpId: employees.biometricEmpId,
        employmentTypeId: employees.employmentTypeId,
        employmentTypeName: employmentTypes.name,
        dateJoined: employees.dateJoined,
        email: users.email,
        role: users.role,
        managerId: employees.managerId,
      })
      .from(employees)
      .innerJoin(users, eq(employees.userId, users.id))
      .leftJoin(employmentTypes, eq(employees.employmentTypeId, employmentTypes.id))
      .orderBy(desc(employees.createdAt));
      
    return allEmployees;
  } catch (error) {
    console.error('Error fetching employees:', error);
    return [];
  }
}

export async function saveEmployee(prevState: any, formData: FormData) {
  try {
    const employeeId = formData.get('employeeId') as string | null;
    const firstName = formData.get('firstName') as string;
    const lastName = formData.get('lastName') as string;
    const fullName = formData.get('fullName') as string;
    const nameWithInitials = formData.get('nameWithInitials') as string;
    const email = formData.get('email') as string;
    const designation = formData.get('designation') as string;
    const department = formData.get('department') as string;
    const biometricEmpId = formData.get('biometricEmpId') as string;
    const employmentTypeId = formData.get('employmentTypeId') as string;
    const role = formData.get('role') as 'admin' | 'hr' | 'employee';
    const managerId = formData.get('managerId') as string;
    
    if (!firstName || !lastName || (!email && !employeeId)) {
      return { error: 'First name, last name, and email are required.' };
    }

    if (employeeId) {
      // Update existing employee
      await db.update(employees)
        .set({
          firstName,
          lastName,
          fullName: fullName || `${firstName} ${lastName}`,
          nameWithInitials: nameWithInitials || `${firstName.charAt(0)}.${lastName}`,
          designation,
          department,
          biometricEmpId: biometricEmpId || null,
          employmentTypeId: employmentTypeId || null,
          managerId: managerId || null,
        })
        .where(eq(employees.id, employeeId));

      // Update role in users table
      const empRecord = await db.select({ userId: employees.userId }).from(employees).where(eq(employees.id, employeeId)).limit(1);
      if (empRecord.length > 0 && role) {
        await db.update(users).set({ role }).where(eq(users.id, empRecord[0].userId));
      }

      revalidatePath('/admin/employees');
      return { success: true, message: 'Employee updated successfully!' };
    } else {
      // Add new employee with unguessable placeholder password
      const placeholderPassword = randomBytes(32).toString('hex');
      const passwordHash = await bcrypt.hash(placeholderPassword, 10);

      const [newUser] = await db.insert(users).values({
        email,
        passwordHash,
        role: role || 'employee',
      }).returning();

      await db.insert(employees).values({
        userId: newUser.id,
        firstName,
        lastName,
        fullName: fullName || `${firstName} ${lastName}`,
        nameWithInitials: nameWithInitials || `${firstName.charAt(0)}.${lastName}`,
        designation,
        department,
        biometricEmpId: biometricEmpId || null,
        employmentTypeId: employmentTypeId || null,
        dateJoined: new Date().toISOString().split('T')[0],
        managerId: managerId || null,
      });

      // Generate Setup Token
      const token = randomUUID();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      await db.insert(passwordResetTokens).values({
        userId: newUser.id,
        token,
        expiresAt,
      });

      const setupUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/setup-account?token=${token}`;

      revalidatePath('/admin/employees');
      return { success: true, message: `Employee added successfully!\nWelcome Link: ${setupUrl}`, inviteLink: setupUrl };
    }
  } catch (error: any) {
    console.error('Error saving employee:', error);
    if (error.code === '23505') {
      return { error: 'An account with this email already exists.' };
    }
    return { error: 'Failed to save employee.' };
  }
}

export async function getManagers() {
  try {
    const allEmployees = await db
      .select({
        id: employees.id,
        firstName: employees.firstName,
        lastName: employees.lastName,
      })
      .from(employees)
      .orderBy(employees.firstName);
      
    return allEmployees;
  } catch (error) {
    console.error('Error fetching managers:', error);
    return [];
  }
}

export async function deleteEmployee(employeeId: string) {
  try {
    const empRecord = await db.select().from(employees).where(eq(employees.id, employeeId)).limit(1);
    
    if (empRecord.length > 0) {
      // First delete the employee profile
      await db.delete(employees).where(eq(employees.id, employeeId));
      // Then delete the associated user account
      await db.delete(users).where(eq(users.id, empRecord[0].userId));
      
      revalidatePath('/admin/employees');
      return { success: true, message: 'Employee deleted successfully!' };
    }
    return { error: 'Employee not found.' };
  } catch (error) {
    console.error('Error deleting employee:', error);
    return { error: 'Failed to delete employee.' };
  }
}

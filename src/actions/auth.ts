'use server';

import { signIn, signOut } from '../../auth';
import { AuthError } from 'next-auth';
import { db } from '@/db';
import { users, employees, passwordResetTokens } from '@/db/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

export async function login(prevState: any, formData: FormData) {
  try {
    await signIn('credentials', formData);
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case 'CredentialsSignin':
          return 'Invalid credentials.';
        default:
          return 'Something went wrong.';
      }
    }
    throw error;
  }
}

export async function logout() {
  await signOut();
}

export async function register(prevState: any, formData: FormData) {
  try {
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const firstName = formData.get('firstName') as string;
    const lastName = formData.get('lastName') as string;
    const department = formData.get('department') as string;

    if (!email || !password || !firstName || !lastName || !department) {
      return { error: 'All fields are required.' };
    }

    const existingUser = await db.select().from(users).where(eq(users.email, email));
    if (existingUser.length > 0) {
      return { error: 'User already exists with that email.' };
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [newUser] = await db.insert(users).values({
      email,
      passwordHash,
      role: 'employee',
    }).returning();

    await db.insert(employees).values({
      userId: newUser.id,
      firstName,
      lastName,
      department,
      dateJoined: new Date().toISOString().split('T')[0],
    });

    return { success: true };
  } catch (error) {
    console.error('Registration error:', error);
    return { error: 'Failed to register.' };
  }
}

export async function requestPasswordReset(prevState: any, formData: FormData) {
  try {
    const email = formData.get('email') as string;
    if (!email) return { error: 'Email is required.' };

    const userArr = await db.select().from(users).where(eq(users.email, email));
    const user = userArr[0];
    
    if (!user) {
      // Return success anyway to prevent email enumeration
      return { success: true, message: 'If an account exists, a reset link has been generated.' };
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour from now

    await db.insert(passwordResetTokens).values({
      userId: user.id,
      token,
      expiresAt,
    });

    // SIMULATED EMAIL: In a real app, send this link via email (Resend/SendGrid)
    const resetLink = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/reset-password?token=${token}`;
    console.log('\n\n--- PASSWORD RESET LINK ---');
    console.log(`User: ${email}`);
    console.log(`Link: ${resetLink}`);
    console.log('---------------------------\n\n');

    return { 
      success: true, 
      message: 'Password reset token generated. Check the server console for the link!',
      // We pass the link back ONLY for this simulated development environment
      simulatedLink: resetLink
    };
  } catch (error) {
    console.error('Password reset request error:', error);
    return { error: 'Failed to request password reset.' };
  }
}

export async function resetPassword(prevState: any, formData: FormData) {
  try {
    const token = formData.get('token') as string;
    const password = formData.get('password') as string;

    if (!token || !password) return { error: 'Token and new password are required.' };

    const tokenRecordArr = await db.select().from(passwordResetTokens).where(eq(passwordResetTokens.token, token));
    const tokenRecord = tokenRecordArr[0];

    if (!tokenRecord) {
      return { error: 'Invalid or expired token.' };
    }

    if (new Date() > new Date(tokenRecord.expiresAt)) {
      return { error: 'Token has expired.' };
    }

    const passwordHash = await bcrypt.hash(password, 10);
    
    await db.update(users)
      .set({ passwordHash })
      .where(eq(users.id, tokenRecord.userId));

    // Delete the used token
    await db.delete(passwordResetTokens).where(eq(passwordResetTokens.id, tokenRecord.id));

    return { success: true };
  } catch (error) {
    console.error('Reset password error:', error);
    return { error: 'Failed to reset password.' };
  }
}

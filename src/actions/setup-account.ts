'use server';

import { db } from '@/db';
import { users, passwordResetTokens } from '@/db/schema';
import { eq, and, gt } from 'drizzle-orm';
import bcrypt from 'bcryptjs';

export async function setupAccount(prevState: any, formData: FormData) {
  try {
    const token = formData.get('token') as string;
    const password = formData.get('password') as string;
    const confirmPassword = formData.get('confirmPassword') as string;

    if (!token) {
      return { error: 'Invalid or missing setup token.' };
    }

    if (!password || password.length < 6) {
      return { error: 'Password must be at least 6 characters long.' };
    }

    if (password !== confirmPassword) {
      return { error: 'Passwords do not match.' };
    }

    // Verify token exists and is not expired
    const tokenRecord = await db.select()
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.token, token),
          gt(passwordResetTokens.expiresAt, new Date())
        )
      )
      .limit(1);

    if (tokenRecord.length === 0) {
      return { error: 'This setup link is invalid or has expired. Please ask your administrator to send a new one.' };
    }

    // Hash new password
    const passwordHash = await bcrypt.hash(password, 10);

    // Update user
    await db.update(users)
      .set({ passwordHash })
      .where(eq(users.id, tokenRecord[0].userId));

    // Delete token so it can't be reused
    await db.delete(passwordResetTokens)
      .where(eq(passwordResetTokens.id, tokenRecord[0].id));

    return { success: true, message: 'Account setup successfully! You can now log in.' };
  } catch (error) {
    console.error('Error during account setup:', error);
    return { error: 'An unexpected error occurred. Please try again.' };
  }
}

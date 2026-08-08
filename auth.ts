import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { authConfig } from './auth.config';
import { z } from 'zod';
import { db } from '@/db';
import { users, employees } from '@/db/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';

export const { auth, signIn, signOut, handlers } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      async authorize(credentials) {
        const parsedCredentials = z
          .object({ email: z.string().email(), password: z.string().min(6) })
          .safeParse(credentials);

        if (parsedCredentials.success) {
          const { email, password } = parsedCredentials.data;
          
          const userArr = await db.select().from(users).where(eq(users.email, email));
          const user = userArr[0];
          
          if (!user) return null;
          
          const passwordsMatch = await bcrypt.compare(password, user.passwordHash);
          
          if (passwordsMatch) {
            const employeeArr = await db.select().from(employees).where(eq(employees.userId, user.id));
            const employee = employeeArr[0];
            
            return {
                id: user.id,
                email: user.email,
                role: user.role,
                employeeId: employee?.id
            };
          }
        }

        return null;
      },
    }),
  ],
});

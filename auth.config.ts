import type { NextAuthConfig } from 'next-auth';

export const authConfig = {
  pages: {
    signIn: '/login',
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isOnAdmin = nextUrl.pathname.startsWith('/admin');
      const isOnEmployee = nextUrl.pathname.startsWith('/dashboard') || nextUrl.pathname.startsWith('/leave');
      
      if (isOnAdmin) {
        if (isLoggedIn && auth.user.role === 'admin') return true;
        return false; // Redirect unauthenticated users to login page
      } else if (isOnEmployee) {
        if (isLoggedIn) {
            if (auth.user.role === 'admin') {
                return Response.redirect(new URL('/admin/dashboard', nextUrl));
            }
            return true;
        }
        return false;
      } else if (isLoggedIn) {
        if (nextUrl.pathname === '/login' || nextUrl.pathname === '/') {
           if (auth.user.role === 'admin') {
              return Response.redirect(new URL('/admin/dashboard', nextUrl));
           }
           return Response.redirect(new URL('/dashboard', nextUrl));
        }
      }
      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.id = user.id;
        token.employeeId = user.employeeId;
      }
      return token;
    },
    session({ session, token }) {
      if (token.sub && session.user) {
        session.user.id = token.sub;
      }
      if (token.role && session.user) {
        session.user.role = token.role as 'admin' | 'employee' | 'hr';
        session.user.employeeId = token.employeeId as string | undefined;
      }
      return session;
    },
  },
  providers: [], 
} satisfies NextAuthConfig;

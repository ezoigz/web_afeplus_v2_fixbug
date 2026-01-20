import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken } from '@/lib/auth/jwt';

export async function middleware(request: NextRequest) {
  const token = request.cookies.get('session')?.value;
  const { pathname } = request.nextUrl;

  console.log('🧩 MIDDLEWARE HIT', {
    pathname,
    hasToken: !!token,
  });

  const protectedRoutes = ['/admin'];
  const isProtectedRoute = protectedRoutes.some(route =>
    pathname.startsWith(route)
  );
  const isLoginPage = pathname === '/admin/login';

  console.log('🔍 ROUTE CHECK', {
    isProtectedRoute,
    isLoginPage,
  });

  // ========================
  // 🔐 ADMIN PROTECTION
  // ========================
  if (isProtectedRoute && !isLoginPage) {
    if (!token) {
      console.log('🚫 NO TOKEN → REDIRECT LOGIN');
      return redirectToLogin(request);
    }

    const payload = await verifyToken(token);
    console.log('🔐 TOKEN PAYLOAD', payload);

    if (!payload) {
      console.log('❌ INVALID TOKEN → CLEAR & REDIRECT');
      const response = redirectToLogin(request);
      response.cookies.delete('session');
      return response;
    }

    if (payload.role !== 'ADMIN') {
      console.log('⛔ NOT ADMIN → CLEAR & REDIRECT', payload.role);
      const response = redirectToLogin(request);
      response.cookies.delete('session');
      return response;
    }

    console.log('✅ ADMIN ACCESS GRANTED');
  }

  // ========================
  // 🔁 ADMIN LOGIN PAGE
  // ========================
  if (isLoginPage && token) {
    const payload = await verifyToken(token);
    console.log('🔁 LOGIN PAGE TOKEN CHECK', payload);

    if (payload && payload.role === 'ADMIN') {
      console.log('➡️ ADMIN ALREADY LOGIN → DASHBOARD');
      return NextResponse.redirect(
        new URL('/admin/dashboard', request.url)
      );
    }
  }

  const response = NextResponse.next();

  if (isProtectedRoute) {
    response.headers.set(
      'Cache-Control',
      'no-store, no-cache, must-revalidate, proxy-revalidate'
    );
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
  }

  return response;
}

function redirectToLogin(request: NextRequest) {
  console.log(
    '🚨 REDIRECT TO /admin/login FROM',
    request.nextUrl.pathname
  );

  const loginUrl = new URL('/admin/login', request.url);
  const response = NextResponse.redirect(loginUrl);

  response.headers.set(
    'Cache-Control',
    'no-store, no-cache, must-revalidate, proxy-revalidate'
  );
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');

  return response;
}

export const config = {
  matcher: ['/admin/:path*'],
};

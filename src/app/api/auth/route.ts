import { NextResponse } from 'next/server';
import {
  createSessionToken,
  attachSessionCookie,
  clearSessionCookie,
  verifyAdminSession,
  timingSafeCompare,
  getClientIp,
  checkRateLimit,
  recordFailedAttempt,
  resetRateLimit,
} from '@/lib/auth';

/**
 * GET /api/auth
 * Checks if the current request has a valid, non-expired admin session cookie.
 */
export async function GET(request: Request) {
  const authenticated = await verifyAdminSession(request);
  return NextResponse.json({ authenticated });
}

/**
 * POST /api/auth
 * Authenticates the admin Secret Code, applies rate limiting, and issues an HttpOnly cookie.
 */
export async function POST(request: Request) {
  const ip = getClientIp(request);

  // 1. Check Rate Limit
  const rateLimitStatus = checkRateLimit(ip);
  if (!rateLimitStatus.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: `Too many failed login attempts. Please try again in ${rateLimitStatus.retryAfterSeconds} seconds.`,
        retryAfterSeconds: rateLimitStatus.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(rateLimitStatus.retryAfterSeconds || 900),
        },
      }
    );
  }

  try {
    const body = await request.json();
    const { password } = body || {};

    if (!password || typeof password !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Secret Code is required' },
        { status: 400 }
      );
    }

    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminPassword) {
      console.error('[AUTH CRITICAL] ADMIN_PASSWORD environment variable is not defined.');
      return NextResponse.json(
        { success: false, error: 'Server configuration error' },
        { status: 500 }
      );
    }

    // 2. Timing-safe comparison to prevent timing side-channel attacks
    const isPasswordValid = timingSafeCompare(password, adminPassword);

    if (isPasswordValid) {
      // Reset rate limit on successful authentication
      resetRateLimit(ip);

      // Create cryptographically signed session token
      const sessionToken = createSessionToken();

      const response = NextResponse.json({
        success: true,
        message: 'Authentication successful',
      });

      // Attach secure HttpOnly cookie
      attachSessionCookie(response, sessionToken);

      return response;
    } else {
      // Record failed attempt
      const attemptResult = recordFailedAttempt(ip);

      if (attemptResult.blocked) {
        return NextResponse.json(
          {
            success: false,
            error: `Too many failed attempts. Account temporarily locked for 15 minutes.`,
            retryAfterSeconds: attemptResult.retryAfterSeconds,
          },
          {
            status: 429,
            headers: {
              'Retry-After': String(attemptResult.retryAfterSeconds || 900),
            },
          }
        );
      }

      return NextResponse.json(
        {
          success: false,
          error: `Invalid Secret Code. ${attemptResult.remainingAttempts} attempt(s) remaining.`,
          remainingAttempts: attemptResult.remainingAttempts,
        },
        { status: 401 }
      );
    }
  } catch (err: any) {
    console.error('[AUTH ERROR] Login handler exception:', err);
    return NextResponse.json(
      { success: false, error: 'Malformed request payload' },
      { status: 400 }
    );
  }
}

/**
 * DELETE /api/auth
 * Secure logout: destroys the session cookie.
 */
export async function DELETE() {
  const response = NextResponse.json({
    success: true,
    message: 'Logged out successfully',
  });

  clearSessionCookie(response);
  return response;
}

import crypto from 'crypto';
import { NextResponse } from 'next/server';

export interface SessionPayload {
  role: 'admin';
  iat: number;
  exp: number;
}

const SESSION_COOKIE_NAME = 'admin_session';
const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60; // 8 hours session duration

function getSecretKey(): string {
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret) {
    // Fallback secret for signing if ADMIN_PASSWORD is temporarily undefined
    return 'ruhqalam-default-secret-salt-39824';
  }
  return crypto.createHash('sha256').update(`ruhqalam-session-salt:${secret}`).digest('hex');
}

/**
 * Creates an HMAC-SHA256 signed session token.
 */
export function createSessionToken(): string {
  const now = Date.now();
  const payload: SessionPayload = {
    role: 'admin',
    iat: now,
    exp: now + SESSION_MAX_AGE_SECONDS * 1000,
  };

  const payloadEncoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSecretKey())
    .update(payloadEncoded)
    .digest('base64url');

  return `${payloadEncoded}.${signature}`;
}

/**
 * Verifies the HMAC-SHA256 signature and expiration of a session token.
 */
export function verifySessionToken(token: string | null | undefined): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadEncoded, signature] = parts;

  const expectedSignature = crypto
    .createHmac('sha256', getSecretKey())
    .update(payloadEncoded)
    .digest('base64url');

  // Length check before timingSafeEqual to avoid errors
  if (signature.length !== expectedSignature.length) return null;

  const sigBuffer = Buffer.from(signature);
  const expBuffer = Buffer.from(expectedSignature);

  if (!crypto.timingSafeEqual(sigBuffer, expBuffer)) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadEncoded, 'base64url').toString('utf8')) as SessionPayload;
    if (payload.role !== 'admin') return null;
    if (Date.now() > payload.exp) return null; // Expired session

    return payload;
  } catch {
    return null;
  }
}

/**
 * Attaches the secure HttpOnly cookie to an outgoing NextResponse.
 */
export function attachSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

/**
 * Clears the session cookie on logout.
 */
export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    expires: new Date(0),
  });
}

/**
 * Verifies whether the incoming request has a valid, non-expired admin session cookie.
 */
export async function verifyAdminSession(request?: Request): Promise<boolean> {
  let token: string | undefined;

  // 1. Check Request Cookie header
  if (request) {
    const cookieHeader = request.headers.get('cookie') || '';
    const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE_NAME}=([^;]+)`));
    if (match) {
      token = decodeURIComponent(match[1]);
    }
  }

  // 2. Check next/headers cookies() as fallback
  if (!token) {
    try {
      const { cookies } = await import('next/headers');
      const cookieJar = await cookies();
      token = cookieJar.get(SESSION_COOKIE_NAME)?.value;
    } catch {
      // In non-async or test contexts next/headers might throw
    }
  }

  const payload = verifySessionToken(token);
  return payload !== null;
}

/**
 * Timing-safe string comparison to protect against side-channel timing attacks.
 */
export function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);

  if (bufA.length !== bufB.length) {
    // Perform dummy timing-safe check to prevent length timing leakage
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }

  return crypto.timingSafeEqual(bufA, bufB);
}

// ==========================================
// LOGIN RATE LIMITING (In-Memory Sliding Window)
// ==========================================
interface RateLimitRecord {
  attempts: number;
  blockedUntil: number;
  lastAttempt: number;
}

const loginRateLimits = new Map<string, RateLimitRecord>();

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes lockout
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes window

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return 'unknown-client';
}

export function checkRateLimit(ip: string): {
  allowed: boolean;
  remainingAttempts: number;
  retryAfterSeconds?: number;
} {
  const now = Date.now();
  const record = loginRateLimits.get(ip);

  if (!record) {
    return { allowed: true, remainingAttempts: MAX_LOGIN_ATTEMPTS };
  }

  // Check if currently locked out
  if (record.blockedUntil > now) {
    const retryAfterSeconds = Math.ceil((record.blockedUntil - now) / 1000);
    return { allowed: false, remainingAttempts: 0, retryAfterSeconds };
  }

  // Check if sliding window has passed
  if (now - record.lastAttempt > ATTEMPT_WINDOW_MS) {
    loginRateLimits.delete(ip);
    return { allowed: true, remainingAttempts: MAX_LOGIN_ATTEMPTS };
  }

  const remaining = Math.max(0, MAX_LOGIN_ATTEMPTS - record.attempts);
  return { allowed: remaining > 0, remainingAttempts: remaining };
}

export function recordFailedAttempt(ip: string): {
  blocked: boolean;
  remainingAttempts: number;
  retryAfterSeconds?: number;
} {
  const now = Date.now();
  const record = loginRateLimits.get(ip) || {
    attempts: 0,
    blockedUntil: 0,
    lastAttempt: now,
  };

  record.attempts += 1;
  record.lastAttempt = now;

  if (record.attempts >= MAX_LOGIN_ATTEMPTS) {
    record.blockedUntil = now + LOCKOUT_DURATION_MS;
    loginRateLimits.set(ip, record);
    return {
      blocked: true,
      remainingAttempts: 0,
      retryAfterSeconds: Math.ceil(LOCKOUT_DURATION_MS / 1000),
    };
  }

  loginRateLimits.set(ip, record);
  return {
    blocked: false,
    remainingAttempts: MAX_LOGIN_ATTEMPTS - record.attempts,
  };
}

export function resetRateLimit(ip: string): void {
  loginRateLimits.delete(ip);
}

